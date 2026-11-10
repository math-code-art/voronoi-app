import { validAnalysisProvenance } from './resolution-provenance.js';
import { validNormalResolution } from './normal-resolution.js';
import { maskIdentity } from './engine.js';
export const CHECKPOINT_SCHEMA = 2;
export const MAX_SNAPSHOT_BYTES = 64 * 1024 * 1024;
const view = (a, n) => ArrayBuffer.isView(a) && !(a instanceof DataView) && a.length === n;
const finite = a => ArrayBuffer.isView(a) && a.every(Number.isFinite);
export function validateTrace(t) {
  try {
    if (!Number.isFinite(t?.capturedAt) || t?.version !== 1 || !['adaptive','sam'].includes(t.mode)) return false;
    if (![t.runId,t.frameId,t.realizationId,t.source?.id].every(v=>typeof v==='string'&&v.length>0) || (!t.frameId.startsWith(t.runId+':') || !Number.isSafeInteger(Number(t.frameId.slice(t.runId.length+1))))) return false;
    const {width:w,height:h}=t.source,{width:ow,height:oh}=t.final,p=t.parameters;
    if (![w,h,ow,oh].every(n=>Number.isInteger(n)&&n>0&&n<=4096)) return false;
    const n=w*h, pixels=ow*oh;
    if (!Number.isInteger(p.seedCount)||p.seedCount<1||p.seedCount>100000||!Number.isInteger(p.activeSeedCount)||p.activeSeedCount<1||p.activeSeedCount>p.seedCount) return false;
    if (![p.brightnessWeight,p.edgeWeight].every(Number.isFinite)) return false;
    if (!view(t.source.rgba,n*4)||!view(t.features.luminance,n)||!view(t.features.edges,n)||!view(t.density,n)||!view(t.cdf,n)) return false;
    if (![t.features.luminance,t.features.edges,t.density,t.cdf].every(finite)||t.density.some(v=>v<0)) return false;
    for(let i=0;i<n;i++)if(t.cdf[i]<0||t.cdf[i]>1.00001||(i&&t.cdf[i]<t.cdf[i-1]))return false;
    if (Math.abs(t.cdf[n-1]-1)>.00001) return false;
    if (![t.sites.x,t.sites.y,t.sampledSites?.x,t.sampledSites?.y].every(a=>view(a,p.seedCount)&&finite(a))) return false;
    if(t.geometry.width!==ow||t.geometry.height!==oh||!view(t.geometry.labels,pixels)||t.geometry.labels.some(v=>!Number.isInteger(v)||v< -1||v>=p.activeSeedCount))return false;
    if(!view(t.colors.source,p.activeSeedCount*3)||!view(t.colors.styled,p.activeSeedCount*3))return false;
    for(const frame of [t.original,t.final,...(t.mode==='sam'?[t.region]:[])])if(frame.width!==ow||frame.height!==oh||!view(frame.rgba,pixels*4))return false;
    if(t.geometry.triangles){if(!ArrayBuffer.isView(t.geometry.triangles)||t.geometry.triangles.length%3||!view(t.geometry.trianglePoints,p.activeSeedCount*2)||!finite(t.geometry.trianglePoints))return false;}
    if(t.mode==='sam'){
      if(!view(t.selection.mask,n)||t.selection.mask.some(v=>v!==0&&v!==1)||t.selection.id!==maskIdentity(t.selection.mask,t.source.id))return false;
      if(!['sam','placeholder','none'].includes(t.selection.kind)||!Array.isArray(t.selection.prompts))return false;
      if(t.workspace?.objectMasks&&(t.workspace.objectMasks.length!==t.selection.prompts.length||!t.workspace.objectMasks.every(a=>a===null||view(a,n))))return false;
    }
    return validAnalysisProvenance(t)&&validNormalResolution(t);
  } catch { return false; }
}
export function snapshotBytes(value) {
  if (ArrayBuffer.isView(value)) return value.byteLength;
  if (typeof Blob!=='undefined'&&value instanceof Blob) return value.size;
  if(value&&typeof value==='object')return Object.values(value).reduce((n,v)=>n+snapshotBytes(v),0);
  return 0;
}
// Detect accidental corruption/mixing. Atomic IDB records provide the transaction boundary;
// this checksum is not a security/tamper-proof signature and needs no secure-context API.
export function fingerprint(value) {
  let hash=2166136261;
  const byte=n=>{hash=Math.imul(hash^n,16777619)>>>0;};
  const string=s=>{for(let i=0;i<s.length;i++){byte(s.charCodeAt(i)&255);byte(s.charCodeAt(i)>>>8);}};
  function visit(v){
    if(ArrayBuffer.isView(v)){string(v.constructor.name);for(const b of new Uint8Array(v.buffer,v.byteOffset,v.byteLength))byte(b);}
    else if(typeof Blob!=='undefined'&&v instanceof Blob){string(`blob:${v.size}:${v.type}`);}
    else if(v&&typeof v==='object'){for(const k of Object.keys(v).sort()){string(k);visit(v[k]);}}
    else string(`${typeof v}:${String(v)}`);
  }
  visit(value);return hash.toString(16);
}
const identity=t=>({sourceId:t.source.id,runId:t.runId,frameId:t.frameId,realizationId:t.realizationId,mode:t.mode,maskId:t.selection?.id??null});
export function makeRecord(trace) {
  if(!validateTrace(trace))throw new Error('invalid-trace');
  if(snapshotBytes(trace)>MAX_SNAPSHOT_BYTES)throw new Error('snapshot-too-large');
  return {id:'current',schema:CHECKPOINT_SCHEMA,updatedAt:Date.now(),identity:identity(trace),checksum:fingerprint(trace),trace};
}
export function validRecord(record) {
  return record?.id==='current'&&record.schema===CHECKPOINT_SCHEMA&&snapshotBytes(record.trace)<=MAX_SNAPSHOT_BYTES&&validateTrace(record.trace)&&JSON.stringify(record.identity)===JSON.stringify(identity(record.trace))&&record.checksum===fingerprint(record.trace);
}
