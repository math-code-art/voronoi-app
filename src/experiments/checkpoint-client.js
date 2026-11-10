// Loaded only by the opt-in dev document. Keep hashing/validation/IDB work off
// the UI thread as experimental snapshots grow; normal Lens uses its old store.
let singleton;
export function experimentalStore() {
  if(singleton)return singleton;
  const worker=new Worker(new URL('./checkpoint.worker.js',import.meta.url),{type:'module'}),jobs=new Map();let id=0;
  const request=(method,trace)=>new Promise((resolve,reject)=>{const key=++id;jobs.set(key,{resolve,reject});worker.postMessage({id:key,method,trace});});
  worker.onmessage=({data})=>{const job=jobs.get(data.id);if(!job)return;jobs.delete(data.id);data.error?job.reject(Error(data.error)):job.resolve(data.value);};
  worker.onerror=error=>{for(const job of jobs.values())job.reject(Error(error.message));jobs.clear();};
  window.addEventListener('pagehide',()=>worker.terminate(),{once:true});
  return singleton={load:()=>request('load'),save:trace=>request('save',trace),clear:()=>request('clear'),flush:()=>request('flush')};
}
