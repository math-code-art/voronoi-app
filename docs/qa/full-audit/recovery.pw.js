async(launcherPage)=>{const reports={}; const browser=launcherPage.context().browser(),base='http://localhost:4339';
{const context=await browser.newContext(),isolatedPage=await context.newPage();try{await isolatedPage.goto(base+'/');reports['browser']=await (async (page) => {
  const base=new URL(page.url()).origin;await page.goto(base+'/');await page.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);await page.locator('#tab-adaptive').click();
  const report={base,checks:[]};
  const assert=(ok,label)=>{if(!ok)throw new Error(label);report.checks.push(label);};
  const record=()=>page.evaluate(async()=>{const db=await new Promise((res,rej)=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});try{return await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>{const t=r.result?.trace;if(!t)return res(null);const hash=a=>{let h=2166136261;for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^b,16777619)>>>0;return h.toString(16);};res({schema:r.result.schema,checksum:r.result.checksum,run:t.runId,frame:t.frameId,source:t.source.id,name:t.source.name,mode:t.mode,wb:t.parameters.brightnessWeight,blob:t.workspace?.sourceBlob?.size??0,mask:t.selection?.id,hashes:[t.source.rgba,t.density,t.sites.x,t.sites.y,t.geometry.labels,t.final.rgba,...(t.selection?[t.selection.mask]:[])].map(hash)});};});}finally{db.close();}});
  const poll=async(predicate)=>{for(let i=0;i<100;i++){const r=await record();if(predicate(r))return r;await page.waitForTimeout(100);}throw new Error('checkpoint polling timed out');};
  await page.locator('#vdemo-file').setInputFiles('public/samples/sam_sample2.jpg');
  await page.waitForFunction(()=>document.querySelector('#vdemo-filename')?.textContent==='sam_sample2.jpg');
  await page.locator('#vdemo-resample').click();
  const first=await poll(r=>r?.name==='sam_sample2.jpg');
  assert(first.blob>0,'source Blob persisted proactively before Tutorial');
  await page.getByRole('link',{name:'Tutorial',exact:true}).click();
  await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
  assert(await page.locator('#computation-tutorial').getAttribute('data-run-id')===first.run,'A Lens to Tutorial preserves run');
  await page.locator('.return-link').click();
  await page.waitForSelector('#vdemo-file');
  await page.getByRole('link',{name:'Tutorial',exact:true}).click();
  await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
  assert(await page.locator('#computation-tutorial').getAttribute('data-run-id')===first.run,'A Tutorial to Lens to Tutorial preserves run');
  await page.locator('[data-step="features"]').click();
  await page.locator('[data-feature="edges"]').click();
  await page.reload();
  await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
  const after=await record();
  assert(JSON.stringify(after)===JSON.stringify(first),'B refresh preserves identity, source, density, sites, labels and final hashes');
  assert(await page.locator('#computation-tutorial').getAttribute('data-step')==='features','B same-run step restored');
  assert(await page.locator('[data-feature="edges"]').getAttribute('aria-pressed')==='true','B inspection preference restored');
  const background=await page.context().newPage();await background.goto('about:blank');await background.bringToFront();await page.waitForTimeout(250);await page.bringToFront();await background.close();
  assert(await page.locator('#computation-tutorial').getAttribute('data-run-id')===first.run,'C background and foreground retains run');
  await page.goBack();await page.waitForSelector('#vdemo-file');await page.goForward();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
  assert(await page.locator('#computation-tutorial').getAttribute('data-run-id')===first.run,'history back and forward retains run');
  await page.locator('.return-link').click();await page.waitForSelector('#vdemo-file');
  assert(await page.locator('#vdemo-filename').textContent()==='sam_sample2.jpg','Lens restored uploaded source name');
  assert(await page.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();const c=document.querySelector('#vdemo-mos'),rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return c.width===t.final.width&&rgba.every((v,i)=>v===t.final.rgba[i]);}),'Lens rehydrated exact saved final pixels without resampling');
  await page.evaluate(()=>{const el=document.querySelector('#vdemo-wb');el.value='0.75';el.dispatchEvent(new Event('input',{bubbles:true}));});
  const newer=await poll(r=>r?.wb===.75&&r.frame!==first.frame);
  await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
  assert(await page.locator('#computation-tutorial').getAttribute('data-frame-id')===newer.frame,'D latest successful parameter frame shown');
  report.first=first;report.latest=newer;
  return report;
}
)(isolatedPage);}finally{await context.close();}}
{const context=await browser.newContext(),isolatedPage=await context.newPage();try{await isolatedPage.goto(base+'/');reports['mobile']=await (async(page)=>{
 const base=new URL(page.url()).origin;
 const context=await page.context().browser().newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const p=await context.newPage();const checks=[];const assert=(ok,m)=>{if(!ok)throw new Error(m);checks.push(m);};
 try{
 await p.goto(base+'/');await p.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);
 await p.locator('#vdemo-resample').tap();await p.getByRole('link',{name:'Tutorial',exact:true}).tap();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 await p.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));
 const run=await p.locator('#computation-tutorial').getAttribute('data-run-id'),time=await p.evaluate(()=>performance.timeOrigin);
 const tap=async(selector)=>{const b=await p.locator(selector).boundingBox();await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);};
 await tap('#trace-next');await tap('#trace-next');
 assert(await p.locator('#computation-tutorial').getAttribute('data-step')==='probability','F two quick Next taps advance exactly two steps');
 await tap('#trace-previous');await tap('#trace-previous');
 assert(await p.locator('#computation-tutorial').getAttribute('data-step')==='original','F two quick Previous taps return exactly two steps');
 for(let i=0;i<4;i++){await tap('#trace-next');await tap('#trace-previous');}
 assert(await p.evaluate(()=>visualViewport.scale)===1,'F touch interaction did not change viewport scale');
 assert(await p.evaluate(()=>performance.timeOrigin)===time,'F no reload during repeated taps');
 assert(await p.locator('#computation-tutorial').getAttribute('data-run-id')===run,'F no result reset during repeated taps');
 const controls=await p.evaluate(()=>({actions:[...document.querySelectorAll('#trace-steps button,#trace-next,#trace-previous,#trace-top')].map(b=>getComputedStyle(b).touchAction),targets:[...document.querySelectorAll('#trace-steps button,#trace-next,#trace-previous')].map(b=>b.getBoundingClientRect().height),meta:document.querySelector('meta[name="viewport"]').content}));
 assert(controls.actions.every(x=>x==='manipulation')&&Math.min(...controls.targets)>=44,'navigation uses manipulation and at least 44px touch targets');
 assert(!controls.meta.includes('user-scalable=no')&&!controls.meta.includes('maximum-scale'),'pinch zoom remains allowed by viewport metadata');
 await p.locator('button[data-step="features"]').tap();await p.locator('[data-feature="edges"]').tap();
 await p.locator('#trace-next').focus();await p.keyboard.press('Enter');assert(await p.locator('#computation-tutorial').getAttribute('data-step')==='probability','keyboard Enter navigation retained');
 await p.locator('#trace-math > summary').tap();
 await p.evaluate(()=>window.scrollTo({top:document.querySelector('#trace-heading').getBoundingClientRect().top+scrollY-175,behavior:'instant'}));
 await p.screenshot({path:'output/playwright/tutorial-full-audit/recovery/mobile-touch-390.png'});
 return {checks,controls,run,scale:await p.evaluate(()=>visualViewport.scale),engine:'Chromium touch/mobile emulation; no physical iPhone'};
 }finally{await context.close();}
}
)(isolatedPage);}finally{await context.close();}}
{const context=await browser.newContext(),isolatedPage=await context.newPage();try{await isolatedPage.goto(base+'/');reports['failures']=await (async(page)=>{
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
)(isolatedPage);}finally{await context.close();}}
{const context=await browser.newContext(),isolatedPage=await context.newPage();try{await isolatedPage.goto(base+'/');reports['sam']=await (async(page)=>{
 const base=new URL(page.url()).origin;
 await page.goto(base+'/');await page.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);
 await page.locator('#tab-sam').click();await page.waitForFunction(()=>!document.querySelector('#panel-sam')?.inert);
 await page.locator('#sam-file').setInputFiles('public/samples/sam_sample2.jpg');await page.waitForFunction(()=>document.querySelector('#sam-filename')?.textContent==='sam_sample2.jpg');
 await page.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});
 const canvas=page.locator('#sam-mos'),b=await canvas.boundingBox();await canvas.click({position:{x:b.width*.48,y:b.height*.5}});
 await page.waitForTimeout(3000);
 await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const read=()=>page.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const record=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result);});db.close();const t=record.trace;const hash=a=>{let h=2166136261;for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^b,16777619)>>>0;return h.toString(16);};return {checksum:record.checksum,run:t.runId,frame:t.frameId,mode:t.mode,source:t.source.id,selection:t.selection.kind,mask:t.selection.id,selected:t.selection.mask.reduce((a,b)=>a+b,0),prompts:t.selection.prompts.length,perObject:t.workspace.objectMasks.filter(Boolean).length,hashes:[t.selection.mask,t.sites.x,t.sites.y,t.density,t.final.rgba].map(hash)};});
 const before=await read();if(before.mode!=='sam'||before.selection!=='sam'||before.selected<1)throw new Error('real SAM region not ready '+JSON.stringify(before));
 await page.locator('button[data-step="mask"]').click();await page.setViewportSize({width:390,height:844});await page.screenshot({path:'output/playwright/tutorial-full-audit/recovery/sam-mask-390.png',fullPage:true});
 await page.reload();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const after=await read();if(JSON.stringify(before)!==JSON.stringify(after))throw new Error('SAM refresh changed data');
 await page.locator('.return-link').click();await page.waitForFunction(()=>document.querySelector('#tab-sam')?.getAttribute('aria-selected')==='true'&&!document.querySelector('#panel-sam')?.inert);
 const equal=await page.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();const c=document.querySelector('#sam-mos'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return a.every((v,i)=>v===t.final.rgba[i]);});if(!equal)throw new Error('SAM Lens final differs');
 await page.waitForTimeout(2500);await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const again=await read();if(again.frame!==before.frame||JSON.stringify(again.hashes)!==JSON.stringify(before.hashes))throw new Error('model reloaded altered saved SAM');
 await page.locator('.return-link').click();await page.waitForFunction(()=>!document.querySelector('#panel-sam')?.inert);
 await page.evaluate(()=>{const input=document.querySelector('#sam-wb');input.value='.8';input.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const edited=await read();if(edited.mask!==before.mask||edited.source!==before.source||edited.run===before.run)throw new Error('restored SAM edit lost applied selection');
 return {scenario:'E real SAM selection, refresh, Lens restore, model reload and parameter editing',before,after,again,edited,lensFinalEqual:equal};
}
)(isolatedPage);}finally{await context.close();}}
{const context=await browser.newContext(),isolatedPage=await context.newPage();try{await isolatedPage.goto(base+'/');reports['layout']=await (async(page)=>{
 const base=new URL(page.url()).origin;
 const results=[];
 const viewports=[[360,800],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]];
 for(const shape of ['portrait','tall','square','landscape','wide']){
  await page.goto(base+'/');await page.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);
  await page.locator('#tab-adaptive').click();
  const image=await page.evaluate(shape=>{const sizes={portrait:[300,450],tall:[200,800],square:[320,320],landscape:[480,320],wide:[800,180]},canvas=document.createElement('canvas');[canvas.width,canvas.height]=sizes[shape];const ctx=canvas.getContext('2d'),gradient=ctx.createLinearGradient(0,0,canvas.width,canvas.height);gradient.addColorStop(0,'#2274a5');gradient.addColorStop(1,'#ffc600');ctx.fillStyle=gradient;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle='white';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(canvas.width,canvas.height);ctx.stroke();return canvas.toDataURL().split(',')[1];},shape);
  await page.locator('#vdemo-file').setInputFiles({name:`trace-${shape}.png`,mimeType:'image/png',buffer:Buffer.from(image,'base64')});await page.waitForFunction(name=>document.querySelector('#vdemo-filename')?.textContent===name,`trace-${shape}.png`);
  await page.locator('#vdemo-resample').click();await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
  for(const [width,height]of viewports){
   await page.setViewportSize({width,height});await page.waitForTimeout(120);
   const states=[];
   for(const step of ['original','features','probability','sites','final']){
    await page.locator(`button[data-step="${step}"]`).click();await page.waitForTimeout(30);
    const state=await page.evaluate(()=>{const frame=document.querySelector('#trace-visual-frame').getBoundingClientRect(),nav=document.querySelector('.step-navigation').getBoundingClientRect(),panel=document.querySelector('.explanation-panel'),reading=document.querySelector('#trace-reading');return {x:frame.x,y:frame.y+scrollY,w:frame.width,h:frame.height,nav:[nav.x,nav.y,nav.width,nav.height],overflow:document.documentElement.scrollWidth-innerWidth,panelOverflow:getComputedStyle(panel).overflowY,readingOverflow:getComputedStyle(reading).overflowY};});
    if(state.overflow>1)throw new Error(`page overflow ${shape} ${width} ${step}`);
    if(state.panelOverflow==='auto'||state.readingOverflow==='auto')throw new Error('nested scrolling');
    states.push(state);
   }
   for(const s of states)if(Math.abs(s.y-states[0].y)>1||Math.abs(s.w-states[0].w)>1||Math.abs(s.h-states[0].h)>1||s.nav.some((v,i)=>Math.abs(v-states[0].nav[i])>1))throw new Error(`unstable ${shape} ${width} ${JSON.stringify(states)}`);
   await page.locator('button[data-step="probability"]').click();
   const flow=await page.evaluate(()=>{const d=document.querySelector('#trace-math'),p=document.querySelector('.explanation-panel');d.open=false;const before=d.getBoundingClientRect().height;d.open=true;return {growth:d.getBoundingClientRect().height-before,detailHeight:document.querySelector('#trace-detail').getBoundingClientRect().height,detailOverflow:getComputedStyle(document.querySelector('#trace-detail')).overflowY};});
   if(flow.growth<20||flow.detailOverflow==='auto')throw new Error('How it works is constrained');
   if((shape==='portrait'&&width===360)||(shape==='landscape'&&[768,1440].includes(width))||(shape==='tall'&&width===390)||(shape==='square'&&width===430)||(shape==='wide'&&width===1920)){
    await page.evaluate(()=>window.scrollTo(0,Math.max(0,document.querySelector('.journey-navigation').getBoundingClientRect().top+scrollY-70)));
    await page.screenshot({path:`output/playwright/tutorial-full-audit/recovery/${shape}-${width}.png`,fullPage:true});
   }
   results.push({shape,width,height,frame:states[0],expanded:flow});
  }
 }
 return {matrix:results};
}
)(isolatedPage);}finally{await context.close();}}
{
 const context=await browser.newContext(),p=await context.newPage();try{
  await p.goto(base+'/');await p.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);await p.locator('#vdemo-resample').click();await p.getByRole('link',{name:'Tutorial',exact:true}).click();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
  const read=()=>p.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace');r.onsuccess=()=>res(r.result);});const record=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result);});db.close();return {run:record.trace.runId,checksum:record.checksum};});const before=await read();
  await p.evaluate(async()=>{for(const name of ['vorolens-workspace','vorolens-trace'])await new Promise((resolve,reject)=>{const r=indexedDB.open(name,2);r.onsuccess=()=>{r.result.close();resolve();};r.onerror=()=>reject(r.error);});});
  await p.reload();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);const after=await read();if(JSON.stringify(before)!==JSON.stringify(after))throw Error('database upgrade changed saved computation');
  reports.databaseVersion={databaseVersion:2,exactRunAndFingerprintEvidencePreserved:true,run:before.run};
 }finally{await context.close();}
}
return reports;}
