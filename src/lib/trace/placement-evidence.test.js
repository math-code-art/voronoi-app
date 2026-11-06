import {describe,it,expect,vi,afterEach} from 'vitest';
import {createMosaic} from '../voronoi/index.js';
import {captureComputation} from './engine.js';
import {placementEvidence,placementCopy} from './placement-evidence.js';
import {effectiveProbabilities} from './sampling-inspection.js';
import {tutorialSteps} from './steps.js';
import {stepPresentation} from './presentation.js';
import {indexedDBBackend,createCheckpointStore} from './checkpoint-store.js';
import {makeRecord} from './recovery-record.js';
const rng=()=>{let s=87193;return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);};
function real(N=300){
 const m=createMosaic(),W=24,H=20,rgba=Uint8ClampedArray.from({length:W*H*4},(_,i)=>i%4===3?255:i/4%W<12?20:220);
 m.setSource(rgba,W,H);m.setMask(Uint8Array.from({length:W*H},(_,i)=>+(i%W>2&&i%W<22)));m.setWeights(.3,.2);m.updateDensity();m.resample(N,rng());m.partition();m.assign();const out={width:W,height:H,data:new Uint8ClampedArray(W*H*4)};m.render(out);
 return {m,t:captureComputation(m,{original:{width:W,height:H,rgba},region:{width:W,height:H,rgba:out.data},final:{width:W,height:H,rgba:out.data}},{mode:'sam',source:{name:'evidence'},styleId:'honeycomb',styleLabel:'Honeycomb',selection:{kind:'sam',generation:1,prompts:[]}})};
}
function small(probabilities,coordinates){
 const {t}=real(),cdf=new Float32Array(probabilities.length);let acc=0;probabilities.forEach((p,i)=>cdf[i]=acc+=p);
 return {...t,source:{...t.source,width:probabilities.length,height:1,rgba:new Uint8ClampedArray(probabilities.length*4)},density:Float32Array.from(probabilities),cdf,features:{luminance:new Float32Array(probabilities.length),edges:new Float32Array(probabilities.length)},selection:{...t.selection,mask:Uint8Array.from(probabilities,p=>+(p>0))},sampledSites:{x:Float32Array.from(coordinates),y:new Float32Array(coordinates.length).fill(.25)},parameters:{...t.parameters,seedCount:coordinates.length,activeSeedCount:coordinates.length}};
}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
describe('image-guided placement evidence',()=>{
 it('ranks all eligible locations independently of observations and compares equal area, including an odd median pixel',()=>{
  const t=small([.05,.1,.2,.25,.4],[4.2,3.2,2.25,2.75,1.2,.2]),e=placementEvidence(t);
  expect(e.higher.area).toBe(2.5);expect(e.lower.area).toBe(2.5);expect(e.higher.mass).toBeCloseTo(.75,7);expect(e.lower.mass).toBeCloseTo(.25,7);
  expect(e.higher.observed).toBe(3);expect(e.lower.observed).toBe(3);expect(e.higher.expected).toBeCloseTo(4.5,6);expect(e.lower.expected).toBeCloseTo(1.5,6);
  expect(placementCopy(e).outcome).toContain('does not have more points');
 });
 it('uses actual Lens CDF, original array, run and mask without another draw or any mathematical mutation',()=>{
  const {m,t}=real(),before=structuredClone(t),random=vi.spyOn(Math,'random').mockImplementation(()=>{throw Error('independent sampling');}),e=placementEvidence(t);
  expect(t.cdf).toEqual(m.s.cdf);expect(t.sampledSites).toEqual(m.trace.sampledSites);expect(e.runId).toBe(t.runId);expect(e.frameId).toBe(t.frameId);expect(e.realizationId).toBe(t.realizationId);
  expect(e.n).toBe(300);expect(e.higher.area).toBe(e.lower.area);expect(e.higher.area+e.lower.area).toBe(t.selection.mask.reduce((a,b)=>a+b,0));expect(e.higher.observed+e.lower.observed).toBe(300);expect(e.higher.mass+e.lower.mass+e.outsideEligibleMass).toBeCloseTo(1,12);expect(e.outsideEligibleMass).toBe(1-t.cdf.at(-1));expect(e.zeroCenters).toBe(0);expect(e.outsideEligible).toBe(0);expect(e.outsideImage).toBe(0);
  expect(e.expectedDensityRatio).toBe(e.higher.mass/e.lower.mass);expect(e.observedDensityRatio).toBe(e.higher.observed/e.lower.observed);
  expect(e.fingerprints.sampledX).not.toBeNull();expect(e.fingerprints.final).not.toBeNull();expect(t).toEqual(before);expect(random).not.toHaveBeenCalled();
 });
 it('keeps zero-chance centers visible as an exception instead of using area or variation to conceal them',()=>{
  const t=small([0,.2,.8],[.3,1.5,2.1]),before=t.sampledSites.x.slice(),e=placementEvidence(t);
  expect(e.zeroCenters).toBe(1);expect(e.outsideEligible).toBe(1);expect(e.higher.area+e.lower.area).toBe(2);expect(placementCopy(e).exception).toContain('1 point center falls on zero-chance');expect(t.sampledSites.x).toEqual(before);
  const p=effectiveProbabilities(t.cdf);expect(p[0]).toBe(0);
 });
 it('reports actual blue mass/counts and the real full sampled count during a partial rendering prefix',()=>{
  const t=small([.1,.1,.1,.7],[.2,1.2,2.2,3.2]);t.parameters.activeSeedCount=2;
  const e=placementEvidence(t),copy=placementCopy(e);expect(e.blue.mass).toBeCloseTo(.3,7);expect(e.blue.observed).toBe(3);expect(copy.blue).toContain('30%');expect(copy.blue).toContain('3 of the 4 points');expect(e.n).toBe(4);
 });
 it('does not claim detail concentration or a perfect match for equal weights or a contrary observed result',()=>{
  const e=placementEvidence(small([.25,.25,.25,.25],[2.1,3.1]));expect(e.expectedDensityRatio).toBe(1);expect(placementCopy(e).outcome).toContain('same share');
  const {t}=real();for(const id of ['probability','sites']){const s=tutorialSteps(t).find(s=>s.id===id),p=stepPresentation(s,t);expect(s.text+p.insight+p.value).not.toMatch(/random|preserv.*detail|important|match perfectly/i);}
 });
 it('the real masked sampler agrees with the equal-area expected counts in a separate fixed-seed diagnostic',()=>{
  const {t}=real(50000),e=placementEvidence(t),bound=Math.sqrt(Math.log(4/1e-6)/(2*50000));
  for(const g of [e.higher,e.lower])expect(Math.abs(g.observed/50000-g.mass)).toBeLessThan(bound);
  expect(e.expectedDensityRatio).toBeGreaterThan(2);expect(e.zeroCenters).toBe(0);expect(e.outsideEligible).toBe(0);
 });
 it('does not fabricate original observations when only current positions exist',()=>{
  const {t}=real();t.sampledSites=null;const e=placementEvidence(t);expect(e.hasOriginal).toBe(false);expect(e.higher.observed).toBeNull();expect(e.blue.observed).toBeNull();expect(placementCopy(e).blue).not.toContain('received');
 });
});

it('opens existing version-2 workspace and legacy databases without requesting a downgrade, retaining record checks',async()=>{
 const {t}=real(),record=makeRecord(t),open=vi.fn((name,version)=>{
  if(version!==undefined)throw new DOMException('requested version less than existing version 2','VersionError');
  const request={result:{version:2,objectStoreNames:{contains:()=>true},close(){},transaction(){return {objectStore(){return {get(){const r={result:record};queueMicrotask(()=>r.onsuccess());return r;},getAll(){const r={result:[{updatedAt:1,trace:t}]};queueMicrotask(()=>r.onsuccess());return r;}};}};}}};queueMicrotask(()=>request.onsuccess());return request;
 });
 vi.stubGlobal('indexedDB',{open});const backend=indexedDBBackend();expect(await createCheckpointStore(backend).load()).toEqual(t);expect(await backend.legacy()).toEqual(t);expect(open.mock.calls).toEqual([['vorolens-workspace'],['vorolens-trace']]);
});
