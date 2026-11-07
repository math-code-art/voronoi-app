import { describe, it, expect, vi, afterEach } from 'vitest';
import { createMosaic } from '../voronoi/index.js';
import { PRESETS } from '../presets.js';
import { createMotion } from '../motion.js';
import { captureComputation } from './engine.js';
import { drawTrace } from './visuals.js';
import { tutorialSteps, samplingProbabilities } from './steps.js';
import { stageLayout } from './stage-layout.js';

function computation(style = null, masked = false) {
  const W = 9, H = 9, m = createMosaic(), rgba = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) rgba.set([x * 30, y * 30, (x + y) * 15, 255], (y * W + x) * 4);
  m.setSource(rgba, W, H);
  const mask = masked ? Uint8Array.from({length:W * H}, (_, i) => +(i % W > 1 && i % W < 7 && Math.floor(i / W) > 1 && Math.floor(i / W) < 7)) : null;
  m.setMask(mask); m.setWeights(.35, .65); m.setStyle(style); m.updateDensity();
  let state = 17; m.resample(12, () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296));
  const out = {width:W, height:H, data:new Uint8ClampedArray(W * H * 4)};
  const render = () => { m.partition(); m.assign(); m.render(out); }; render();
  const snapshot = () => {
    const final = rgba.slice(); for (let p = 0; p < W * H; p++) if (out.data[p * 4 + 3]) final.set(out.data.subarray(p * 4, p * 4 + 4), p * 4);
    return captureComputation(m, {original:{width:W,height:H,rgba},region:masked ? {width:W,height:H,rgba:out.data} : null,final:{width:W,height:H,rgba:final}}, {mode:masked?'sam':'adaptive',source:{name:'actual-rgb-fixture',originalWidth:W,originalHeight:H},styleId:'fixture',styleLabel:'Fixture',selection:{kind:'sam',generation:3,prompts:[{x:4,y:4}]}});
  };
  return {m, out, snapshot, render};
}
// A recording context checks artifact reads/overlay coordinates. It is not a second renderer.
function recordingCanvas() {
  vi.stubGlobal('ImageData', class { constructor(data,width,height) {this.data=data;this.width=width;this.height=height;} });
  vi.stubGlobal('getComputedStyle', () => ({getPropertyValue:key=>key==='--gold'?'#ffd100':'#003b5c'}));
  let pixels;
  const ctx = {putImageData:img=>{pixels=img.data.slice();},getImageData:()=>({data:pixels.slice()}),beginPath:vi.fn(),closePath:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),arc:vi.fn(),fill:vi.fn(),stroke:vi.fn()};
  return {canvas:{getContext:()=>ctx},ctx,pixels:()=>pixels};
}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});

