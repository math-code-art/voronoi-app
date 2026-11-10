import {it,expect,vi} from 'vitest';
import {latestTask} from './latest-task.js';
import {assetCache} from './display-raster.js';
import {resource,resourceSnapshot,uniqueBufferBytes} from './resources.js';
import {defaultAnalysisTarget,normalResolution,validNormalResolution} from './normal-resolution.js';
import {tutorialProcessor} from './tutorial-processing.js';
import {createMosaic} from '../voronoi/index.js';
import {captureComputation} from './engine.js';
import {validateTrace,makeRecord,validRecord,fingerprint} from './recovery-record.js';
import {restoreMosaic} from './restore-workspace.js';
import {mapBinaryMask} from './resolution-provenance.js';
const tick=()=>new Promise(r=>setTimeout(r,0));
it('deduplicates active/painted requests and runs only the newest queued view',async()=>{
 const jobs=[],apply=vi.fn(),discard=vi.fn(),generate=vi.fn((v,signal)=>new Promise(resolve=>jobs.push({v,signal,resolve}))),q=latestTask({generate,apply,discard});
 q.request('a','a');q.request('a','a');q.request('b','b');q.request('c','c');
 expect(generate).toHaveBeenCalledTimes(1);expect(q.stats()).toMatchObject({active:true,pending:true});expect(jobs[0].signal.aborted).toBe(true);
 jobs[0].resolve('old');await tick();expect(discard).toHaveBeenCalledWith('old');expect(jobs[1].v).toBe('c');
 jobs[1].resolve('new');await tick();q.request('c','c');expect(generate).toHaveBeenCalledTimes(2);expect(apply).toHaveBeenCalledOnce();expect(apply).toHaveBeenCalledWith('new','c');
 q.dispose();
});
it('survives a local render error, retries, and never applies after disposal',async()=>{
 let fail=true,finish;const error=vi.fn(),apply=vi.fn(),busy=vi.fn(),q=latestTask({generate:()=>fail?Promise.reject(Error('canvas')):new Promise(r=>finish=r),apply,onError:error,onBusy:busy});
 q.request('same',{});await tick();expect(error).toHaveBeenCalledOnce();expect(busy).toHaveBeenLastCalledWith(true);
 fail=false;q.request('same',{});q.dispose();finish('late');await tick();expect(apply).not.toHaveBeenCalled();expect(q.stats().pending).toBe(false);
});
it('evicts and releases cache assets on pressure, photo replacement and cleanup',()=>{
 const c=assetCache(8),a={bytes:4,release:vi.fn()},b={bytes:4,release:vi.fn()},d={bytes:4,release:vi.fn()};
 c.put('a',a);c.put('b',b);c.get('a');c.put('d',d);expect(b.release).toHaveBeenCalledOnce();
 c.deleteWhere(v=>v===a);expect(a.release).toHaveBeenCalledOnce();c.resize(2);expect(d.release).toHaveBeenCalledOnce();c.clear();expect(c.stats().bytes).toBe(0);
 const huge={bytes:20,release:vi.fn()};expect(c.put('huge',huge)).toBe(false);expect(c.stats().bytes).toBe(0);
});
it('counts shared typed buffers once and releases counters without retaining images',()=>{
 const before=resourceSnapshot().knownBytes,a=new Uint8Array(12),value={a,b:a.subarray(1)};value.self=value;
 expect(uniqueBufferBytes(value)).toBe(12);const t=resource('test',12);expect(resourceSnapshot().knownBytes).toBe(before+12);t.update(4);t.release();expect(resourceSnapshot().knownBytes).toBe(before);
});
it('selects explicit normal targets at computation time, capped by native detail',()=>{
 expect(defaultAnalysisTarget(true)).toBe(440);expect(defaultAnalysisTarget(false)).toBe(220);
 expect(normalResolution(1920,1280,440).grid).toEqual([440,293]);expect(normalResolution(1920,1280,220).grid).toEqual([220,147]);expect(normalResolution(31,2,440).grid).toEqual([31,2]);
 expect(()=>normalResolution(1000,1000,660)).toThrow();
});
function run(target=440){
 const m=createMosaic(),r=normalResolution(960,640,target),[w,h]=r.grid,rgba=new Uint8ClampedArray(w*h*4);for(let i=0;i<rgba.length;i++)rgba[i]=i%256;
 m.setSource(rgba,w,h);m.updateDensity();m.resample(40,()=>.47);m.partition();m.assign();const image={width:64,height:43,data:new Uint8ClampedArray(64*43*4)};m.render(image);
 const frame={width:64,height:43,rgba:image.data};return {m,t:captureComputation(m,{original:frame,final:frame},{mode:'adaptive',source:{name:'fixture',kind:'upload',originalWidth:960,originalHeight:640},styleId:'mosaic',styleLabel:'Mosaic',computationResolution:r})};
}
it('records actual normal 440 measurements, density/CDF, points and final in one restorable run',()=>{
 const {m,t}=run(),oldFingerprint=fingerprint(t);expect(validateTrace(t)).toBe(true);expect(t.source.width).toBe(440);expect(t.cdf).toEqual(m.s.cdf);expect(t.sampledSites).toEqual(m.trace.sampledSites);expect(t.analysis).toBeUndefined();
 expect(validRecord(makeRecord(t))).toBe(true);const restored=createMosaic();restoreMosaic(restored,t);expect(restored.s.W).toBe(440);expect(restored.s.seedX).toEqual(t.sites.x);expect(fingerprint(t)).toBe(oldFingerprint);
 t.computationResolution.grid=[220,147];expect(validNormalResolution(t)).toBe(false);
});
it('preserves older records without metadata and nearest-cell selection mapping without invented gradients',()=>{
 const {t}=run(220);delete t.computationResolution;expect(validateTrace(t)).toBe(true);const record=makeRecord(t),m=createMosaic();restoreMosaic(m,t);expect(m.s.W).toBe(220);expect(validRecord(record)).toBe(true);expect(record.trace.computationResolution).toBeUndefined();
 const mask=Uint8Array.of(0,1,1,0),mapped=mapBinaryMask(mask,2,2,4,4);expect([...mapped]).toEqual([0,0,1,1,0,0,1,1,1,1,0,0,1,1,0,0]);
});
it('terminates an obsolete inspector and rejects late run data without keeping old fields',async()=>{
 const workers=[];const processor=tutorialProcessor({workerFactory:()=>{const w={postMessage:vi.fn(),terminate:vi.fn()};workers.push(w);return w;}});
 const old=processor.inspect({runId:'old',frameId:'old:1'}).catch(e=>e.name);const current=processor.inspect({runId:'new',frameId:'new:2'});
 expect(workers[0].terminate).toHaveBeenCalledOnce();const message=workers[1].postMessage.mock.calls[0][0];workers[1].onmessage({data:{id:message.id,value:{analysis:{},evidence:{},fieldBytes:4}}});expect(await old).toBe('AbortError');expect((await current).fieldBytes).toBe(4);processor.dispose();expect(workers[1].terminate).toHaveBeenCalledOnce();
});
