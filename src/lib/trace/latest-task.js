export function abortError(){return new DOMException('Obsolete visualization task','AbortError');}
// One active request plus one latest queued request. Stale results cannot paint.
export function latestTask({generate,apply,onError=()=>{},onBusy=()=>{},discard=()=>{}}){
 let active=null,pending=null,serial=0,disposed=false,lastKey=null;
 async function pump(){if(active||!pending||disposed)return;const job=pending;pending=null;active=job;let failed=false;
  try{const value=await generate(job.value,job.controller.signal);if(!disposed&&!job.controller.signal.aborted&&job.id===serial){apply(value,job.value);lastKey=job.key;}else discard(value);}
  catch(error){if(!disposed&&!job.controller.signal.aborted&&job.id===serial&&error.name!=='AbortError'){lastKey=null;failed=true;onError(error,job.value);}}
  finally{if(active===job)active=null;if(pending)void pump();else if(!disposed&&!failed)onBusy(false);}
 }
 return {request(key,value){if(disposed)return;if((active?.key===key&&!active.controller.signal.aborted)||pending?.key===key||(!active&&lastKey===key))return;serial++;active?.controller.abort();pending?.controller.abort();pending={id:serial,key,value,controller:new AbortController()};onBusy(true);void pump();},invalidate(){serial++;active?.controller.abort();pending?.controller.abort();pending=null;lastKey=null;},dispose(){disposed=true;serial++;active?.controller.abort();pending?.controller.abort();pending=null;},stats:()=>({active:!!active,pending:!!pending,serial})};
}
