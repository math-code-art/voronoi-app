import { describe,it,expect,vi } from 'vitest';
import { createMosaic } from '../voronoi/index.js';
import { captureComputation } from './engine.js';
import { presetById } from '../presets.js';
import { makeRecord,validRecord,validateTrace,fingerprint,MAX_SNAPSHOT_BYTES } from './recovery-record.js';
import { createCheckpointStore } from './checkpoint-store.js';
import { restoreMosaic, restoreSourceImage } from './restore-workspace.js';
function fixture(masked=false){
 const m=createMosaic(),W=12,H=10,rgba=Uint8ClampedArray.from({length:W*H*4},(_,i)=>i%4===3?255:(i*17)%256);
 m.setSource(rgba,W,H);if(masked)m.setMask(Uint8Array.from({length:W*H},(_,i)=>+(i%W>3&&i%W<9)));m.updateDensity();let n=9;m.resample(12,()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296));m.partition();m.assign();
 const output={width:W,height:H,data:new Uint8ClampedArray(W*H*4)};m.render(output);
 const background={width:W,height:H,rgba:rgba.slice()},final=rgba.slice();for(let p=0;p<W*H;p++)if(output.data[p*4+3])final.set(output.data.subarray(p*4,p*4+4),p*4);
 const t=captureComputation(m,{original:background,region:masked?{width:W,height:H,rgba:output.data}:null,final:{width:W,height:H,rgba:final}},{mode:masked?'sam':'adaptive',source:{name:'recovery.png',originalWidth:W,originalHeight:H},styleId:'mosaic',styleLabel:'Mosaic',selection:{kind:'sam',generation:8,prompts:[{x:6,y:5}],multiple:false,resolvedObjects:1}});
 if(masked)t.workspace={version:1,objectMasks:[t.selection.mask.slice()],useSam:true};return {m,t};
}
function memoryBackend(initial=null){let value=initial;return {read:async()=>value,legacy:async()=>null,commit:vi.fn(async r=>{if(!value||value.trace.capturedAt<=r.trace.capturedAt){value=structuredClone(r);return true;}return false;}),clear:async()=>{value=null;},peek:()=>value};}
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve};};
describe('atomic device-local result checkpoints',()=>{
 it.each([false,true])('restores the exact actual image, parameters, geometry, sites and final pixels (SAM=%s)',async masked=>{
  const {t}=fixture(masked),backend=memoryBackend(),store=createCheckpointStore(backend);await store.save(t);const restored=await store.load();expect(restored).toEqual(t);expect(restored).not.toBe(t);expect(validRecord(backend.peek())).toBe(true);
 });
 it('needs no sessionStorage key or crypto.randomUUID on HTTP LAN',async()=>{
  const {t}=fixture(),store=createCheckpointStore(memoryBackend());await store.save(t);expect((await store.load()).runId).toBe(t.runId);
 });
 it('an older asynchronous image preparation cannot overwrite a newer successful result',async()=>{
  const a=fixture().t,b=fixture().t;b.capturedAt=a.capturedAt+1;const backend=memoryBackend(),store=createCheckpointStore(backend),delay=deferred();
  const old=store.save(a,async t=>{await delay.promise;return t;});await store.save(b);delay.resolve();expect(await old).toBe(false);expect((await store.load()).runId).toBe(b.runId);
 });
 it('does not replace a good snapshot with an incomplete or invalid frame',async()=>{
  const t=fixture().t,backend=memoryBackend(),store=createCheckpointStore(backend);await store.save(t);await expect(store.save({...t,final:null})).rejects.toThrow('invalid-trace');expect((await store.load()).frameId).toBe(t.frameId);
 });
 it('failed/quota-rejected writes preserve the last valid transaction',async()=>{
  const old=fixture().t,next=fixture().t,backend=memoryBackend(makeRecord(old));backend.commit.mockRejectedValueOnce(new DOMException('full','QuotaExceededError'));
  const store=createCheckpointStore(backend);await expect(store.save(next)).rejects.toThrow('full');expect((await store.load()).runId).toBe(old.runId);
 });
 it.each(['density','sites','mask','final','identity','schema'])('rejects a corrupt or incompatible %s record',async field=>{
  const record=makeRecord(fixture(true).t);
  if(field==='density')record.trace.density[0]+=.2;
  if(field==='sites')record.trace.sites.x[0]+=.5;
  if(field==='mask')record.trace.selection.mask[0]^=1;
  if(field==='final')record.trace.final.rgba[0]^=1;
  if(field==='identity')record.identity.runId='wrong-run';
  if(field==='schema')record.schema=999;
  await expect(createCheckpointStore(memoryBackend(record)).load()).rejects.toThrow();
 });
 it('checks full source Blob contents when a digest is present',async()=>{
  const t=fixture().t,blob=new Blob(['original'],{type:'image/png'});t.workspace={sourceBlob:blob,sourceDigest:fingerprint(new Uint8Array(await blob.arrayBuffer()))};
  const record=makeRecord(t);record.trace.workspace.sourceBlob=new Blob(['tampered'],{type:'image/png'});
  expect(validRecord(record)).toBe(true);await expect(createCheckpointStore(memoryBackend(record)).load()).rejects.toThrow('corrupt-source-blob');
 });
 it('keeps a large source usable in memory while refusing an oversized durable snapshot',()=>{
  const t=fixture().t,blob=new Blob(['small']);Object.defineProperty(blob,'size',{value:MAX_SNAPSHOT_BYTES+1});t.workspace={sourceBlob:blob};
  expect(validateTrace(t)).toBe(true);expect(()=>makeRecord(t)).toThrow('snapshot-too-large');
 });
 it('reports unsupported/private storage rather than manufacturing a result',async()=>{
  const store=createCheckpointStore({read:async()=>{throw new DOMException('blocked','SecurityError');}});await expect(store.load()).rejects.toThrow('blocked');
 });
 it('clear cancels an in-flight stale save and removes stored work',async()=>{
  const t=fixture().t,backend=memoryBackend(makeRecord(t)),store=createCheckpointStore(backend),delay=deferred();const writing=store.save(t,async t=>{await delay.promise;return t;});const clearing=store.clear();delay.resolve();await clearing;expect(await writing).toBe(false);expect(await store.load()).toBeNull();
 });
 it('migrates only a structurally compatible legacy trace',async()=>{
  const t=fixture().t,b=memoryBackend();b.legacy=async()=>t;expect(await createCheckpointStore(b).load()).toBe(t);const bad=memoryBackend();bad.legacy=async()=>({...t,cdf:null});expect(await createCheckpointStore(bad).load()).toBeNull();
 });
 it('rejects mismatched saved individual masks and applied selection',()=>{
  const t=fixture(true).t;t.workspace.objectMasks.push(null);expect(validateTrace(t)).toBe(false);
 });
});
describe('rehydrating Lens without another computation',()=>{
 it.each([false,true])('retains the actual engine arrays/output and run identity (SAM=%s)',masked=>{
  const {t}=fixture(masked),restored=createMosaic(),random=vi.spyOn(Math,'random');const sample=vi.spyOn(restored,'resample'),features=vi.spyOn(restored,'setSource');restoreMosaic(restored,t);
  expect(sample).not.toHaveBeenCalled();expect(features).not.toHaveBeenCalled();expect(random).not.toHaveBeenCalled();random.mockRestore();
  expect(restored.trace.runId).toBe(t.runId);expect(restored.s.seedX).toEqual(t.sites.x);expect(restored.s.dens).toEqual(t.density);expect(restored.s.mask).toEqual(t.selection?.mask??null);
  const out={width:t.final.width,height:t.final.height,data:new Uint8ClampedArray(t.final.rgba.length)};restored.render(out);
  const expected=masked?t.region.rgba:t.final.rgba;expect(out.data).toEqual(expected);
 });
 it('relaxes a Honeycomb saved before density weighting evenly, as it did then',()=>{
  const {t}=fixture(),{relax,...old}=presetById('honeycomb').style;expect(relax).toBe('even');
  t.style={id:'honeycomb',label:'Honeycomb',effective:old};const restored=createMosaic();restoreMosaic(restored,t);
  expect(restored.s.style).toEqual({...old,relax:'even'});restored.assign();expect(restored.s.acc.weighting).toBe('even');expect([...restored.s.acc.mass]).toEqual([...restored.s.acc.cnt]);
  expect(t.style.effective).not.toHaveProperty('relax');
 });
 it('relaxes any other restored style by its saved density',()=>{
  const {t}=fixture(),restored=createMosaic();restoreMosaic(restored,t);restored.assign();expect(restored.s.style).toBeNull();expect(restored.s.acc.weighting).toBe('density');
 });
});

it('uses the recorded source background when a browser cannot decode the original Blob and revokes both temporary URLs',async()=>{
 const {t}=fixture(true);t.workspace.sourceBlob=new Blob(['unreadable original'],{type:'image/unknown'});
 let decoded=0,painted;
 const revoke=vi.spyOn(URL,'revokeObjectURL');
 vi.stubGlobal('Image',class{decode(){return ++decoded===1?Promise.reject(new Error('unsupported image')):Promise.resolve();}});
 vi.stubGlobal('ImageData',class{constructor(rgba,width,height){Object.assign(this,{data:rgba,width,height});}});
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({putImageData:value=>{painted=value;}}),toBlob:callback=>callback(new Blob(['recorded background'],{type:'image/png'}))})});
 try{const source=await restoreSourceImage(t);expect(source.fullSource).toBe(false);expect(source.blob.type).toBe('image/png');expect(painted.data).toEqual(t.original.rgba);expect([painted.width,painted.height]).toEqual([t.original.width,t.original.height]);expect(revoke).toHaveBeenCalledTimes(2);}
 finally{revoke.mockRestore();vi.unstubAllGlobals();}
});
