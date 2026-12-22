import { presetById } from '../presets.js';
import { buildGrid } from '../voronoi/index.js';
import { validateTrace } from './recovery-record.js';
// Rehydrate already-computed arrays. No feature calculation, sampling, Lloyd or rendering.
// Honeycomb results saved before density-weighted relaxation have no `relax` setting. Without it,
// relaxing one again would follow the density instead of evening out.
function restoredStyle({id,effective}){
  const style=structuredClone(effective),relax=presetById(id).style?.relax;
  return style&&relax&&!style.relax?{...style,relax}:style;
}
export function restoreMosaic(mosaic,t){
  if(!validateTrace(t))throw new Error('invalid-workspace');
  const s=mosaic.s,copy=a=>a?.slice()??null;
  Object.assign(s,{W:t.source.width,H:t.source.height,npx:t.source.width*t.source.height,rgba:copy(t.source.rgba),lum:copy(t.features.luminance),edge:copy(t.features.edges),dens:copy(t.density),cdf:copy(t.cdf),mask:copy(t.selection?.mask),wb:t.parameters.brightnessWeight,we:t.parameters.edgeWeight,style:restoredStyle(t.style),n:t.parameters.seedCount,seedX:copy(t.sites.x),seedY:copy(t.sites.y),colors:copy(t.colors.source),label:new Int32Array(t.source.width*t.source.height),acc:null});
  s.grid=buildGrid(s.seedX,s.seedY,t.parameters.activeSeedCount,s.W,s.H);
  Object.assign(mosaic.trace,{sourceId:t.source.id,runId:t.runId,realizationId:t.realizationId,renderRevision:Number(t.frameId.slice(t.frameId.lastIndexOf(':')+1)),densityWeights:{wb:s.wb,we:s.we},lastRender:{runId:t.runId,style:structuredClone(s.style)},sampledSites:structuredClone(t.sampledSites),artifacts:{width:t.final.width,height:t.final.height,labels:copy(t.geometry.labels),colors:copy(t.colors.styled),triangles:copy(t.geometry.triangles),trianglePoints:copy(t.geometry.trianglePoints)},iterations:structuredClone(t.relaxation.iterations),iterationCount:t.relaxation.count,pendingIteration:structuredClone(t.relaxation.pending),animation:{...t.animation,paused:true}});
}
export function paintFrame(canvas,frame){canvas.width=frame.width;canvas.height=frame.height;canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(frame.rgba),frame.width,frame.height),0,0);}
export function restoreControls(prefix,t){
  for(const [key,value]of[['wb',t.parameters.brightnessWeight],['we',t.parameters.edgeWeight],['n',t.parameters.seedCount]]){
    const input=document.getElementById(`${prefix}-${key}`),output=document.getElementById(`${prefix}-${key}v`);if(input)input.value=String(value);if(output)output.textContent=key==='n'?String(value):value.toFixed(2);
  }
  for(const radio of document.querySelectorAll(`input[name="${prefix}-preset"]`))radio.checked=radio.value===t.style.id;
  const hint=document.getElementById(`${prefix}-preset-hint`);if(hint)hint.textContent=presetById(t.style.id).hint;
  document.getElementById(`${prefix}-showpts`)?.setAttribute('aria-pressed',String(!!t.overlays?.points));
  document.getElementById(`${prefix}-filename`).textContent=t.source.name;
}
export async function restoreSourceImage(t,{signal}={}){
  let blob=t.workspace?.sourceBlob,fullSource=!!blob;
  if(!blob&&t.workspace?.sourceURL){try{const url=new URL(t.workspace.sourceURL,location.href);if(url.origin===location.origin){const r=await fetch(url,{signal});if(r.ok){blob=await r.blob();fullSource=true;}}}catch{}}
  async function decode(value){
    signal?.throwIfAborted?.();const url=URL.createObjectURL(value),image=new Image();
    const abort=()=>image.removeAttribute('src');signal?.addEventListener('abort',abort,{once:true});
    try{image.src=url;await image.decode();if(signal?.aborted)throw new DOMException('Canceled','AbortError');return image;}
    finally{signal?.removeEventListener('abort',abort);URL.revokeObjectURL(url);}
  }
  if(blob){try{return {image:await decode(blob),blob,fullSource};}catch{/* Keep the recorded background usable if this browser cannot reopen the original file. */}}
  if(signal?.aborted)throw new DOMException('Canceled','AbortError');
  const canvas=document.createElement('canvas');paintFrame(canvas,t.original);blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));canvas.width=canvas.height=0;
  return {image:await decode(blob),blob,fullSource:false};
}
export function sourceMetadata(t){return {name:t.source.name,kind:t.source.kind,originalWidth:t.source.originalWidth,originalHeight:t.source.originalHeight};}

export function recoveryNotice(panel,message){
  const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent=message;
  Object.assign(notice.style,{borderLeft:'3px solid var(--gold)',background:'var(--surface)',padding:'.6rem .85rem',fontSize:'14px',maxWidth:'548px',margin:'12px auto 0'});panel.prepend(notice);
}
