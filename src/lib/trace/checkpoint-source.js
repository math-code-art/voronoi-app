import { fingerprint,snapshotBytes,MAX_SNAPSHOT_BYTES } from './recovery-record.js';
import { diagnose } from './diagnostics.js';
const sourceHashes=new Map();
async function sourceDigest(trace,blob){let job=sourceHashes.get(trace.source.id);if(!job){job=blob.arrayBuffer().then(buffer=>fingerprint(new Uint8Array(buffer)));sourceHashes.set(trace.source.id,job);if(sourceHashes.size>4)sourceHashes.delete(sourceHashes.keys().next().value);}return job;}
export async function prepareCheckpoint(trace){
  const result={...trace,savedOnly:false,status:'',interruptedRequest:trace.status||trace.interruptedRequest||''};
  const workspace=trace.workspace;
  if(workspace?.sourceURL&&!workspace.sourceBlob){
    try{const url=new URL(workspace.sourceURL,location.href);if(url.origin===location.origin){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3000);try{const r=await fetch(url,{signal:controller.signal});if(r.ok)result.workspace={...workspace,sourceBlob:await r.blob()};}finally{clearTimeout(timer);}}}catch{diagnose('source-blob-unavailable');}
  }
  if(snapshotBytes(result)>MAX_SNAPSHOT_BYTES)throw new Error('snapshot-too-large');
  if(result.workspace?.sourceBlob)result.workspace={...result.workspace,sourceDigest:await sourceDigest(trace,result.workspace.sourceBlob)};
  return result;
}