describe('independent checks against the actual Lens equations',()=>{
  it('decodes sRGB before Rec.709 luminance, and uses normalized Sobel with zero borders',()=>{
    const m=createMosaic(), rgba=new Uint8ClampedArray(36);
    for(let y=0;y<3;y++)for(let x=0;x<3;x++)rgba.set([0,[0,128,255][x],0,255],(y*3+x)*4);
    m.setSource(rgba,3,3);
    expect(m.s.lum[4]).toBeCloseTo(.7152 * .21586050011389926,7);
    expect(m.s.lum[5]).toBeCloseTo(.7152,7);
    expect([...m.s.edge]).toEqual([0,0,0,0,1,0,0,0,0]);
    m.setSource(new Uint8ClampedArray(36).fill(255),3,3);expect([...m.s.edge]).toEqual(new Array(9).fill(0));
  });
  it.each([[1,0],[0,1],[.35,.65],[0,0]])('uses actual weights %s/%s, the floor, and recorded Float32 CDF intervals',(wb,we)=>{
    const {m}=computation();m.setWeights(wb,we);m.updateDensity();
    for(let i=0;i<m.s.dens.length;i++)expect(m.s.dens[i]).toBeCloseTo(Math.max(1e-6,wb*(1-m.s.lum[i])+we*m.s.edge[i]),6);
    const p=samplingProbabilities(m.s.cdf),sum=[...m.s.dens].reduce((a,b)=>a+b,0);
    expect([...p].reduce((a,b)=>a+b,0)).toBeCloseTo(1,7);
    for(let i=0;i<p.length;i++)expect(p[i]).toBeCloseTo(m.s.dens[i]/sum,6);
  });
  it('retains the sampler’s threshold-equality and Float32 boundary conventions exactly',()=>{
    const m=createMosaic();m.setSource(new Uint8ClampedArray(4*4*4).fill(255),4,4);
    const mask=new Uint8Array(16);mask[5]=1;m.setMask(mask);m.updateDensity();
    const values=[0,.5,.5,.5,.999999999,.999999999];let n=0;
    m.resample(2,()=>values[n++]);m.partition();m.render({width:4,height:4,data:new Uint8ClampedArray(64)});
    // r=0 selects the first equal CDF (including a zero prefix). Float32 can round jitter to a boundary.
    expect([...m.trace.sampledSites.x]).toEqual([.5,2]);expect([...m.trace.sampledSites.y]).toEqual([.5,2]);
    expect(n).toBe(6);
  });
  it('records transparent masked rendering and exact source-over compositing outside the selected region',()=>{
    const {m,snapshot}=computation(PRESETS[3].style,true),t=snapshot();
    expect(t.selection.mask).toEqual(m.s.mask);expect(t.selection.generation).toBe(3);
    for(let p=0;p<m.s.mask.length;p++)if(!m.s.mask[p]){
      expect(t.region.rgba[p*4+3]).toBe(0);expect(t.final.rgba.slice(p*4,p*4+4)).toEqual(t.original.rgba.slice(p*4,p*4+4));
    }
  });
  it('distinguishes an empty-mask uniform fallback from the mask that still clips the effect',()=>{
    const {m,render,snapshot}=computation(null,true);m.s.mask.fill(0);m.updateDensity();m.resample(12,()=>.5);render();
    const t=snapshot();expect([...t.density]).toEqual(new Array(81).fill(1));expect(t.final.rgba).toEqual(t.original.rgba);
    expect(tutorialSteps(t).find(s=>s.id==='probability').detail).toContain('uniform');
  });
  it('uses the floored, clamped current-site RGB rather than a region mean or the original sampled position',()=>{
    const {m,snapshot}=computation(PRESETS[1].style);m.s.seedX[0]=2.9;m.s.seedY[0]=6.4;m.partition();m.render({width:9,height:9,data:new Uint8ClampedArray(324)});
    const t=snapshot();expect([...t.colors.source.slice(0,3)]).toEqual([...t.source.rgba.slice((6*9+2)*4,(6*9+2)*4+3)]);
    expect(t.sites.x[0]).not.toBe(t.sampledSites.x[0]);
  });
});

