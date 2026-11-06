// Offline fixed-seed experiment against the real Lens engine. Never used by Tutorial.
import assert from 'node:assert/strict';
import { createMosaic } from '../../../src/lib/voronoi/index.js';
import { captureComputation } from '../../../src/lib/trace/engine.js';
import { samplingDiagnostics } from '../../../src/lib/trace/sampling-inspection.js';
const W=32,H=24,N=40000,rgba=new Uint8ClampedArray(W*H*4),m=createMosaic();
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=x<W/2?30:230;rgba.set([v,(y*19)%256,v,255],(y*W+x)*4);}
m.setSource(rgba,W,H);m.setWeights(.6,.4);m.updateDensity();let state=9127;
m.resample(N,()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296));m.partition();m.assign();
const out={width:W,height:H,data:new Uint8ClampedArray(W*H*4)};m.render(out);
const frame={width:W,height:H,rgba:out.data};
const trace=captureComputation(m,{original:frame,final:frame},{mode:'adaptive',source:{name:'fixed-seed diagnostic',originalWidth:W,originalHeight:H},styleId:'mosaic',styleLabel:'Mosaic'});
const d=samplingDiagnostics(trace),alpha=1e-6,bound=Math.sqrt(Math.log(2*16/alpha)/(2*N));
const maximumError=Math.max(...d.bins.map(b=>Math.abs(b.observed/N-b.mass))),uniformDiscrepancy=Math.max(...d.bins.map(b=>Math.abs(1/16-b.mass)));
assert(maximumError<bound);assert(uniformDiscrepancy>bound);
console.log(JSON.stringify({N,seed:9127,alpha,simultaneousBinFrequencyBound:bound,maximumError,uniformDiscrepancy,highProbability:d.highProbability,bins:d.bins,run:trace.runId,frame:trace.frameId},null,2));
