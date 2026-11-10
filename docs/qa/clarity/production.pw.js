async launcher=>{
 const base='__BASE__',browser=launcher.context().browser(),report={checks:[],views:[],errors:[]};const ok=(v,m)=>{if(!v)throw Error(m);report.checks.push(m);};
 for(const [width,height,dpr]of [[1440,900,1],[390,844,3]]){
  const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'}),p=await c.newPage();p.on('pageerror',e=>report.errors.push(e.message));await c.addInitScript(()=>sessionStorage.setItem('vorolens-portal','seen'));
  const frames=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  try{
   await p.goto(base+'/');await p.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);await p.locator('#vdemo-file').setInputFiles('public/samples/sam_sample2.jpg');await p.waitForFunction(()=>document.querySelector('#vdemo-filename')?.textContent==='sam_sample2.jpg');await p.locator('#vdemo-resample').evaluate(e=>e.click());
   await p.getByRole('link',{name:'Tutorial',exact:true}).click();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);await p.waitForFunction(()=>document.querySelector('#trace-canvas').dataset.displaySource==='original');
   ok(await p.evaluate(()=>!document.querySelector('#computation-tutorial').__voroLensDiagnostics),width+' no production diagnostic handle');
   const before=await p.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace');r.onsuccess=()=>res(r.result);});const v=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result);});db.close();return {checksum:v.checksum,frame:v.trace.frameId,source:v.trace.source.id};});
   await p.locator('#trace-math > summary').evaluate(e=>e.click());
   for(const theme of ['light','dark']){
    await p.evaluate(v=>window.__vorolensTheme.set(v),theme);await frames();
    for(const step of ['original','features','probability','sites','ownership','colors','final']){
     await p.locator(`button[data-step="${step}"]`).evaluate(e=>e.click());await frames();
     const view=await p.evaluate(()=>{const c=document.querySelector('#trace-canvas'),b=c.getBoundingClientRect(),n=document.querySelector('.step-navigation').getBoundingClientRect();return {width:c.width,height:c.height,css:b.width,meta:JSON.parse(c.dataset.displayAsset),overflow:document.documentElement.scrollWidth-innerWidth,nav:n.bottom<=innerHeight};});report.views.push({width,height,dpr,step,theme,...view});ok(view.overflow===0&&view.nav&&view.width<=view.css*2+1,width+' '+theme+' '+step+' fits and caps DPR at 2');ok(await p.locator('#trace-math').evaluate(e=>e.open),width+' '+step+' retains expanded preference');
    }
   }
   await p.locator('button[data-step="features"]').evaluate(e=>e.click());await p.locator('#trace-next').focus();await p.keyboard.press('Enter');await frames();ok(await p.locator('#computation-tutorial').getAttribute('data-step')==='probability',width+' keyboard navigation works');
   if(width<500){await p.locator('#trace-next').tap();await frames();ok(await p.locator('#computation-tutorial').getAttribute('data-step')==='sites',width+' mobile touch works');}
   await p.reload();await p.waitForFunction(id=>document.querySelector('#computation-tutorial')?.dataset.frameId===id,before.frame);await p.locator('button[data-step="original"]').evaluate(e=>e.click());await p.waitForFunction(()=>document.querySelector('#trace-canvas').dataset.displaySource==='original');
   const after=await p.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace');r.onsuccess=()=>res(r.result);});const v=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result);});db.close();return {checksum:v.checksum,frame:v.trace.frameId,source:v.trace.source.id};});ok(JSON.stringify(after)===JSON.stringify(before),width+' production refresh preserves exact checkpoint and reopens source');
   await p.locator('#trace-canvas').scrollIntoViewIfNeeded();await p.screenshot({path:`output/playwright/tutorial-clarity/production-${width}-dpr${dpr}.png`});
  }catch(error){report.failure=error.message;return report;}finally{await c.close();}
 }
 ok(!report.errors.length,'no uncaught production browser errors');return report;
}
