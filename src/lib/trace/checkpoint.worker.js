import { createCheckpointStore } from './checkpoint-store.js';
import { prepareCheckpoint } from './checkpoint-source.js';
const store=createCheckpointStore();
self.onmessage=async({data})=>{
 try{const value=data.method==='save'?await store.save(data.trace,prepareCheckpoint):await store[data.method]();self.postMessage({id:data.id,value});}
 catch(error){self.postMessage({id:data.id,error:{name:error.name,message:error.message}});}
};
