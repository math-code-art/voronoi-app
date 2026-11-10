// A real, separate Lens execution using the unmodified shared engine. This file
// is loaded only by the explicitly enabled development lab/worker and tests.
import { createMosaic } from '../lib/voronoi/index.js';
import { captureComputation } from '../lib/trace/engine.js';
import { mapBinaryMask } from '../lib/trace/resolution-provenance.js';
export function seededRandom(seed) { let state = seed >>> 0; return () => ((state = Math.imul(state,1664525)+1013904223 >>> 0) / 4294967296); }
export function computeResolutionRun({ rgba, width, height, input, target, nativeSize, original, roi, inputChecksum, seed = 75319 }) {
  const now = () => performance.now(), total = now(), time = {};
  const mosaic = createMosaic(); let start = now();
  mosaic.setSource(rgba, width, height); time.featuresMs = now()-start;
  const oldW = input.source.width, oldH = input.source.height;
  const mask = input.mode === 'sam' ? mapBinaryMask(input.selection.mask,oldW,oldH,width,height) : null;
  mosaic.setMask(mask); mosaic.setStyle(input.style.effective); mosaic.setWeights(input.parameters.brightnessWeight,input.parameters.edgeWeight);
  start = now(); mosaic.updateDensity(); time.densityMs = now()-start;
  start = now(); mosaic.resample(input.parameters.seedCount,seededRandom(seed)); time.samplingMs = now()-start;
  start = now(); mosaic.partition(); mosaic.assign(); time.partitionMs = now()-start;
  const output = {width:original.width,height:original.height,data:new Uint8ClampedArray(original.rgba.length)};
  start = now(); mosaic.render(output); time.renderMs = now()-start;
  // Source-over compositing; region bytes are the actual engine output. Prompts
  // and point decorations are intentionally off in this controlled fresh run.
  const final = original.rgba.slice();
  for (let p=0;p<output.width*output.height;p++) if(output.data[p*4+3]) {
    const a=output.data[p*4+3]/255,o=p*4;
    for(let k=0;k<3;k++)final[o+k]=Math.round(output.data[o+k]*a+final[o+k]*(1-a));
    final[o+3]=255;
  }
  const prompts = (input.selection?.prompts ?? []).map(p => ({...p,x:p.x/oldW*width,y:p.y/oldH*height}));
  const trace = captureComputation(mosaic,{original,region:input.mode==='sam'?{width:output.width,height:output.height,rgba:output.data}:null,final:{width:output.width,height:output.height,rgba:final}},
    {mode:input.mode,source:{name:input.source.name,kind:input.source.kind,originalWidth:nativeSize[0],originalHeight:nativeSize[1]},styleId:input.style.id,styleLabel:input.style.label,
      selection:input.selection?{...input.selection,mask:undefined,id:undefined,prompts}:undefined,overlays:{points:false,prompts:[]}});
  trace.workspace = {...input.workspace,objectMasks:input.workspace?.objectMasks?.map(m => m ? mapBinaryMask(m,oldW,oldH,width,height):null)};
  trace.analysis = {version:1,kind:'feature-resolution',target,nativeSize,grid:[width,height],maskGrid:[oldW,oldH],roi,inputChecksum,seed,
    definitions:'Canvas default sRGB resize; linear Rec709 luminance; normalized 3x3 Sobel; unchanged density/CDF',selectionRule:'nearest canonical binary cells; no new segmentation',motion:'fresh sample; no relaxation; decorations off'};
  time.computeMs = now()-total;
  return {trace,time};
}
