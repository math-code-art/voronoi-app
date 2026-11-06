async(page)=>{
 const base=new URL(page.url()).origin;
 const checks=[],assert=(ok,m)=>{if(!ok)throw new Error(m);checks.push(m);};
 const browser=page.context().browser();
 for(const failure of ['blocked','quota','corrupt','version','pending','clear']){
  const c=await browser.newContext(),p=await c.newPage();
  try{
   if(failure==='blocked')await c.addInitScript(()=>{IDBFactory.prototype.open=function(){throw new DOMException('Blocked by test','SecurityError');};});
   if(failure==='quota')await c.addInitScript(()=>{IDBObjectStore.prototype.put=function(){throw new DOMException('Full by test','QuotaExceededError');};});
   await p.goto(base+'/');await p.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);
   await p.locator('#vdemo-file').setInputFiles('public/samples/sam_sample2.jpg');await p.waitForFunction(()=>document.querySelector('#vdemo-filename')?.textContent==='sam_sample2.jpg');await p.locator('#vdemo-resample').click();
   await p.getByRole('link',{name:'Tutorial',exact:true}).click();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
   const savedRun=await p.locator('#computation-tutorial').getAttribute('data-run-id');
   if(['blocked','quota'].includes(failure)){
    await p.waitForFunction(()=>!document.querySelector('#trace-local-warning')?.hidden);
    assert(await p.locator('#trace-result').isVisible(),`G ${failure}: actual in-memory result remains usable`);
    await p.reload();await p.waitForFunction(()=>!document.querySelector('#trace-empty')?.hidden&&/could not be restored|No compatible saved result/.test(document.querySelector('#trace-empty').textContent));
    assert(await p.locator('#trace-result').isHidden(),`G ${failure}: reload explains unavailable storage without a false result`);
   }else if(['corrupt','version'].includes(failure)){
    await p.evaluate(async(kind)=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});await new Promise(res=>{const tx=db.transaction('checkpoints','readwrite'),s=tx.objectStore('checkpoints'),r=s.get('current');r.onsuccess=()=>{const v=r.result;if(kind==='version')v.schema=999;else v.trace.final.rgba[0]^=255;s.put(v);};tx.oncomplete=res;});db.close();},failure);
    await p.reload();await p.waitForFunction(()=>!document.querySelector('#trace-empty')?.hidden&&document.querySelector('#trace-empty').textContent.includes('could not be restored'));
    assert(await p.locator('#trace-result').isHidden(),`G ${failure}: incompatible or damaged frame is rejected`);
    await p.locator('.local-recovery summary').click();await p.locator('#trace-clear-saved').click();await p.waitForFunction(()=>document.querySelector('#trace-save-status')?.textContent.includes('was cleared'));
    await p.reload();await p.waitForFunction(()=>document.querySelector('#trace-empty')?.textContent.includes('No compatible saved result'));
    assert(await p.locator('#trace-result').isHidden(),`G ${failure}: clear removes bad copy and recovers to truthful empty state`);
   }else if(failure==='pending'){
    await p.locator('.return-link').click();await p.waitForSelector('#vdemo-file');
    await p.evaluate(()=>{const descriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{...descriptor,set(value){if(value.startsWith('blob:'))setTimeout(()=>descriptor.set.call(this,value),10000);else descriptor.set.call(this,value);}});});
    await p.locator('#vdemo-file').setInputFiles('public/samples/sam_sample1.jpg');await p.waitForTimeout(100);
    await p.reload();await p.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);
    assert(await p.locator('#vdemo-filename').textContent()==='sam_sample2.jpg','H refresh during new-image decode restores previous completed source');
    await p.getByRole('link',{name:'Tutorial',exact:true}).click();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
    assert(await p.locator('#computation-tutorial').getAttribute('data-run-id')===savedRun,'H refresh during pending request preserves last valid run');
   }else{
    await p.locator('.local-recovery summary').click();await p.locator('#trace-clear-saved').click();await p.waitForFunction(()=>document.querySelector('#trace-save-status')?.textContent.includes('was cleared'));
    assert(await p.locator('#computation-tutorial').getAttribute('data-run-id')===savedRun,'clear saved copy retains current open result');
    await p.reload();await p.waitForFunction(()=>document.querySelector('#trace-empty')?.textContent.includes('No compatible saved result'));
    assert(await p.locator('#trace-result').isHidden(),'clear cancels writes and prevents forgotten result returning on reload');
   }
  }catch(error){throw new Error(failure+': '+error.message);}finally{await c.close();}
 }
 return {checks};
}
