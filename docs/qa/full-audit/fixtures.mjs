// Synthetic source pixels for deterministic engine audits, never visitor output.
import {createMosaic} from '../../../src/lib/voronoi/index.js';
import {captureComputation} from '../../../src/lib/trace/engine.js';
import {createMotion} from '../../../src/lib/motion.js';
import {PRESETS} from '../../../src/lib/presets.js';
export function fixture({mode='adaptive',style='mosaic',W=24,H=18,N=32,weights,selection='sam',motion='none',flat=false}={}){
 const preset=PRESETS.find(p=>p.id===style),m=createMosaic(),rgba=Uint8ClampedArray.from({length:W*H*4},(_,i)=>i%4===3?255:flat?0:(i*19+Math.floor(i/(W*4))*11)%256);
 m.setSource(rgba,W,H);if(mode==='sam')m.setMask(Uint8Array.from({length:W*H},(_,i)=>selection==='none'?0:+(i%W>=3&&i%W<W-3&&i/W>=2&&i/W<H-2)));m.setStyle(preset.style);m.setWeights(...(weights??[preset.params.wb,preset.params.we]));m.updateDensity();let state=78317;m.resample(N,()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296));m.partition();m.assign();
 const out={width:W*2,height:H*2,data:new Uint8ClampedArray(W*H*16)},render=()=>m.render(out);render();
 if(motion==='grow'){m.partition(Math.min(6,N));m.trace.animation={kind:'grow',progress:.1,paused:true};render();}
 if(motion==='lloyd'){
  const match=globalThis.matchMedia,cancel=globalThis.cancelAnimationFrame;globalThis.matchMedia=()=>({matches:true});globalThis.cancelAnimationFrame=()=>{};
  try{createMotion(m,render).relaxOnce();}finally{globalThis.matchMedia=match;globalThis.cancelAnimationFrame=cancel;}
 }
 const original={width:out.width,height:out.height,rgba:new Uint8ClampedArray(out.data.length)};for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++)original.rgba.set(rgba.subarray((Math.floor(y/2)*W+Math.floor(x/2))*4,(Math.floor(y/2)*W+Math.floor(x/2))*4+4),(y*out.width+x)*4);
 const final=original.rgba.slice();for(let p=0;p<out.width*out.height;p++)if(out.data[p*4+3])final.set(out.data.subarray(p*4,p*4+4),p*4);
 const t=captureComputation(m,{original,region:mode==='sam'?{width:out.width,height:out.height,rgba:out.data}:null,final:{width:out.width,height:out.height,rgba:final}},{mode,source:{name:'audit fixture',kind:'builtin',originalWidth:W,originalHeight:H},styleId:style,styleLabel:preset.label,selection:{kind:selection,prompts:selection==='none'?[]:[{x:W/2,y:H/2}],generation:1}});
 return {m,t,out,render};
}
export function paths(){const cases=[];for(const mode of ['adaptive','sam'])for(const style of PRESETS.map(p=>p.id))for(const motion of ['none','grow','lloyd'])cases.push({mode,style,motion});for(const weights of [[1,0],[0,1],[0,0]])cases.push({mode:'sam',style:'mosaic',weights});for(const selection of ['none','placeholder'])cases.push({mode:'sam',style:'lowpoly',selection});for(const [W,H]of [[12,36],[36,12],[24,24]])cases.push({mode:'adaptive',style:'tiles',W,H});return cases;}
