import { describe,it,expect,vi,afterEach } from 'vitest';
import { createMosaic } from '../voronoi/index.js';
import { PRESETS } from '../presets.js';
import { createMotion } from '../motion.js';
import { captureComputation } from './engine.js';
import { tutorialSteps } from './steps.js';
import { effectiveProbabilities,samplingDistribution,samplingDiagnostics,siteMovement,inspectionOptions,cdfChartPoints,resolveSitesView } from './sampling-inspection.js';
const rng=()=>{let state=9127;return()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);};
function fixture({N=500,W=13,H=11,style=null,flat=false,masked=false}={}){
 const m=createMosaic(),rgba=new Uint8ClampedArray(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const value=flat?0:x<W/2?30:230;rgba.set([value,flat?0:(y*19)%256,value,255],(y*W+x)*4);}
 m.setSource(rgba,W,H);if(masked)m.setMask(Uint8Array.from({length:W*H},(_,i)=>+(i%W>2&&i%W<W-2)));m.setWeights(.6,.4);m.setStyle(style);m.updateDensity();m.resample(N,rng());
 const out={width:W,height:H,data:new Uint8ClampedArray(W*H*4)};
 const render=()=>{m.partition();m.assign();m.render(out);};render();
 const snapshot=()=>captureComputation(m,{original:{width:W,height:H,rgba:rgba.slice()},region:masked?{width:W,height:H,rgba:out.data.slice()}:null,final:{width:W,height:H,rgba:out.data.slice()}},{mode:masked?'sam':'adaptive',source:{name:'statistical-fixture',originalWidth:W,originalHeight:H},styleId:'fixture',styleLabel:'Fixture',selection:{kind:'sam',generation:1,prompts:[{x:5,y:5}]}});
 return {m,out,render,snapshot};
}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
describe('real sampling distribution, independent of display normalization',()=>{
 it('density and CDF match the current Lens arrays and normalized weights within Float32 rounding',()=>{
  const {m,snapshot}=fixture(),t=snapshot(),p=effectiveProbabilities(t.cdf),sum=t.density.reduce((a,b)=>a+b,0);
  expect(t.density).toEqual(m.s.dens);expect(t.cdf).toEqual(m.s.cdf);
  for(let i=0;i<p.length;i++){expect(t.density[i]).toBeCloseTo(Math.max(1e-6,.6*(1-m.s.lum[i])+.4*m.s.edge[i]),6);expect(p[i]).toBeCloseTo(t.density[i]/sum,6);}
  expect(p.reduce((a,b)=>a+b,0)).toBeCloseTo(1,12);
 });
 it('uses stored search intervals including plateaus and the actual final-pixel rounding tail',()=>{
  const cdf=new Float32Array([0,.25,.25,.8,.999]);const p=effectiveProbabilities(cdf);
  expect([...p.slice(0,3)]).toEqual([0,.25,0]);expect(p[3]).toBe(cdf[3]-.25);expect(p[4]).toBe(1-cdf[3]);
 });
 it('integrates jitter across truly equal-area bins even with odd working dimensions',()=>{
  const {m,snapshot,render}=fixture();m.setWeights(0,0);m.updateDensity();m.resample(500,rng());render();
  const d=samplingDistribution(snapshot());for(const b of d.bins){expect(b.area).toBe(1/16);expect(b.mass).toBeCloseTo(1/16,6);}
  expect(d.bins.reduce((n,b)=>n+b.mass,0)).toBeCloseTo(1,12);expect(d.bins.reduce((n,b)=>n+b.observed,0)).toBe(500);
 });
 it('retains exact original coordinates, defines measured quartiles and has no uniform-mixture component',()=>{
  const {m,snapshot}=fixture({masked:true}),t=snapshot(),before=structuredClone(t),d=samplingDiagnostics(t);
  expect(t.sampledSites.x).toEqual(m.trace.sampledSites.x);expect(t).toEqual(before);expect(d.uniformComponent).toBe(0);
  expect(d.highProbability.pixels).toBe(Math.ceil(t.density.length/4));expect(d.highProbability.mass).toBeGreaterThanOrEqual(d.highProbability.area);expect(d.outsideMask).toBe(0);
  for(const q of [d.highProbability,d.edgeRich,d.darknessRich])expect(Math.abs(q.observed/500-q.mass)).toBeLessThan(Math.sqrt(Math.log(2/.001)/(2*500)));
 });
 it('the actual fixed-seed sampler agrees with bin probabilities under a simultaneous Hoeffding bound',()=>{
  // An offline experiment; no alternate points are ever supplied to Tutorial.
  const t=fixture({N:40000,W:32,H:24}).snapshot(),d=samplingDiagnostics(t),alpha=1e-6,bound=Math.sqrt(Math.log(2*16/alpha)/(2*d.n));
  for(const b of d.bins)expect(Math.abs(b.observed/d.n-b.mass)).toBeLessThan(bound);
  // This fixture is nonuniform: a uniform point generator would fail the check.
  expect(Math.max(...d.bins.map(b=>Math.abs(b.mass-1/16)))).toBeGreaterThan(bound);
 });
 it('CDF chart vertices are selected exact stored values and never hypothetical thresholds',()=>{
  const t=fixture().snapshot(),points=cdfChartPoints(t.cdf,16);
  expect(points[0]).toEqual([0,0]);expect(points.at(-1)).toEqual([1,t.cdf.at(-1)]);
  for(const [x,y]of points.slice(1))expect(y).toBe(t.cdf[Math.round(x*t.cdf.length)-1]);
 });
});
describe('only real inspection differences',()=>{
 it.each(PRESETS.map(p=>[p.id,p.style]))('does not infer relaxation merely from the %s style',(_,style)=>{
  const t=fixture({style}).snapshot(),options=inspectionOptions(t);
  expect(options.sites).toEqual(['lens']);expect(siteMovement(t).moved).toBe(0);expect(tutorialSteps(t).map(s=>s.id)).not.toContain('lloyd');
  expect(options.colors.length).toBe(['glass','tiles','honeycomb'].includes(_)?2:1);
 });
 it('retains the comparison and exact displacement metrics after real Lloyd movement',()=>{
  vi.stubGlobal('matchMedia',()=>({matches:true}));vi.stubGlobal('cancelAnimationFrame',()=>{});
  const {m,out,snapshot}=fixture({N:30});createMotion(m,()=>m.render(out)).relaxOnce();const t=snapshot(),d=siteMovement(t);
  const distances=Array.from(t.sites.x,(x,k)=>Math.hypot(x-t.sampledSites.x[k],t.sites.y[k]-t.sampledSites.y[k]));
  expect(d.moved).toBe(distances.filter(x=>x>0).length);expect(d.working.mean).toBe(distances.reduce((a,b)=>a+b,0)/30);expect(d.working.max).toBe(Math.max(...distances));
  expect(inspectionOptions(t).sites).toEqual(['lens','start']);expect(tutorialSteps(t).map(s=>s.id)).toContain('lloyd');
 });
 it('records the Grow count difference but offers no "Where they started" view when nothing moved',()=>{
  const {m,out,snapshot}=fixture();m.partition(20);m.render(out);const t=snapshot(),d=inspectionOptions(t);
  expect(d.movement.moved).toBe(0);expect(d.movement.countDifferent).toBe(true);expect(d.sites).toEqual(['lens']);
 });
 it('keeps older saved points-view names readable',()=>{
  expect(resolveSitesView('rendered')).toBe('lens');for(const old of ['sampled','chosen','combined'])expect(resolveSitesView(old)).toBe('start');
  expect(resolveSitesView('lens')).toBe('lens');expect(resolveSitesView('start')).toBe('start');expect(resolveSitesView('nonsense')).toBeNull();expect(resolveSitesView(undefined)).toBeNull();
 });
 it('hides identical feature/color arrays but retains nonzero differences even when subtle',()=>{
  const t=fixture({flat:true,style:PRESETS[1].style}).snapshot();expect(inspectionOptions(t).features).toHaveLength(1);expect(inspectionOptions(t).colors).toHaveLength(1);
  t.features.edges[0]=1e-8;expect(inspectionOptions(t).features).toHaveLength(2);
  t.sites.x[0]+=1e-5;expect(inspectionOptions(t).sites).toHaveLength(2);
 });
 it('step ordering and artifact selection remain specific to actual execution',()=>{
  const ordinary=fixture().snapshot(),triangles=fixture({style:PRESETS[3].style,masked:true}).snapshot();
  expect(tutorialSteps(ordinary).map(s=>s.id)).toEqual(['original','features','probability','sites','ownership','colors','final']);
  expect(tutorialSteps(ordinary).find(s=>s.id==='colors').inspections).toHaveLength(1);
  expect(tutorialSteps(triangles).map(s=>s.id)).toEqual(['original','mask','features','probability','sites','ownership','colors','delaunay','region','final']);
 });
});

it('reports real Float32 CDF collapse instead of claiming every positive density is sampleable',()=>{
 const {m,render,snapshot}=fixture({W:100,H:100,flat:true});m.s.rgba.set([255,255,255,255],(m.s.npx-2)*4);m.setSource(m.s.rgba,100,100);m.updateDensity();m.resample(500,rng());render();
 const t=snapshot(),d=samplingDiagnostics(t);expect(t.density[t.density.length-2]).toBeGreaterThan(0);expect(d.probabilities[d.probabilities.length-2]).toBe(0);expect(d.collapsedPositivePixels).toBeGreaterThan(0);
});
