async launcher=>{
 const browser=launcher.context().browser(),base='__BASE_URL__',report={checks:[],errors:[],isolation:'Every storage mutation targets a fresh nonpersistent test context.'};
 const ok=(v,m)=>{if(!v)throw Error(m);report.checks.push(m);};
 const checkpoint=page=>page.evaluate(async()=>{const db=await new Promise((res,rej)=>{const r=indexedDB.open('vorolens-workspace');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});try{return await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result?.checksum??null);});}finally{db.close();}});
 const current=page=>page.evaluate(()=>{const r=document.querySelector('#computation-tutorial'),c=document.querySelector('#trace-canvas');let h=2166136261;for(const b of c.getContext('2d').getImageData(0,0,c.width,c.height).data)h=Math.imul(h^b,16777619)>>>0;return [r.dataset.runId,r.dataset.frameId,h];});
 for(const mode of ['normal','clear-fails','blocked','quota']){
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>report.errors.push({mode,message:e.message,name:e.name,stack:e.stack}));
  try{
   if(mode==='blocked')await c.addInitScript(()=>{IDBFactory.prototype.open=function(){throw new DOMException('QA restricted storage','SecurityError');};});
   if(mode==='quota')await c.addInitScript(()=>{IDBObjectStore.prototype.put=function(){throw new DOMException('QA full storage','QuotaExceededError');};});
   await p.goto(base+'/');await p.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);await p.locator('#vdemo-resample').click();await p.getByRole('link',{name:'Tutorial',exact:true}).click();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
   await p.locator('button[data-step="final"]').click();
   const active=await current(p);
   if(mode==='blocked'||mode==='quota'){
    await p.waitForFunction(()=>!document.querySelector('#trace-local-warning').hidden);ok(await p.locator('#trace-result').isVisible(),mode+' keeps actual in-memory computation');
    ok(await p.locator('#trace-restoration-note').isHidden(),mode+' makes no false restoration claim');
    await p.locator('#saved-data-open').click();ok(await p.locator('#saved-data-status').isVisible(),mode+' footer explains unavailable storage');
    if(mode==='blocked'){p.once('dialog',d=>d.accept());await p.locator('#saved-data-clear').click();await p.waitForFunction(()=>document.querySelector('#saved-data-status').textContent.includes('prevented clearing'));ok((await current(p)).join()===active.join(),'blocked clear retains visible active result');}
    await p.reload();await p.waitForFunction(()=>!document.querySelector('#trace-empty').hidden&&/could not be restored|No compatible/.test(document.querySelector('#trace-empty').textContent));ok(await p.locator('#trace-result').isHidden(),mode+' refresh gives truthful empty state');continue;
   }
   const before=await checkpoint(p);ok(!!before,mode+' successful save before clearing');
   await p.evaluate(async()=>{localStorage.setItem('unrelated-reading-qa','retain');sessionStorage.setItem('unrelated-reading-qa','retain');const d=await new Promise(res=>{const r=indexedDB.open('unrelated-reading-qa',1);r.onupgradeneeded=()=>r.result.createObjectStore('sentinel');r.onsuccess=()=>res(r.result);});await new Promise(res=>{const tx=d.transaction('sentinel','readwrite');tx.objectStore('sentinel').put('retain','key');tx.oncomplete=res;});d.close();});
   await p.locator('#saved-data-open').click();ok(await p.locator('#saved-data-dialog').isVisible(),mode+' unobtrusive footer opens data dialog');
   const text=await p.locator('#saved-data-dialog').innerText();ok(text.includes('original files')&&text.includes('Future Lens changes')&&text.includes('in memory'),mode+' exact clear consequences explained');
   let confirmations=0;p.once('dialog',d=>{confirmations++;d.dismiss();});await p.locator('#saved-data-clear').click();ok(confirmations===1,mode+' confirmation required');ok(await checkpoint(p)===before,mode+' cancel leaves checkpoint untouched');ok((await current(p)).join()===active.join(),mode+' cancel leaves active result untouched');
   if(mode==='clear-fails')await p.evaluate(()=>{IDBObjectStore.prototype.clear=function(){throw new DOMException('QA clear restricted','SecurityError');};});
   p.once('dialog',d=>d.accept());await p.locator('#saved-data-clear').click();
   await p.waitForFunction(()=>/was cleared|prevented clearing/.test(document.querySelector('#saved-data-status').textContent));
   ok((await current(p)).join()===active.join(),mode+' confirm retains exact run/frame/displayed final bytes');
   const retained=await p.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('unrelated-reading-qa');r.onsuccess=()=>res(r.result);});const v=await new Promise(res=>{const r=db.transaction('sentinel').objectStore('sentinel').get('key');r.onsuccess=()=>res(r.result);});db.close();return [v,localStorage.getItem('unrelated-reading-qa'),sessionStorage.getItem('unrelated-reading-qa')];});ok(retained.every(x=>x==='retain'),mode+' unrelated database/local/session data retained');
   if(mode==='clear-fails'){ok(await checkpoint(p)===before,'failed clear does not claim success or remove snapshot');ok((await p.locator('#saved-data-status').textContent()).includes('prevented clearing'),'failed clear reports browser restriction');}
   else{
    ok(await checkpoint(p)===null,'confirmed clear removes intended checkpoint');
    await p.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));await p.screenshot({path:'output/playwright/tutorial-reading/clear-confirmed-390.png'});
    await p.locator('#saved-data-close').click();await p.locator('.return-link').click();await p.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);await p.getByRole('link',{name:'Tutorial',exact:true}).click();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);ok(await checkpoint(p)===null,'ordinary navigation does not resave forgotten active frame');
    await p.reload();await p.waitForFunction(()=>document.querySelector('#trace-empty')?.textContent.includes('No compatible saved result'));ok(await p.locator('#trace-result').isHidden(),'cleared result does not reappear after refresh');
   }
  }catch(error){throw Error(mode+': '+error.message+'; last check: '+report.checks.at(-1));}finally{await c.close();}
 }
 ok(!report.errors.length,'no uncaught browser errors, including restricted-storage paths');return report;
}
