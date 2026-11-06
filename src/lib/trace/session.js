import { createCheckpointStore } from './checkpoint-store.js';
import { validateTrace, fingerprint, snapshotBytes, MAX_SNAPSHOT_BYTES } from './recovery-record.js';
import { diagnose, clearDiagnostics } from './diagnostics.js';
const sourceHashes=new Map();
async function sourceDigest(trace,blob){let job=sourceHashes.get(trace.source.id);if(!job){job=blob.arrayBuffer().then(buffer=>fingerprint(new Uint8Array(buffer)));sourceHashes.set(trace.source.id,job);if(sourceHashes.size>4)sourceHashes.delete(sourceHashes.keys().next().value);}return job;}
let current=null,live=false,unavailable=false,loading=null,epoch=0,lastQueued='',forgottenFrame='';
const listeners=new Set(),statusListeners=new Set(),store=createCheckpointStore();
let status={kind:'idle',message:'Checking saved local work…'};
const emitStatus=(kind,message)=>{status={kind,message};for(const fn of statusListeners)fn(status);};
export const getRecoveryStatus=()=>status;
export function subscribeRecovery(fn){statusListeners.add(fn);return()=>statusListeners.delete(fn);}
export const getCurrentTrace=()=>current;
export const hasLiveLens=()=>live;
export function setLiveLens(){live=true;}
export function subscribeTrace(listener){listeners.add(listener);return()=>listeners.delete(listener);}
function notify(){for(const fn of listeners)fn(current);}
async function prepare(trace){
  const result={...trace,savedOnly:false,status:'',interruptedRequest:trace.status||trace.interruptedRequest||''};
  const workspace=trace.workspace;
  if(workspace?.sourceURL&&!workspace.sourceBlob){
    try{const url=new URL(workspace.sourceURL,location.href);if(url.origin===location.origin){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3000);try{const r=await fetch(url,{signal:controller.signal});if(r.ok)result.workspace={...workspace,sourceBlob:await r.blob()};}finally{clearTimeout(timer);}}}catch{diagnose('source-blob-unavailable');}
  }
  if(snapshotBytes(result)>MAX_SNAPSHOT_BYTES)throw new Error('snapshot-too-large');
  if(result.workspace?.sourceBlob)result.workspace={...result.workspace,sourceDigest:await sourceDigest(trace,result.workspace.sourceBlob)};
  return result;
}
export function persistTrace(trace=current){
  if(!trace||trace.frameId===forgottenFrame||trace.frameId===lastQueued||!validateTrace(trace))return store.flush();
  lastQueued=trace.frameId;emitStatus('saving','Saving this result on this device…');
  return store.save(trace,prepare).then(wrote=>{if(wrote){if(current?.frameId===trace.frameId&&lastQueued===trace.frameId)emitStatus('saved','This result is saved locally on this device.');diagnose('checkpoint-saved',{runId:trace.runId,frameId:trace.frameId});}}).catch(error=>{
    if(lastQueued===trace.frameId){lastQueued='';emitStatus('unavailable','Local saving is unavailable or full. This result stays in this open page; keep it open to retain your work.');}diagnose('checkpoint-save-failed',{reason:error?.name??'storage-error'});
  });
}
export function publishTrace(trace){
  if(!trace){current=null;unavailable=true;++epoch;notify();return;}
  if(!validateTrace(trace)){diagnose('incomplete-frame-rejected');return;}
  current=trace;unavailable=false;++epoch;notify();void persistTrace(trace);
}
export function flushCheckpoint(){return persistTrace(current);}
export async function loadSavedTrace(){
  if(current)return current;if(live&&unavailable)return null;
  if(loading)return loading;
  const start=epoch;emitStatus('loading','Restoring saved local work…');diagnose('restore-start');
  loading=(async()=>{
    try{
      const trace=await store.load();
      if(epoch!==start||current)return current;
      if(trace){current={...trace,savedOnly:true,recovered:true,status:''};lastQueued=trace.frameId;notify();emitStatus('restored','Your saved image and settings are ready.');diagnose('restore-complete',{runId:trace.runId});}
      else emitStatus('empty','No compatible saved result is available yet. Create a result in Lens to begin.');
    }catch(error){emitStatus('error','Saved work could not be restored. It may be incompatible, damaged, or blocked by this browser. Clear the saved copy or return to Lens to create a new result.');diagnose('restore-failed',{reason:error.message??error.name});}
    return current;
  })().finally(()=>{loading=null;});return loading;
}
export async function clearSavedWork(){
  ++epoch;forgottenFrame=current?.frameId??'';lastQueued='';
  try{await store.clear();clearDiagnostics();try{sessionStorage.removeItem('vorolens-tutorial-view');localStorage.removeItem('vorolens-tutorial-view');}catch{}emitStatus('cleared','Saved local work was cleared. The current open result stays in memory until this page closes.');}
  catch(error){emitStatus('error','This browser prevented clearing local storage. Use the browser’s site-data controls to remove it.');diagnose('checkpoint-clear-failed',{reason:error.name});}
}
export function readTutorialView(runId){try{const raw=sessionStorage.getItem('vorolens-tutorial-view')||localStorage.getItem('vorolens-tutorial-view');const v=JSON.parse(raw);return v?.runId===runId?v:null;}catch{return null;}}
export function saveTutorialView(view){try{sessionStorage.setItem('vorolens-tutorial-view',JSON.stringify(view));}catch{try{localStorage.setItem('vorolens-tutorial-view',JSON.stringify(view));}catch{}}}
