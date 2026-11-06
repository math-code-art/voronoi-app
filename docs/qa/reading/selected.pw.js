async launcher=>{
 const base='__BASE_URL__',context=await launcher.context().browser().newContext({viewport:{width:430,height:932},isMobile:true,hasTouch:true}),p=await context.newPage(),report={checks:[],errors:[],isolation:'Disposable test context, genuine Lens computations only'};
 const ok=(v,m)=>{if(!v)throw Error(m);report.checks.push(m);};p.on('pageerror',e=>report.errors.push(e.message));
 const ready=()=>p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.__voroLensDiagnostics?.trace);
 const snapshot=()=>p.evaluate(async()=>{
  const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace');r.onsuccess=()=>res(r.result);});const record=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result);});db.close();const t=record.trace,{fingerprint}=await import('/src/lib/trace/recovery-record.js');
  return {checksum:record.checksum,run:t.runId,frame:t.frameId,sourceId:t.source.id,sourceName:t.source.name,sourceDigest:t.workspace.sourceDigest,mode:t.mode,style:t.style,parameters:t.parameters,maskKind:t.selection.kind,maskId:t.selection.id,prompts:t.selection.prompts,selected:t.selection.mask.reduce((a,b)=>a+b,0),workspaceObjects:t.workspace.objectMasks.filter(Boolean).length,artifacts:Object.fromEntries(Object.entries({source:t.source.rgba,mask:t.selection.mask,light:t.features.luminance,edges:t.features.edges,density:t.density,cdf:t.cdf,chosen:t.sampledSites,sites:t.sites,geometry:t.geometry,colors:t.colors,final:t.final.rgba}).map(([k,v])=>[k,fingerprint(v)]))};
 });
 try{
  await p.goto(base+'/');await p.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);await p.locator('#tab-sam').click();await p.waitForFunction(()=>!document.querySelector('#panel-sam')?.inert);
  await p.locator('.sam__preset[data-src$="sam_sample2.jpg"]').click();await p.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});
  const b=await p.locator('#sam-mos').boundingBox();await p.locator('#sam-mos').click({position:{x:b.width*.67,y:b.height*.54}});await p.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});
  await p.locator('label.preset:has(input[name="sam-preset"][value="glass"])').click();await p.locator('#sam-resample').click();await p.getByRole('link',{name:'Tutorial',exact:true}).click();await ready();
  const before=await snapshot();report.before=before;ok(before.mode==='sam'&&before.maskKind==='sam'&&before.selected>0&&before.workspaceObjects>0,'genuine model-selected masked result with source/style/parameters');ok(before.style.id==='glass','actual applied Glass style');
  await p.locator('#trace-math > summary').evaluate(e=>e.click());
  await p.evaluate(()=>{window.readingOldRandom=Math.random;window.readingRandomCalls=0;Math.random=()=>{readingRandomCalls++;return readingOldRandom();};});
  for(const step of ['mask','features','probability','sites','colors','region','final']){
   await p.locator(`button[data-step="${step}"]`).evaluate(e=>e.click());ok(await p.locator('#trace-math').evaluate(e=>e.open),step+' keeps expansion for selected result');
  }
  for(const selector of ['[data-colors="source"]','[data-colors="styled"]']){await p.locator('button[data-step="colors"]').evaluate(e=>e.click());await p.locator(selector).evaluate(e=>e.click());}
  ok(await p.evaluate(()=>readingRandomCalls)===0,'selected-result exploration and inspection use zero RNG');await p.evaluate(()=>Math.random=readingOldRandom);
  ok(JSON.stringify(await snapshot())===JSON.stringify(before),'selected source/mask/settings/all trace artifacts and final unchanged by exploration');
  const downloadPromise=p.waitForEvent('download');await p.evaluate(()=>document.querySelector('#computation-tutorial').__voroLensDiagnostics.downloadRecoveryReport());const download=await downloadPromise;ok(download.suggestedFilename()==='vorolens-recovery-report.json','development console retains diagnostic report download');await download.saveAs('output/playwright/tutorial-reading/dev-recovery-report.json');ok(await p.getByRole('button',{name:'Download recovery report'}).count()===0,'diagnostic report has no visitor-facing button');
  await p.reload();await ready();ok(await p.locator('#trace-math').evaluate(e=>e.open),'selected refresh preserves expansion');ok(JSON.stringify(await snapshot())===JSON.stringify(before),'selected refresh restores exact source identity/mode/filter/mask/parameters/trace/final');
  await p.locator('.return-link').click();await p.waitForFunction(()=>document.querySelector('#tab-sam')?.getAttribute('aria-selected')==='true'&&!document.querySelector('#panel-sam').inert);ok(await p.locator('#saved-data-open').count()===1,'shared footer remains available on selected Lens');
  const pixels=await p.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace');r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();const c=document.querySelector('#sam-mos'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return a.length===t.final.rgba.length&&a.every((v,i)=>v===t.final.rgba[i]);});ok(pixels,'restored Lens shows exact captured final pixels');
  await p.getByRole('link',{name:'Tutorial',exact:true}).click();await ready();ok(JSON.stringify(await snapshot())===JSON.stringify(before),'selected Lens→Tutorial→Lens→Tutorial preserves all computation artifacts');ok(await p.locator('#trace-restoration-note').isHidden(),'selected ordinary visit does not repeat restore banner');
  await p.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));await p.locator('#trace-math').evaluate(e=>scrollTo({top:scrollY+e.getBoundingClientRect().top-190,behavior:'instant'}));await p.screenshot({path:'output/playwright/tutorial-reading/selected-math-430.png'});
  await p.locator('#trace-math > summary').focus();await p.keyboard.press('Enter');ok(!await p.locator('#trace-math').evaluate(e=>e.open),'keyboard Enter collapses math');
  await p.keyboard.press('Space');ok(await p.locator('#trace-math').evaluate(e=>e.open),'keyboard Space expands math');
  await p.locator('#trace-steps button').first().focus();await p.keyboard.press('ArrowRight');ok(await p.locator('#computation-tutorial').getAttribute('data-step')==='mask'&&await p.locator('#trace-math').evaluate(e=>e.open),'stepper arrow navigation keeps preference');
  ok(!report.errors.length,'no uncaught errors');return report;
 }finally{await context.close();}
}
