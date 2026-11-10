import { createCheckpointStore,indexedDBBackend } from '../lib/trace/checkpoint-store.js';
const store=createCheckpointStore(indexedDBBackend({database:'vorolens-feature-resolution',legacy:false}));
self.onmessage=async({data})=>{
  try {
    const value=data.method==='save'?await store.save(data.trace):await store[data.method]();
    self.postMessage({id:data.id,value});
  }catch(error){self.postMessage({id:data.id,error:error.message});}
};