describe('Tutorial artifact provenance and read-only inspection',()=>{
  it.each(PRESETS.map(p=>[p.id,p.style]))('ties every %s stage to existing captured artifacts and executed operations',(_,style)=>{
    const {snapshot}=computation(style,true),t=snapshot(),steps=tutorialSteps(t);
    for(const step of steps)for(const path of step.artifacts)expect(path.split('.').reduce((v,key)=>v?.[key],t)).toBeDefined();
    expect(steps.some(s=>s.id==='delaunay')).toBe(!!t.geometry.triangles?.length);expect(steps.some(s=>s.id==='lloyd')).toBe(false);
  });
  it('presents exact recorded first-draw and current Lens positions after actual Lloyd execution',()=>{
    const {m,out,snapshot}=computation();vi.stubGlobal('matchMedia',()=>({matches:true}));vi.stubGlobal('cancelAnimationFrame',vi.fn());
    createMotion(m,()=>m.render(out)).relaxOnce();const t=snapshot(),a=recordingCanvas(),current=[...t.sites.x].map((x,k)=>[x,t.sites.y[k]]);
    drawTrace(a.canvas,t,'sites','luminance',{sites:'start'});
    // Where they started: every first-draw position, then the current Lens points on top.
    expect(a.ctx.arc.mock.calls.map(c=>c.slice(0,2))).toEqual([...[...t.sampledSites.x].map((x,k)=>[x,t.sampledSites.y[k]]),...current]);
    a.ctx.arc.mockClear();drawTrace(a.canvas,t,'sites','luminance',{sites:'lens'});
    expect(a.ctx.arc.mock.calls.map(c=>c.slice(0,2))).toEqual(current);
    expect(tutorialSteps(t).some(s=>s.id==='lloyd')).toBe(true);
  });
  it('renders captured working-grid feature values at the shared output coordinate mapping',()=>{
    const t=computation().snapshot(),a=recordingCanvas();
    for(const mode of ['luminance','edges']){
      drawTrace(a.canvas,t,'features',mode);
      for(let i=0;i<t.source.width*t.source.height;i++){
        const value=new Uint8ClampedArray([t.features[mode][i]*255])[0];
        expect([...a.pixels().slice(i*4,i*4+4)]).toEqual([value,value,value,255]);
      }
    }
  });
  it('shows actual perturbed Delaunay vertices and omits the degenerate sentinel-only result',()=>{
    const {m,render,snapshot}=computation({triangles:true});
    m.s.seedX.set(Float32Array.from({length:12},(_,i)=>.5+i*.5));m.s.seedY.fill(4);render();
    const t=snapshot(),a=recordingCanvas();drawTrace(a.canvas,t,'delaunay');
    expect(a.ctx.arc.mock.calls.map(c=>c.slice(0,2))).toEqual([...t.sites.x].map((_,k)=>[t.geometry.trianglePoints[k*2],t.geometry.trianglePoints[k*2+1]]));
    m.s.seedX.fill(4);m.s.seedY.fill(4);render();
    const degenerate=snapshot();expect(degenerate.geometry.triangles).not.toBeNull();expect(tutorialSteps(degenerate).some(s=>s.id==='delaunay')).toBe(false);
  });
  it('reads probability from the actual CDF, never the density or feature display',()=>{
    const t=computation().snapshot(),a=recordingCanvas();Object.defineProperty(t,'density',{get:()=>{throw Error('Used density instead of CDF');}});
    Object.defineProperty(t,'features',{get:()=>{throw Error('Used features instead of CDF');}});
    expect(()=>drawTrace(a.canvas,t,'probability')).not.toThrow();
  });
  it('shows exact captured source/styled colors at the recorded output ownership labels',()=>{
    const t=computation(PRESETS[1].style,true).snapshot(),a=recordingCanvas();
    for(const mode of ['source','styled']){
      drawTrace(a.canvas,t,'colors','luminance',{colors:mode});
      for(let p=0;p<t.geometry.labels.length;p++)if(t.geometry.labels[p]>=0)expect([...a.pixels().slice(p*4,p*4+3)]).toEqual([...t.colors[mode].slice(t.geometry.labels[p]*3,t.geometry.labels[p]*3+3)]);
    }
  });
  it('never resamples, partitions, relaxes or mutates actual data when navigating every step and inspection',()=>{
    const {m,snapshot}=computation(PRESETS[3].style,true),t=snapshot(),before=structuredClone(t),a=recordingCanvas();
    const random=vi.spyOn(Math,'random').mockImplementation(()=>{throw Error('Unexpected random draw');});
    const operations=['resample','partition','assign','relaxTargets','updateDensity'].map(key=>vi.spyOn(m,key));
    for(const step of tutorialSteps(t))for(const view of [{},{sites:'rendered',colors:'source'}])drawTrace(a.canvas,t,step.id,'luminance',view);
    expect(random).not.toHaveBeenCalled();for(const op of operations)expect(op).not.toHaveBeenCalled();expect(t).toEqual(before);
    expect(a.pixels()).toEqual(t.final.rgba);
  });
});

describe('result-specific stable display geometry',()=>{
  it.each([[512,512],[342,512],[128,512],[512,342],[512,116]])('keeps the %s×%s frame intrinsic and bounded across viewports',(width,height)=>{
    for(const [vw,vh] of [[360,800],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]]){
      const availableWidth=vw>=900?Math.min(640,vw*.55):vw-32;
      const input={width,height,availableWidth,viewportHeight:vh,desktop:vw>=900};
      const a=stageLayout(input);expect(a.width/a.height).toBeCloseTo(width/height,10);expect(a.width).toBeLessThanOrEqual(Math.min(width,availableWidth-2));expect(a.height).toBeLessThanOrEqual(480);
      expect(stageLayout(input)).toEqual(a);
    }
  });
});
