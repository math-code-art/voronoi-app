import { describe, it, expect, vi, afterEach } from 'vitest';
import { createMosaic, nearestSeed } from '../voronoi/index.js';
import { PRESETS } from '../presets.js';
import { createMotion } from '../motion.js';
import { captureComputation, acceptsSamResult, maskIdentity } from './engine.js';
import { tutorialSteps, samplingProbabilities, siteToOutput, outputToWorkingIndex } from './steps.js';
import { drawTrace } from './visuals.js';
const rng = () => { let n=1729; return () => ((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296); };
function fixture(style=null, masked=false, observed=true, W=24,H=18, OW=48,OH=36) {
  const m=createMosaic({trace:observed}), rgba=new Uint8ClampedArray(W*H*4), mask=masked ? new Uint8Array(W*H) : null;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++) { const o=(y*W+x)*4; rgba.set([x*7,y*11,(x+y)*5,255],o); if(mask) mask[y*W+x]=+(x>3&&x<W-4&&y>2&&y<H-3); }
  m.setSource(rgba,W,H); m.setMask(mask); m.setWeights(.37,.63); m.setStyle(style); m.updateDensity(); m.resample(32,rng()); m.partition(); m.assign();
  const out={width:OW,height:OH,data:new Uint8ClampedArray(OW*OH*4)}; m.render(out);
  const frame={width:OW,height:OH,rgba:out.data};
  const ui={mode:masked?'sam':'adaptive',source:{name:'fixture.png',originalWidth:W,originalHeight:H},styleId:'fixture',styleLabel:'Fixture',selection:{kind:'sam',prompts:[{x:W/2,y:H/2}]}};
  return {m,out,ui,snapshot:()=>captureComputation(m,{original:frame,region:masked?frame:null,final:frame},ui)};
}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();});
describe('actual execution trace',()=>{
  it.each(PRESETS.map(p=>[p.id,p.style]))('keeps %s output byte-identical with observation enabled/disabled',(_,style)=>{
    for(const mask of [false,true]) { const a=fixture(style,mask), b=fixture(style,mask,false); expect(a.out.data).toEqual(b.out.data); expect(a.m.s.seedX).toEqual(b.m.s.seedX); expect(a.m.s.cdf).toEqual(b.m.s.cdf); }
  });
  it('captures the image, effective weights, actual features, distribution, sites and exact output as owned copies',()=>{
    const {m,out,snapshot}=fixture(), t=snapshot();
    expect(t.source.id).toBe(m.trace.sourceId); expect(t.runId).toBe(m.trace.runId);
    expect(t.parameters).toEqual({brightnessWeight:.37,edgeWeight:.63,seedCount:32,activeSeedCount:32});
    for(const [key,actual] of [['density',m.s.dens],['cdf',m.s.cdf]]) { expect(t[key]).toEqual(actual); expect(t[key]).not.toBe(actual); }
    expect(t.features.luminance).toEqual(m.s.lum); expect(t.features.edges).toEqual(m.s.edge);
    expect(t.sites.x).toEqual(m.s.seedX); expect(t.sampledSites.y).toEqual(m.s.seedY); expect(t.final.rgba).toEqual(out.data);
    m.s.seedX[0]++; out.data[0]++; expect(t.sites.x[0]).not.toBe(m.s.seedX[0]); expect(t.final.rgba[0]).not.toBe(out.data[0]);
  });
  it('associates new draws with unique identities without consuming additional sampling randomness',()=>{
    const {m}=fixture(), rand=vi.fn(rng()), old=m.trace.runId, source=m.trace.sourceId;
    m.resample(32,rand); expect(rand).toHaveBeenCalledTimes(96); expect(m.trace.runId).not.toBe(old); expect(m.trace.sourceId).toBe(source);
    m.setSource(m.s.rgba,24,18); expect(m.trace.sourceId).not.toBe(source);
  });
  it('does not expose an old rendered frame as a newly sampled or newly loaded result',()=>{
    const {m,out,snapshot}=fixture();
    m.resample(32,rng()); expect(snapshot()).toBeNull();
    m.partition();m.render(out);expect(snapshot()).not.toBeNull();
    m.setSource(m.s.rgba,24,18);expect(snapshot()).toBeNull();
  });
  it('retains density weights until the requested computation actually executes',()=>{
    const {m,snapshot}=fixture(); m.setWeights(.1,.9);
    expect(snapshot().parameters.brightnessWeight).toBe(.37);
    m.updateDensity();m.resample(32,rng());m.partition();m.render({width:48,height:36,data:new Uint8ClampedArray(48*36*4)});
    expect(snapshot().parameters.brightnessWeight).toBe(.1);
  });
  it('records output ownership exactly at renderer pixel centres, including the mask',()=>{
    const {m,snapshot}=fixture(null,true),t=snapshot();
    expect(t.selection.mask).toEqual(m.s.mask); expect(t.selection.id).toBe(maskIdentity(m.s.mask,m.trace.sourceId));
    for(let y=0;y<t.final.height;y++) for(let x=0;x<t.final.width;x++) {
      const mask=t.selection.mask[outputToWorkingIndex(x,y,t)];
      expect(t.geometry.labels[y*t.final.width+x]).toBe(mask?nearestSeed(m.s.grid,(x+.5)*m.s.W/t.final.width,(y+.5)*m.s.H/t.final.height):-1);
    }
  });
  it('preserves source pixels when the actual transparent layer is composited outside the mask',()=>{
    const {out,snapshot}=fixture({triangles:true},true),t=snapshot(),background=new Uint8ClampedArray(out.data.length).fill(77),composite=background.slice();
    for(let p=0;p<out.width*out.height;p++) if(out.data[p*4+3]) composite.set(out.data.subarray(p*4,p*4+4),p*4);
    let outside=0;
    for(let p=0;p<t.geometry.labels.length;p++) if(t.geometry.labels[p]===-1) { expect(composite.slice(p*4,p*4+4)).toEqual(background.slice(p*4,p*4+4)); outside++; }
    expect(outside).toBeGreaterThan(0);
  });
  it('includes Delaunay only when it was invoked and preserves actual connectivity/coordinates',()=>{
    const a=fixture().snapshot(),b=fixture({triangles:true}).snapshot();
    expect(tutorialSteps(a).map(s=>s.id)).not.toContain('delaunay'); expect(tutorialSteps(b).map(s=>s.id)).toContain('delaunay');
    expect(b.geometry.triangles.length).toBeGreaterThan(0);
    for(let k=0;k<b.parameters.activeSeedCount;k++) expect([...b.geometry.trianglePoints.slice(k*2,k*2+2)]).toEqual(siteToOutput(b.sites.x[k],b.sites.y[k],b));
    a.style.id='honeycomb'; expect(tutorialSteps(a).map(s=>s.id)).not.toContain('lloyd');
    expect(tutorialSteps(a).map(s=>s.id)).not.toContain('mask');
    expect(tutorialSteps(fixture(null,true).snapshot()).map(s=>s.id)).toContain('region');
  });
  it('uses the actual styled colors and CDF increments without generating another draw on step navigation',()=>{
    const {m,snapshot}=fixture(PRESETS[1].style),t=snapshot(),random=vi.spyOn(Math,'random').mockImplementation(()=>{throw Error('independent sampling');});
    for(let i=0;i<10;i++) tutorialSteps(t);
    expect(t.colors.styled).toEqual(m.trace.artifacts.colors);
    const p=samplingProbabilities(t.cdf); expect([...p].reduce((a,b)=>a+b,0)).toBeCloseTo(1,6);
    expect(random).not.toHaveBeenCalled();
  });
  it.each([[18,48,192,512],[48,18,512,192],[24,24,512,512],[18,90,102,512],[90,18,512,102]])('aligns overlays at working %i×%i and output %i×%i',(W,H,OW,OH)=>{
    const t=fixture(null,false,true,W,H,OW,OH).snapshot();
    expect(siteToOutput(W/2,H/2,t)).toEqual([OW/2,OH/2]);
    expect(outputToWorkingIndex(0,0,t)).toBe(0); expect(outputToWorkingIndex(OW-1,OH-1,t)).toBe(W*H-1);
    for(const cssWidth of [328,358,398,720,832]) { const [x,y]=siteToOutput(W/2,H/2,t); expect(x/OW*cssWidth).toBe(cssWidth/2); expect(y/OH*(cssWidth*OH/OW)).toBeCloseTo(cssWidth*OH/OW/2); }
  });
  it('draws final Tutorial bytes directly from the captured Lens frame',()=>{
    const t=fixture().snapshot(); let image;
    vi.stubGlobal('ImageData',class {constructor(data,width,height){this.data=data;this.width=width;this.height=height;}});
    const canvas={getContext:()=>({putImageData:img=>image=img})}; drawTrace(canvas,t,'final');
    expect(image.data).toEqual(t.final.rgba); expect(canvas.width).toBe(t.final.width); expect(canvas.height).toBe(t.final.height);
  });
  it('rejects stale SAM image/generation/index results and accepts the current prediction',()=>{
    const msg={type:'mask',sourceId:'current',gen:9,id:1};
    expect(acceptsSamResult(msg,'previous',9,2)).toBe(false);expect(acceptsSamResult(msg,'current',10,2)).toBe(false);expect(acceptsSamResult(msg,'current',9,1)).toBe(false);expect(acceptsSamResult(msg,'current',9,2)).toBe(true);
    expect(acceptsSamResult({type:'encoded',sourceId:'previous'},'current',9,2)).toBe(false);
  });
});
describe('actual motion history and navigation pause',()=>{
  function clock(){vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']});vi.stubGlobal('matchMedia',()=>({matches:false}));vi.stubGlobal('requestAnimationFrame',fn=>setTimeout(()=>fn(performance.now()),16));vi.stubGlobal('cancelAnimationFrame',clearTimeout);}
  it('records real Lloyd targets and completed iteration positions',()=>{
    clock();vi.stubGlobal('matchMedia',()=>({matches:true}));const {m,out,snapshot}=fixture(),target=m.relaxTargets(),before=m.s.seedX.slice(),sampled=m.trace.sampledSites.x.slice();
    const motion=createMotion(m,()=>m.render(out));motion.relaxOnce();
    expect(m.trace.iterationCount).toBe(1); expect(m.trace.iterations[0].beforeX).toEqual(before);expect(m.trace.iterations[0].targetX).toEqual(target.x);expect(m.s.seedX).toEqual(target.x);expect(m.trace.sampledSites.x).toEqual(sampled);
    expect(tutorialSteps(snapshot()).map(s=>s.id)).toContain('lloyd');
  });
  it('reports an explicitly paused Breathe as idle rather than promising navigation will resume it',()=>{
    clock();vi.stubGlobal('matchMedia',()=>({matches:true}));const {m,out}=fixture();
    const changes=[],motion=createMotion(m,()=>m.render(out),{onBreatheChange:on=>changes.push(on)});
    motion.toggleBreathe();expect(changes.at(-1)).toBe(true);
    motion.toggleBreathe();expect(changes.at(-1)).toBe(false);expect(m.trace.animation.kind).toBe('idle');
    const revision=m.trace.renderRevision;motion.suspend();motion.resume();vi.advanceTimersByTime(1000);expect(m.trace.renderRevision).toBe(revision);
  });
  it('pauses and resumes the same Grow without resampling or advancing while hidden',()=>{
    clock();const {m,out}=fixture(),run=m.trace.runId,sites=m.s.seedX.slice(),motion=createMotion(m,()=>m.render(out));
    motion.grow();vi.advanceTimersByTime(320);motion.suspend();const n=m.s.grid.next.length,revision=m.trace.renderRevision;
    vi.advanceTimersByTime(5000);expect(m.s.grid.next.length).toBe(n);expect(m.trace.renderRevision).toBe(revision);
    motion.resume();vi.advanceTimersByTime(3000);expect(m.s.grid.next.length).toBe(32);expect(m.s.seedX).toEqual(sites);expect(m.trace.runId).toBe(run);
  });
});

describe('saved snapshot race protection',()=>{
  it('cannot replace a newly live workspace with a late saved snapshot',async()=>{
    vi.resetModules();
    const open={},get={};
    vi.stubGlobal('sessionStorage',{getItem:()=> 'fixture-tab'});
    vi.stubGlobal('indexedDB',{open:()=>open});
    const session=await import('./session.js');
    const loading=session.loadSavedTrace();
    open.result={transaction:()=>({objectStore:()=>({get:()=>get})})};open.onsuccess();
    await Promise.resolve();
    session.setLiveLens();
    get.result={trace:{version:1,runId:'old-saved'},updatedAt:Date.now()};get.onsuccess();
    expect(await loading).toBeNull();expect(session.getCurrentTrace()).toBeNull();
  });
});
