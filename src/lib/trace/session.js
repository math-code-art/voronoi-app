import { workerCheckpointStore } from './checkpoint-worker-client.js';
import { prepareCheckpoint } from './checkpoint-source.js';
import { validateTrace } from './recovery-record.js';
import { diagnose, clearDiagnostics } from './diagnostics.js';
let current=null,live=false,unavailable=false,loading=null,epoch=0,lastQueued='',forgottenFrame='';
// The opt-in dev lab cannot overwrite the normal Lens checkpoint.
const experimentDocument=import.meta.env.DEV&&globalThis.document?.documentElement?.dataset.featureExperiment==='1';
let resolveExperimentStore;
const tutorialViewKey=experimentDocument?'vorolens-feature-resolution-view':'vorolens-tutorial-view';
const experimentStoreReady=experimentDocument?new Promise(resolve=>{resolveExperimentStore=resolve;}):null;
export function registerExperimentalCheckpointStore(value){
  if(!experimentDocument)throw Error('experiment-disabled');
  resolveExperimentStore(value);
}
const listeners=new Set(),statusListeners=new Set(),store=experimentDocument
  ?experimentalCheckpointProxy():workerCheckpointStore();
function experimentalCheckpointProxy(){
  let tail=Promise.resolve();
  const get=()=>experimentStoreReady;
  return {
    load:async()=> (await get()).load(),
    save(trace,prepare){const job=(async()=>{const ready=await prepare(trace);return (await get()).save(ready);})();tail=job.catch(()=>{});return job;},
    clear:async()=>{await tail;return (await get()).clear();},
    flush:async()=>{await tail;return (await get()).flush();},
  };
}
let status={kind:'idle',message:'Checking saved local work…'};
const emitStatus=(kind,message)=>{status={kind,message};for(const fn of statusListeners)fn(status);};
export const getRecoveryStatus=()=>status;
export function subscribeRecovery(fn){statusListeners.add(fn);return()=>statusListeners.delete(fn);}
export const getCurrentTrace=()=>current;
export const hasLiveLens=()=>live;
export function setLiveLens(){live=true;}
export function subscribeTrace(listener){listeners.add(listener);return()=>listeners.delete(listener);}
function notify(){for(const fn of listeners)fn(current);}

export function persistTrace(trace=current){
  if(!trace||!!trace.analysis!==!!experimentDocument||trace.frameId===forgottenFrame||trace.frameId===lastQueued||!validateTrace(trace))return store.flush();
  lastQueued=trace.frameId;emitStatus('saving','Saving this result on this device…');
  return store.save(trace,prepareCheckpoint).then(wrote=>{if(wrote){if(current?.frameId===trace.frameId&&lastQueued===trace.frameId)emitStatus('saved','This result is saved locally on this device.');diagnose('checkpoint-saved',{runId:trace.runId,frameId:trace.frameId});}}).catch(error=>{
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
      if(trace&&!!trace.analysis!==!!experimentDocument)throw Error('incompatible-analysis-namespace');
      if(epoch!==start||current)return current;
      if(trace){current={...trace,savedOnly:true,recovered:true,status:''};lastQueued=trace.frameId;notify();emitStatus('restored','Your saved image and settings are ready.');diagnose('restore-complete',{runId:trace.runId});}
      else emitStatus('empty','No compatible saved result is available yet. Create a result in Lens to begin.');
    }catch(error){emitStatus('error','Saved work could not be restored. It may be incompatible, damaged, or blocked by this browser. Clear the saved copy or return to Lens to create a new result.');diagnose('restore-failed',{reason:error.message??error.name});}
    return current;
  })().finally(()=>{loading=null;});return loading;
}
export async function clearSavedWork(){
  ++epoch;forgottenFrame=current?.frameId??'';lastQueued='';
  try{await store.clear();clearDiagnostics();try{sessionStorage.removeItem(tutorialViewKey);localStorage.removeItem(tutorialViewKey);}catch{}emitStatus('cleared','Saved local work was cleared. The current open result stays in memory until this page closes.');}
  catch(error){emitStatus('error','This browser prevented clearing local storage. Use the browser’s site-data controls to remove it.');diagnose('checkpoint-clear-failed',{reason:error.name});}
}
export function readTutorialView(runId){try{const raw=sessionStorage.getItem(tutorialViewKey)||localStorage.getItem(tutorialViewKey);const v=JSON.parse(raw);return v?.runId===runId?v:null;}catch{return null;}}
export function saveTutorialView(view){try{sessionStorage.setItem(tutorialViewKey,JSON.stringify(view));}catch{try{localStorage.setItem(tutorialViewKey,JSON.stringify(view));}catch{}}}
