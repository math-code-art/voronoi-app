import { inspectTrace } from './sampling-inspection.js';
import { placementEvidence } from './placement-evidence.js';
import { measurementPixels,chancePixels } from './display-raster.js';
import { resource,uniqueBufferBytes } from './resources.js';
import { diagnose } from './diagnostics.js';
import { abortError } from './latest-task.js';
export function tutorialProcessor({workerFactory=()=>new Worker(new URL('./tutorial-processing.worker.js',import.meta.url),{type:'module'})}={}){
 let worker=null,token=null,fieldsToken=null,current=null,key='',sequence=0,disposed=false,inspection=null;const jobs=new Map();
 function stop(error=abortError()){worker?.terminate();worker=null;token?.release();fieldsToken?.release();for(const j of jobs.values())j.reject(error);jobs.clear();}
 function start(){try{worker=workerFactory();token=resource('tutorial-worker');fieldsToken=resource('tutorial-worker-fields');worker.onmessage=({data})=>{const j=jobs.get(data.id);if(!j)return;jobs.delete(data.id);if(data.error){const e=Error(data.error.message);e.name=data.error.name;j.reject(e);}else{if(data.value?.fieldBytes)fieldsToken.update(data.value.fieldBytes);j.resolve(data.value);}};worker.onerror=event=>{event.preventDefault?.();diagnose('tutorial-worker-fallback');stop(Error('Worker unavailable'));};}catch{worker=null;}}
 function request(method,data){return new Promise((resolve,reject)=>{const id=++sequence;jobs.set(id,{resolve,reject});try{worker.postMessage({id,method,key,...data});}catch(error){jobs.delete(id);reject(error);}});}
 function fallback(){const analysis=inspectTrace(current);return {analysis,evidence:placementEvidence(current,analysis.sampling),fieldBytes:0};}
 return {
  inspect(trace){const next=`${trace.runId}:${trace.frameId}`;if(next===key&&inspection)return inspection;stop();key=next;current=trace;start();
   fieldsToken?.update(uniqueBufferBytes(trace));inspection=worker?request('inspect',{trace}).catch(error=>{if(disposed||current!==trace||error.name==='AbortError')throw error;return fallback();}):Promise.resolve().then(fallback);return inspection;
  },
  async raster(trace,step,feature,crop,width,height,signal){await this.inspect(trace);if(disposed||signal?.aborted||key!==`${trace.runId}:${trace.frameId}`)throw abortError();
   if(worker)return request('raster',{step,feature,crop,width,height});
   const a=await inspection,values=step==='features'?trace.features[feature]:step==='density'?trace.density:a.analysis.sampling.probabilities;
   return step==='features'?measurementPixels(values,trace.source,trace.final,crop,width,height):chancePixels(values,trace.source,trace.final,crop,width,height);
  },
  dispose(){disposed=true;stop();current=null;inspection=null;key='';},
 };
}
