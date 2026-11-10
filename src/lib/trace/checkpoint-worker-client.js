import { createCheckpointStore } from './checkpoint-store.js';
import { resource } from './resources.js';
// One persistent storage worker; the existing atomic schema, checksum and database stay unchanged.
// A browser without module workers uses the same store on the main thread.
export function workerCheckpointStore({workerFactory=()=>new Worker(new URL('./checkpoint.worker.js',import.meta.url),{type:'module'})}={}){
 let worker=null,fallback=null,token=null,id=0,started=false;const jobs=new Map();
 function disable(error){worker?.terminate();worker=null;token?.release();for(const job of jobs.values())job.reject(error);jobs.clear();}
 function request(method,trace,prepare){
  if(!started){started=true;try{worker=workerFactory();token=resource('checkpoint-worker');worker.onmessage=({data})=>{const j=jobs.get(data.id);if(!j)return;jobs.delete(data.id);if(data.error){const error=Error(data.error.message);error.name=data.error.name;j.reject(error);}else j.resolve(data.value);};worker.onerror=event=>{event.preventDefault?.();disable(Error('Checkpoint worker unavailable'));};}catch{worker=null;}}
  if(!worker){fallback??=createCheckpointStore();return method==='save'?fallback.save(trace,prepare):fallback[method]();}
  return new Promise((resolve,reject)=>{const key=++id;jobs.set(key,{resolve,reject});try{worker.postMessage({id:key,method,trace});}catch(error){jobs.delete(key);reject(error);}}).catch(error=>{if(worker)throw error;return request(method,trace,prepare);});
 }
 return {load:()=>request('load'),save:(trace,prepare)=>request('save',trace,prepare),clear:()=>request('clear'),flush:()=>request('flush')};
}
