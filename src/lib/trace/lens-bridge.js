import { uniqueBufferBytes } from './resources.js';
import { captureComputation } from './engine.js';
import { publishTrace, setLiveLens, flushCheckpoint, loadSavedTrace, getCurrentTrace } from './session.js';
import { diagnose, installRecoveryDiagnostics } from './diagnostics.js';
const adapters=new Map();let activeMode='adaptive',installed=false;
const isLens=()=>document.documentElement.dataset.vorolensPage==='lens';
const pixels=canvas=>({width:canvas.width,height:canvas.height,rgba:canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data});
export function activateLensMode(mode,initial=false){
  // A newly mounted Lens must first reopen its saved mode. The default tab is
  // markup, not a user request to discard an already-restored SAM checkpoint.
  if(initial){activeMode=getCurrentTrace()?.mode??mode;return;}
  const changed=activeMode!==mode;activeMode=mode;if(changed)resume();if(changed&&getCurrentTrace()?.mode!==mode)publishTrace(null);queueMicrotask(()=>captureActiveComputation());
}
export function retainedLensBufferBytes(){const current=getCurrentTrace();return uniqueBufferBytes({lens:[...adapters.values()].map(e=>e.buffers()),current})-uniqueBufferBytes(current);}
export function nativeLensSource(t){const e=adapters.get(t.mode);return e?.mosaic.trace.sourceId===t.source.id?e.nativeSource?.():null;}
export function restoreLensMode(mode){const tab=document.getElementById(mode==='sam'?'tab-sam':'tab-adaptive');if(tab?.getAttribute('aria-selected')!=='true')tab?.click();else activeMode=mode;}
export function registerLensTrace(mode,adapter){
  setLiveLens();let applied=null,workspace=null,cached=null,lastRevision=-1,timer=0;
  const original=document.createElement('canvas');
  const entry={...adapter,
    buffers:()=>({engine:adapter.mosaic.s,observation:adapter.mosaic.trace,cached,workspace}),
    capture(){
      if(!applied)return null;
      adapter.flush?.(); // A worker frame may be on screen; capture needs the synchronous render.
      if(!adapter.mosaic.trace.lastRender)return null;
      const revision=adapter.mosaic.trace.renderRevision;
      if(!cached||lastRevision!==revision){
        original.width=adapter.canvas.width;original.height=adapter.canvas.height;
        original.getContext('2d').drawImage(adapter.original(),0,0,original.width,original.height);
        const t=captureComputation(adapter.mosaic,{original:pixels(original),region:adapter.region?pixels(adapter.region()):null,final:pixels(adapter.canvas)},applied);
        if(!t)return null;
        original.width=original.height=0;cached={...t,workspace:structuredClone(workspace)};lastRevision=revision;
      }
      const requested=adapter.read(),waiting=adapter.pending?.()??'';
      const changed=adapter.mosaic.s.wb!==cached.parameters.brightnessWeight||adapter.mosaic.s.we!==cached.parameters.edgeWeight||requested.requestedCount!==cached.parameters.seedCount;
      return {...cached,animation:{...adapter.mosaic.trace.animation},status:waiting||(changed?'Requested settings are still being processed.':''),savedOnly:false};
    },
    refresh(){
      if(mode!==activeMode)return;clearTimeout(timer);
      timer=setTimeout(()=>{
        if(mode!==activeMode)return;
        // While visible Lens motion is running, retain the last valid checkpoint.
        if(isLens()&&adapter.mosaic.trace.animation.kind!=='idle')return;
        const t=entry.capture();if(t)publishTrace(t);
      },isLens()?350:100);
    },
  };
  adapters.set(mode,entry);if(!isLens())adapter.motion.suspend();
  return {frame(){applied=structuredClone(adapter.read());workspace=adapter.workspace?.()??null;entry.refresh();},pending(){entry.refresh();},restored(t){applied=structuredClone(adapter.read());workspace=t.workspace??null;cached=t;lastRevision=adapter.mosaic.trace.renderRevision;if(mode===activeMode)publishTrace({...t,savedOnly:false,recovered:true});}};
}
export function captureActiveComputation(){const result=adapters.get(activeMode)?.capture(),saved=getCurrentTrace();if(result)publishTrace(result);else if(saved&&saved.mode!==activeMode)publishTrace(null);return result??(saved?.mode===activeMode?saved:null);}
function suspend(){for(const e of adapters.values()){e.motion.suspend();e.suspend?.();}}
function resume(){if(adapters.size&&isLens())for(const [mode,e] of adapters){if(mode===activeMode){e.resume?.();e.motion.resume();}else {e.motion.suspend();e.suspend?.();}}}
export function installTraceNavigation(){
  if(installed)return;installed=true;installRecoveryDiagnostics();
  document.addEventListener('astro:before-preparation',event=>{
    if(!isLens()||!adapters.size)return;
    const loader=event.loader;
    event.loader=async()=>{
      suspend();captureActiveComputation();
      try{await Promise.all([loader(),flushCheckpoint()]);}catch(error){resume();throw error;}
    };
  });
  document.addEventListener('astro:before-swap',()=>{
    const old=document.getElementById('lens-workspace');if(old&&!old.children.length)old.removeAttribute('data-astro-transition-persist');
    if(isLens()){suspend();captureActiveComputation();}
  });
  document.addEventListener('astro:page-load',resume);
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden'){suspend();if(adapters.size)captureActiveComputation();void flushCheckpoint();}
    else{resume();if(!adapters.size)void loadSavedTrace();}
  });
  window.addEventListener('pagehide',()=>{if(adapters.size)captureActiveComputation();void flushCheckpoint();});
  window.addEventListener('pageshow',event=>{if(event.persisted){diagnose('bfcache-resume');resume();}});
}
