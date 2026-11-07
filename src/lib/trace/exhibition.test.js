import {describe,it,expect,vi,afterEach} from 'vitest';
import {createMosaic} from '../voronoi/index.js';
import {createMotion} from '../motion.js';
import {captureComputation} from './engine.js';
import {resultView,frameForStep,workingToView,sitePopulation,resolveStepId} from './exhibition-view.js';
import {drawPresentation} from './presentation-canvas.js';
import {drawTrace} from './visuals.js';
import {tutorialSteps} from './steps.js';
import {stageLayout} from './stage-layout.js';
import {stepPresentation} from './presentation.js';
import {POINT_STYLE} from '../points-overlay.js';
function fixture({N=500,maskAt=(x,y)=>x>=12&&x<17&&y>=8&&y<13,style=null}={}){
 const W=32,H=24,OW=96,OH=72,m=createMosaic(),rgba=Uint8ClampedArray.from({length:W*H*4},(_,i)=>i%4===3?255:(i*19)%256);
 m.setSource(rgba,W,H);if(maskAt)m.setMask(Uint8Array.from({length:W*H},(_,i)=>+maskAt(i%W,Math.floor(i/W))));m.setStyle(style);m.updateDensity();let seed=1027;m.resample(N,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
 const out={width:OW,height:OH,data:new Uint8ClampedArray(OW*OH*4)};m.partition();m.assign();
 const render=()=>m.render(out);render();
 const original=Uint8ClampedArray.from({length:OW*OH*4},(_,i)=>i%4===3?255:(i*7)%256);
 const snapshot=()=>captureComputation(m,{original:{width:OW,height:OH,rgba:original},region:maskAt?{width:OW,height:OH,rgba:out.data}:null,final:{width:OW,height:OH,rgba:out.data}},{mode:maskAt?'sam':'adaptive',source:{name:'exhibition-fixture',originalWidth:W,originalHeight:H},styleId:'fixture',styleLabel:'Mosaic',selection:{kind:'sam',generation:1,prompts:[{x:14,y:10}]}});
 return {m,out,render,snapshot};
}
function canvas(){
 let data=new Uint8ClampedArray(),width=0;
 const arcs=[],colors=[];
 const ctx={putImageData(img){data=img.data.slice();width=img.width;},getImageData(x,y,w,h){const a=new Uint8ClampedArray(w*h*4);for(let row=0;row<h;row++)a.set(data.subarray(((y+row)*width+x)*4,((y+row)*width+x+w)*4),row*w*4);return {data:a,width:w,height:h};},beginPath(){},closePath(){},moveTo(){},lineTo(){},stroke(){},arc(...a){arcs.push(a);},fill(){colors.push(ctx.fillStyle);}};
 const c={width:0,height:0,getContext:()=>ctx};return {canvas:c,ctx,arcs,colors,pixels:()=>data};
}
function browserMocks(){vi.stubGlobal('ImageData',class{constructor(data,width,height){Object.assign(this,{data,width,height});}});vi.stubGlobal('getComputedStyle',()=>({getPropertyValue:k=>k==='--gold'?'#ffd100':'#003b5c'}));}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();});
describe('recorded sampled to active progression',()=>{
 it('reproduces 500 sampled to 10 active from real Grow without a SAM filtering pass',()=>{
  vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']});vi.stubGlobal('matchMedia',()=>({matches:false}));vi.stubGlobal('requestAnimationFrame',fn=>setTimeout(()=>fn(performance.now()),16));vi.stubGlobal('cancelAnimationFrame',clearTimeout);
  const {m,render,snapshot}=fixture(),original=m.trace.sampledSites.x.slice(),motion=createMotion(m,render);
  motion.grow();vi.advanceTimersByTime(288);motion.suspend();const t=snapshot(),p=sitePopulation(t);
  expect(t.animation.kind).toBe('grow');expect(t.parameters.activeSeedCount).toBe(10);expect(t.sampledSites.x).toEqual(original);expect(t.sites.x).toEqual(original);
  expect(p).toMatchObject({sampled:500,active:10,inactive:490,sampledInside:500,activeInside:10,activation:'array-prefix',cause:'grow'});
  expect(stepPresentation({id:'sites'},t).value).toBe('10 of the 500 points are being used while the picture grows.');expect(tutorialSteps(t).find(s=>s.id==='sites').text).toContain('10 points that made your mosaic');expect(tutorialSteps(t).find(s=>s.id==='sites').detail).toContain('began as 500 points');
 });
 it('never presents an inactive first-draw point as a Lens point',()=>{
  browserMocks();const {m,render,snapshot}=fixture({N:30});m.partition(4);render();const t=snapshot(),c=canvas();drawTrace(c.canvas,t,'sites','luminance',{});
  expect(c.colors).toEqual(Array(4).fill(POINT_STYLE.color));
  expect(c.arcs.map(a=>a.slice(0,2))).toEqual(Array.from(t.sites.x.slice(0,4),(x,k)=>[x*3,t.sites.y[k]*3]));
  const start=canvas();drawTrace(start.canvas,t,'sites','luminance',{sites:'start'});
  expect(start.colors.filter(x=>x===POINT_STYLE.color)).toHaveLength(4);expect(start.colors.filter(x=>x!==POINT_STYLE.color)).toHaveLength(30);
 });
 it('separates mask-center counts from membership in the rendering prefix',()=>{
  const {m,render,snapshot}=fixture({N:20});m.s.seedX[0]=0;m.s.seedY[0]=0;m.partition(3);render();const p=sitePopulation(snapshot());
  expect(p.active).toBe(3);expect(p.activeInside).toBe(2);expect(p.sampledInside).toBe(20);expect(p.activeVisible).toBe(2);
 });
 it('does not infer Grow when only a partial prefix with idle metadata is available',()=>{
  const {m,render,snapshot}=fixture();m.partition(10);render();expect(sitePopulation(snapshot()).cause).toBe('recorded-prefix');
 });
});
describe('one genuine selected-mask view',()=>{
 it.each([
  ['small',(x,y)=>x>=12&&x<17&&y>=8&&y<13],
  ['irregular',(x,y)=>x>5&&y>4&&x+y<30&&((x+y)%3!==0)],
  ['disjoint',(x,y)=>(x===2&&y===3)||(x>=24&&y>=18)],
  ['edge',(x,y)=>x<2&&y<3],
 ])('includes every selected pixel and all components with a stable padded %s ROI',(_,maskAt)=>{
  const t=fixture({maskAt}).snapshot(),v=resultView(t);expect(resultView(t)).toBe(v);expect(v.focus.x).toBeGreaterThanOrEqual(0);expect(v.focus.y).toBeGreaterThanOrEqual(0);
  for(let y=0;y<t.source.height;y++)for(let x=0;x<t.source.width;x++)if(t.selection.mask[y*t.source.width+x]){const [px,py]=workingToView(t,v.focus,x,y);expect(px).toBeGreaterThanOrEqual(0);expect(py).toBeGreaterThanOrEqual(0);expect(px+3).toBeLessThanOrEqual(v.focus.width);expect(py+3).toBeLessThanOrEqual(v.focus.height);}
  for(const s of tutorialSteps(t))expect(frameForStep(v,s.id)).toBe(['original','final'].includes(s.id)?v.full:v.focus);
 });
 it.each([null,()=>false,()=>true])('uses full bounds for unmasked, empty or full selections',maskAt=>{
  const t=fixture({maskAt}).snapshot(),v=resultView(t);expect(v.focus).toBe(v.full);expect(v.full).toEqual({x:0,y:0,width:96,height:72});
 });
 it('keeps full-frame first/final bytes and copies the exact focused rectangle of every intermediate',()=>{
  browserMocks();const t=fixture({N:30,style:{triangles:true}}).snapshot(),v=resultView(t),before=structuredClone(t),target=canvas(),scratch=canvas(),reference=canvas();
  const random=vi.spyOn(Math,'random').mockImplementation(()=>{throw Error('replacement sample');});
  for(const step of tutorialSteps(t)){
   const inspection={sites:'combined'};drawTrace(reference.canvas,t,step.id,'luminance',inspection);const f=drawPresentation(target.canvas,scratch.canvas,t,step.id,'luminance',inspection,v);
   expect(target.pixels()).toEqual(reference.ctx.getImageData(f.x,f.y,f.width,f.height).data);
   if(['original','final'].includes(step.id))expect([target.canvas.width,target.canvas.height]).toEqual([96,72]);else expect(f).toBe(v.focus);
  }
  expect(t).toEqual(before);expect(random).not.toHaveBeenCalled();
 });
 it('uses one explicit translation for sites, masks and ownership in focused coordinates',()=>{
  const t=fixture().snapshot(),v=resultView(t),f=v.focus;
  for(let k=0;k<t.parameters.activeSeedCount;k++){const [x,y]=workingToView(t,f,t.sites.x[k],t.sites.y[k]);expect(x+f.x).toBe(t.sites.x[k]*3);expect(y+f.y).toBe(t.sites.y[k]*3);}
  expect(v.outline).not.toBe('');expect(frameForStep(v,'ownership')).toBe(frameForStep(v,'sites'));
 });
});
describe('visitor hierarchy retains the executed mathematics',()=>{
 it('merges density and probability, aliases the old saved ID and keeps formulas/CDF in the detailed layer',()=>{
  const t=fixture({maskAt:null}).snapshot(),steps=tutorialSteps(t),p=steps.find(s=>s.id==='probability');
  expect(steps.map(s=>s.id)).toEqual(['original','features','probability','sites','ownership','colors','final']);expect(resolveStepId('density')).toBe('probability');
  expect(p.text).toContain('Gold');expect(p.text).not.toMatch(/CDF|row-major|Float32|ρ/);expect(p.detail).toContain('cumulative distribution');expect(p.detail).toContain('ρᵢ');expect(p.artifacts).toEqual(['density','cdf']);
  for(const step of steps)expect(stepPresentation(step,t).insight).not.toMatch(/arg min|CDF|Rlinear|RGB|ρᵢ/);
 });
 it('keeps a tiny positive probability in the full-frame display scale rather than renormalizing a crop',()=>{
  browserMocks();const t=fixture({N:20}).snapshot(),v=resultView(t),c=canvas(),scratch=canvas(),before=t.cdf.slice();
  drawPresentation(c.canvas,scratch.canvas,t,'probability','luminance',{},v);expect(t.cdf).toEqual(before);expect(c.canvas.width).toBe(v.focus.width);
 });
});

it('enlarges a tiny selected view for visitors while leaving full-image size caps unchanged',()=>{
 const input={width:20,height:20,availableWidth:358,viewportHeight:844,desktop:false,stageTop:400};
 expect(stageLayout(input).width).toBe(20);const focused=stageLayout({...input,allowUpscale:true});expect(focused.width).toBeGreaterThan(200);expect(focused.width).toBe(focused.height);expect(focused.width).toBeLessThanOrEqual(356);
});
