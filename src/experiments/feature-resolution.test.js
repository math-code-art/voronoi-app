import { describe,it,expect,vi } from 'vitest';
import { featureResolutionIntegration } from './integration.mjs';
import { computeResolutionRun,seededRandom } from './compute-run.js';
import { analysisDimensions,mapBinaryMask } from '../lib/trace/resolution-provenance.js';
import { inspectTrace } from '../lib/trace/sampling-inspection.js';
import { placementEvidence } from '../lib/trace/placement-evidence.js';
import { createMosaic } from '../lib/voronoi/index.js';
import { computeDensity } from '../lib/voronoi/field.js';
import { sampleSeeds } from '../lib/voronoi/sampling.js';
import { captureComputation } from '../lib/trace/engine.js';
import { validateTrace,makeRecord,validRecord } from '../lib/trace/recovery-record.js';
import { stepMath } from '../lib/trace/education.js';
import { resultView } from '../lib/trace/exhibition-view.js';
function input(masked=true){
 const m=createMosaic(),W=24,H=16,rgba=Uint8ClampedArray.from({length:W*H*4},(_,i)=>i%4===3?255:i*19%256);m.setSource(rgba,W,H);if(masked)m.setMask(Uint8Array.from({length:W*H},(_,i)=>+(i%W>6&&i%W<17&&Math.floor(i/W)>3&&Math.floor(i/W)<13)));m.updateDensity();m.resample(12,seededRandom(75319));m.partition();m.assign();const out={width:48,height:32,data:new Uint8ClampedArray(48*32*4)};m.render(out);const original={width:48,height:32,rgba:new Uint8ClampedArray(out.data.length).fill(255)};const t=captureComputation(m,{original,region:masked?{...original,rgba:out.data}:null,final:{...original,rgba:out.data}},{mode:masked?'sam':'adaptive',source:{name:'test',originalWidth:900,originalHeight:600},styleId:'mosaic',styleLabel:'Mosaic',selection:{kind:'sam',generation:1,prompts:[{x:12,y:8}]}});t.workspace=masked?{objectMasks:[t.selection.mask]}:{};return t;
}
function run(target,masked=true,t=input(masked)){const size=analysisDimensions(900,600,target),rgba=Uint8ClampedArray.from({length:size.width*size.height*4},(_,i)=>i%4===3?255:(i*11+Math.floor(i/size.width))*17%256);return computeResolutionRun({rgba,...size,input:t,target,nativeSize:[900,600],original:t.original,roi:{x:12,y:8,width:24,height:16},inputChecksum:'test',seed:75319});}
describe('development gate',()=>{
 it.each([[false,'dev'],[true,'build'],[false,'build']])('does not add a route when enabled=%s command=%s',(enabled,command)=>{const injectRoute=vi.fn();featureResolutionIntegration(enabled).hooks['astro:config:setup']({command,injectRoute});expect(injectRoute).not.toHaveBeenCalled();});
 it('adds only the explicit dev experiment route',()=>{const injectRoute=vi.fn();featureResolutionIntegration(true).hooks['astro:config:setup']({command:'dev',injectRoute});expect(injectRoute.mock.calls[0][0].pattern).toBe('/dev/feature-resolution');});
});
describe('resolution coordinates',()=>{
 it('caps at native detail and preserves aspect without a minimum-short-side stretch',()=>{expect(analysisDimensions(1920,1280,440)).toEqual({width:440,height:293});expect(analysisDimensions(120,80,660)).toEqual({width:120,height:80});expect(analysisDimensions(10000,10,660)).toEqual({width:660,height:1});});
 it('reprojects the same binary cells without soft labels or invented boundaries',()=>{expect([...mapBinaryMask(Uint8Array.of(1,0,0,1),2,2,4,4)]).toEqual([1,1,0,0,1,1,0,0,0,0,1,1,0,0,1,1]);});
});
describe('complete corresponding Lens runs',()=>{
 it.each([220,440,660])('links %i measurements to its own density, actual sample, geometry and final',target=>{
  const {trace:t}=run(target);expect(validateTrace(t)).toBe(true);const d=new Float32Array(t.density.length),cdf=new Float32Array(d.length);computeDensity(t.features.luminance,t.features.edges,t.parameters.brightnessWeight,t.parameters.edgeWeight,t.selection.mask,d,cdf);expect(t.density).toEqual(d);expect(t.cdf).toEqual(cdf);
  const sampled=sampleSeeds(t.cdf,t.source.width,t.parameters.seedCount,seededRandom(75319));expect(t.sampledSites).toEqual(sampled);expect(t.sites).toEqual(sampled);
  const m=createMosaic({trace:false});m.setSource(t.source.rgba,t.source.width,t.source.height);m.setMask(t.selection.mask);m.setStyle(t.style.effective);m.setWeights(t.parameters.brightnessWeight,t.parameters.edgeWeight);m.updateDensity();m.resample(t.parameters.seedCount,seededRandom(75319));m.partition();m.assign();const out={width:t.final.width,height:t.final.height,data:new Uint8ClampedArray(t.final.rgba.length)};m.render(out);expect(t.region.rgba).toEqual(out.data);for(let p=0;p<t.final.width*t.final.height;p++)if(out.data[p*4+3])expect(t.final.rgba.subarray(p*4,p*4+4)).toEqual(out.data.subarray(p*4,p*4+4));
  expect(resultView(t).focus).toEqual(t.analysis.roi);expect(t.analysis.grid).toEqual([t.source.width,t.source.height]);expect(validRecord(makeRecord(t))).toBe(true);
 });
 it('rejects mixed dimensions, unsupported provenance and a foreign ROI on restoration',()=>{const t=run(440).trace;for(const bad of [{...t.analysis,grid:[220,147]},{...t.analysis,version:999},{...t.analysis,roi:{x:0,y:0,width:999,height:2}}])expect(validateTrace({...t,analysis:bad})).toBe(false);});
 it('rejects a cached probability field from an incompatible computation',()=>{
  const t=run(220).trace,inspection=inspectTrace(t);t.tutorialInspection={version:1,runId:t.runId,frameId:t.frameId,grid:[t.source.width,t.source.height],inspection,evidence:placementEvidence(t,inspection.sampling)};
  expect(validateTrace(t)).toBe(true);t.tutorialInspection.inspection.sampling.probabilities[100]+=1e-9;expect(validateTrace(t)).toBe(false);
 });
 it('explains experimental source/mask preprocessing while retaining normal Lens copy',()=>{
  const t=run(220).trace;expect(stepMath(t,'mask').how[1]).toContain('saved binary selection');expect(stepMath(t,'original').how[1]).toContain('caps analysis at native detail');expect(stepMath(input(),'original').how[1]).toContain('at least 24 pixels');
 });
 it('uses the same engine for whole-image runs and leaves the input untouched',()=>{const before=input(false),copy=structuredClone(before);const t=run(220,false,before).trace;expect(t.selection).toBeNull();expect(t.region).toBeNull();expect(t.source.width).toBe(220);expect(before).toEqual(copy);});
});

describe('checkpoint database isolation',()=>{
 it('reads the experiment namespace without accessing normal or legacy checkpoints',async()=>{
  const {indexedDBBackend}=await import('../lib/trace/checkpoint-store.js');const names=[];
  const request=result=>{const r={result};Object.defineProperty(r,'onsuccess',{set(fn){queueMicrotask(fn);}});return r;};
  const db={transaction:()=>({objectStore:()=>({get:()=>request(null)})})};
  vi.stubGlobal('indexedDB',{open(name){names.push(name);return request(db);}});
  try{const backend=indexedDBBackend({database:'vorolens-feature-resolution',legacy:false});expect(await backend.read()).toBeNull();expect(await backend.legacy()).toBeNull();expect(names).toEqual(['vorolens-feature-resolution']);}finally{vi.unstubAllGlobals();}
 });
});
