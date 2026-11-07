import { describe, it, expect, vi, afterEach } from 'vitest';
import { createMosaic } from '../voronoi/index.js';
import { sampleSeeds } from '../voronoi/sampling.js';
import { PRESETS } from '../presets.js';
import { createMotion } from '../motion.js';
import { captureComputation } from './engine.js';
import { effectiveProbabilities, samplingDiagnostics } from './sampling-inspection.js';
import { chanceColor, chanceMaximum } from './chance-map.js';
import { drawTrace } from './visuals.js';
import { drawPresentation } from './presentation-canvas.js';
import { resultView, frameForStep, workingToView } from './exhibition-view.js';
import { tutorialSteps, siteToOutput, outputToWorkingIndex } from './steps.js';
import { stepPresentation } from './presentation.js';
import { drawPoints } from '../points-overlay.js';
function fixture() {
 const m=createMosaic(),W=24,H=20,preset=PRESETS.find(p=>p.id==='honeycomb');
 const rgba=Uint8ClampedArray.from({length:W*H*4},(_,i)=>i%4===3?255:50+(i*17)%180);
 m.setSource(rgba,W,H);m.setMask(Uint8Array.from({length:W*H},(_,i)=>+(i%W>4&&i%W<20&&i/W>=3&&i/W<14)));m.setWeights(.3,.2);m.setStyle(preset.style);m.updateDensity();let state=7919;
 m.resample(300,()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296));
 const out={width:96,height:80,data:new Uint8ClampedArray(96*80*4)};m.partition();m.assign();m.render(out);
 const snapshot=()=>captureComputation(m,{original:{width:96,height:80,rgba:new Uint8ClampedArray(96*80*4)},region:{width:96,height:80,rgba:out.data.slice()},final:{width:96,height:80,rgba:out.data.slice()}},{mode:'sam',source:{name:'Honeycomb selection'},styleId:'honeycomb',styleLabel:'Honeycomb',selection:{kind:'sam'}});
 return {m,out,snapshot};
}
function canvas(){let pixels=new Uint8ClampedArray(),width=0;const arcs=[];const context={putImageData(img){pixels=img.data.slice();width=img.width;},getImageData(x,y,w,h){const data=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++)data.set(pixels.subarray(((y+j)*width+x)*4,((y+j)*width+x+w)*4),j*w*4);return {data,width:w,height:h};},beginPath(){},arc(...a){arcs.push(a);},fill(){},stroke(){},moveTo(){},lineTo(){}};return {width:0,height:0,getContext:()=>context,arcs,pixels:()=>pixels};}
function browser(){vi.stubGlobal('ImageData',class{constructor(data,width,height){Object.assign(this,{data,width,height});}});vi.stubGlobal('getComputedStyle',()=>({getPropertyValue:k=>k==='--gold'?'#ffd100':'#003b5c'}));}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();});
// Exactly the Lens demos' Show points call, on a recording canvas.
function lensShowPoints(m){const c=canvas();drawPoints(c.getContext(),m.s.seedX,m.s.seedY,m.s.grid.next.length,96/m.s.W,80/m.s.H);return c.arcs;}
describe('same-run chances → first draw → moved Lens result',()=>{
 it('uses the captured CDF search intervals, with mask zeros distinct from positive blue and the full maximum in both steps',()=>{
  browser();const {m,snapshot}=fixture(),t=snapshot(),p=effectiveProbabilities(t.cdf),maximum=chanceMaximum(p),map=canvas(),overlay=canvas();
  expect(t.cdf).toEqual(m.s.cdf);expect(t.density).toEqual(m.s.dens);expect(p.reduce((a,b)=>a+b,0)).toBeCloseTo(1,12);
  drawTrace(map,t,'probability');drawTrace(overlay,t,'sites','luminance',{background:'probability'});
  // The canvas mock records dots independently, so its pixels expose the complete identical backgrounds.
  expect(map.pixels()).toEqual(overlay.pixels());
  for(let y=0;y<80;y++)for(let x=0;x<96;x++)expect([...map.pixels().slice((y*96+x)*4,(y*96+x)*4+3)]).toEqual([...Uint8ClampedArray.from(chanceColor(p[outputToWorkingIndex(x,y,t)],maximum))]);
  expect(chanceColor(0,maximum)).toEqual([221,225,228]);expect(chanceColor(maximum,maximum)).toEqual([255,209,0]);expect(chanceColor(maximum/4,maximum)).not.toEqual(chanceColor(0,maximum));
  expect(samplingDiagnostics(t).outsideMask).toBe(0);
 });
 it('opens on exactly the 300 current Lens points after real Honeycomb movement; preserves run, geometry, final pixels and RNG state',()=>{
  browser();vi.stubGlobal('matchMedia',()=>({matches:true}));vi.stubGlobal('cancelAnimationFrame',()=>{});
  const {m,out,snapshot}=fixture(),initial=snapshot();createMotion(m,()=>m.render(out)).relaxOnce();const t=snapshot(),before=structuredClone(t),c=canvas(),scratch=canvas(),view=resultView(t);
  expect(t.runId).toBe(initial.runId);expect(t.realizationId).toBe(initial.realizationId);expect(t.sampledSites).toEqual(initial.sampledSites);expect(t.sites).not.toEqual(t.sampledSites);
  const random=vi.spyOn(Math,'random').mockImplementation(()=>{throw Error('Tutorial must never sample');});
  drawPresentation(c,scratch,t,'sites','luminance',{background:'probability'},view);
  const drawn=scratch.arcs.length?scratch.arcs:c.arcs;
  expect(drawn).toEqual(lensShowPoints(m));expect(drawn).toHaveLength(300);expect(frameForStep(view,'sites')).toBe(frameForStep(view,'probability'));
  for(let k=0;k<300;k++){const [x,y]=drawn[k],[u,v]=workingToView(t,view.focus,t.sites.x[k],t.sites.y[k]);expect(u).toBeCloseTo(x-view.focus.x,9);expect(v).toBeCloseTo(y-view.focus.y,9);}
  // Where they started: the 300 first-draw positions, then the same 300 Lens points on top.
  const start=canvas(),startScratch=canvas();drawPresentation(start,startScratch,t,'sites','luminance',{sites:'start',background:'probability'},view);
  const started=startScratch.arcs.length?startScratch.arcs:start.arcs;
  expect(started.slice(0,300).map(a=>a.slice(0,2))).toEqual(Array.from(t.sampledSites.x,(x,k)=>[x*4,t.sampledSites.y[k]*4]));expect(started.slice(300)).toEqual(lensShowPoints(m));
  drawPresentation(c,scratch,t,'final');expect(c.pixels()).toEqual(t.final.rgba);expect(t).toEqual(before);expect(random).not.toHaveBeenCalled();
  expect(stepPresentation({id:'sites'},t).insight).toContain('Relax moved');expect(stepPresentation({id:'sites'},t).value).toBe('');
 });
 it.each(['grow','relax'])('the default points view equals Lens Show points (seedX/seedY, active count) after %s',kind=>{
  browser();vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']});vi.stubGlobal('matchMedia',()=>({matches:kind==='relax'}));
  vi.stubGlobal('requestAnimationFrame',fn=>setTimeout(()=>fn(performance.now()),16));vi.stubGlobal('cancelAnimationFrame',clearTimeout);
  const {m,out,snapshot}=fixture(),motion=createMotion(m,()=>m.render(out));
  if(kind==='grow'){motion.grow();vi.advanceTimersByTime(300);motion.suspend();}else motion.relaxOnce();
  const t=snapshot(),c=canvas();drawTrace(c,t,'sites');
  if(kind==='grow'){expect(t.parameters.activeSeedCount).toBeLessThan(300);expect(t.parameters.activeSeedCount).toBeGreaterThan(0);}
  else expect(t.sites.x).not.toEqual(t.sampledSites.x);
  expect(c.arcs).toHaveLength(m.s.grid.next.length);expect(c.arcs).toEqual(lensShowPoints(m));
  for(let k=0;k<c.arcs.length;k++){expect(c.arcs[k][0]).toBe(m.s.seedX[k]*(96/m.s.W));expect(c.arcs[k][1]).toBe(m.s.seedY[k]*(80/m.s.H));}
 });
 it('describes recorded counts and empty-mask fallback without a false uniform mixture or redundant all-active status',()=>{
  const {m,out,snapshot}=fixture();m.partition(7);m.render(out);let t=snapshot();expect(stepPresentation({id:'sites'},t).value).toBe('7 of the 300 points are being used in this saved picture.');
  m.setMask(new Uint8Array(m.s.npx));m.updateDensity();m.resample(300,()=>.5);m.partition();m.render(out);t=snapshot();expect(tutorialSteps(t).find(s=>s.id==='probability').text).toContain('equal weight across');expect([...t.density].every(v=>v===1)).toBe(true);expect(stepPresentation({id:'sites'},t).value).toBe('');expect(samplingDiagnostics(t).uniformComponent).toBe(0);
 });
 it('matches a nonuniform masked sampler under a simultaneous bin bound in a separate fixed-seed experiment',()=>{
  const t=fixture().snapshot();let state=10831;const points=sampleSeeds(t.cdf,t.source.width,50000,()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296));
  const d=samplingDiagnostics({...t,sampledSites:points}),bound=Math.sqrt(Math.log(32/1e-6)/(2*50000));
  for(const b of d.bins)expect(Math.abs(b.observed/50000-b.mass)).toBeLessThan(bound);expect(d.outsideMask).toBe(0);expect(Math.max(...d.bins.map(b=>Math.abs(b.mass-b.area)))).toBeGreaterThan(bound);
 });
 it('exposes the existing zero-threshold mask escape without modifying Lens math',()=>{
  const points=sampleSeeds(new Float32Array([0,0,1,1]),2,1,()=>0);expect([...points.x,...points.y]).toEqual([0,0]);
  // The first two pixels have zero mass, but the existing first-CDF>=r search returns pixel 0 at r=0.
  expect([...effectiveProbabilities(new Float32Array([0,0,1,1]))]).toEqual([0,0,1,0]);
 });
});
