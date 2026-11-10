import { makeRecord, validRecord, validateTrace, fingerprint } from './recovery-record.js';
export function indexedDBBackend({ database = 'vorolens-workspace', legacy = true } = {}) {
  let opening;
  function db(){
    if(opening)return opening;
    opening=new Promise((resolve,reject)=>{
      // Opening an existing higher database version must not request a downgrade.
      // Record compatibility is checked separately by validRecord/validateTrace.
      let done=false;const request=indexedDB.open(database);
      const timer=setTimeout(()=>{done=true;opening=null;reject(new Error('storage-timeout'));},3000);
      request.onupgradeneeded=()=>request.result.createObjectStore('checkpoints',{keyPath:'id'});
      request.onsuccess=()=>{clearTimeout(timer);if(done){request.result.close();return;}done=true;const value=request.result;value.onversionchange=()=>{value.close();opening=null;};resolve(value);};
      const failed=error=>{clearTimeout(timer);done=true;opening=null;reject(error);};
      request.onerror=()=>failed(request.error);request.onblocked=()=>failed(new Error('storage-blocked'));
    });return opening;
  }
  async function legacyDB(){return new Promise((resolve,reject)=>{let done=false;const r=indexedDB.open('vorolens-trace'),timer=setTimeout(()=>{done=true;reject(new Error('legacy-storage-timeout'));},3000);r.onsuccess=()=>{clearTimeout(timer);if(done){r.result.close();return;}done=true;resolve(r.result);};const failed=error=>{clearTimeout(timer);done=true;reject(error);};r.onerror=()=>failed(r.error);r.onblocked=()=>failed(new Error('legacy-storage-blocked'));});}
  return {
    async read(){const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});},
    async legacy(){if(!legacy)return null;const d=await legacyDB();try{if(!d.objectStoreNames.contains('latest'))return null;return await new Promise((resolve,reject)=>{const r=d.transaction('latest').objectStore('latest').getAll();r.onsuccess=()=>resolve(r.result.sort((a,b)=>b.updatedAt-a.updatedAt).find(v=>validateTrace(v.trace))?.trace??null);r.onerror=()=>reject(r.error);});}finally{d.close();}},
    async commit(record){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('checkpoints','readwrite'),s=tx.objectStore('checkpoints'),r=s.get('current');let wrote=false;r.onsuccess=()=>{if(!validRecord(r.result)||r.result.trace.capturedAt<=record.trace.capturedAt){try{s.put(record);wrote=true;}catch(error){tx.abort();reject(error);}}};tx.oncomplete=()=>resolve(wrote);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??new Error('storage-aborted'));});},
    async clear(){const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('checkpoints','readwrite');tx.objectStore('checkpoints').clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});if(!legacy)return;const old=await legacyDB();try{if(old.objectStoreNames.contains('latest'))await new Promise((resolve,reject)=>{const tx=old.transaction('latest','readwrite');tx.objectStore('latest').clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}finally{old.close();}},
  };
}
export function createCheckpointStore(backend=indexedDBBackend()) {
  let sequence=0,tail=Promise.resolve();
  return {
    async load(){const r=await backend.read();if(!r){const old=await backend.legacy?.();if(old&&validateTrace(old)){try{await backend.commit(makeRecord(old));}catch{}return old;}return null;}if(!validRecord(r))throw new Error(r.schema!==2?'incompatible-checkpoint':'corrupt-checkpoint');if(r.trace.workspace?.sourceBlob&&r.trace.workspace.sourceDigest&&fingerprint(new Uint8Array(await r.trace.workspace.sourceBlob.arrayBuffer()))!==r.trace.workspace.sourceDigest)throw new Error('corrupt-source-blob');return r.trace;},
    save(trace,prepare=async t=>t){const ticket=++sequence;const work=(async()=>{const ready=await prepare(trace);if(ticket!==sequence)return false;const record=makeRecord(ready);if(ticket!==sequence)return false;return backend.commit(record);})();tail=work.catch(()=>{});return work;},
    async clear(){++sequence;await tail;await backend.clear();},
    async flush(){await tail;},
  };
}
