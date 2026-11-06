async launcher=>{
 const base='__BASE_URL__',browser=launcher.context().browser(),report={isolation:'Fresh nonpersistent context for every viewport. No existing profiles/checkpoints touched.',checks:[],sizes:[],errors:[]};
 const ok=(value,label)=>{if(!value)throw Error(label);report.checks.push(label);};
 for(const [width,height]of [[390,844],[430,932],[768,1024],[1440,900],[1920,1080]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:width<500,hasTouch:width<500,deviceScaleFactor:width<500?2:1}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  const note={width,height,anchors:[]};report.sizes.push(note);
  const frames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const click=async selector=>{await page.locator(selector).evaluate(e=>e.click());await frames();};
  const open=()=>page.locator('#trace-math').evaluate(e=>e.open);
  const snapshot=()=>page.evaluate(async()=>{
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('vorolens-workspace');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   const record=await new Promise(resolve=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>resolve(r.result);});db.close();if(!record)return null;
   const t=record.trace,hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(a.buffer,a.byteOffset,a.byteLength)))).map(x=>x.toString(16).padStart(2,'0')).join('');
   const artifacts={};for(const [name,a]of Object.entries({source:t.source.rgba,original:t.original.rgba,mask:t.selection?.mask,density:t.density,cdf:t.cdf,chosenX:t.sampledSites?.x,chosenY:t.sampledSites?.y,sitesX:t.sites.x,sitesY:t.sites.y,labels:t.geometry.labels,final:t.final.rgba}))if(a)artifacts[name]=await hash(a);
   return {checksum:record.checksum,run:t.runId,frame:t.frameId,source:{...t.source,rgba:undefined},mode:t.mode,style:t.style,parameters:t.parameters,selection:t.selection?{...t.selection,mask:undefined}:null,animation:t.animation,artifacts};
  });
  const position=()=>page.evaluate(()=>{const math=document.querySelector('#trace-math').getBoundingClientRect(),nav=document.querySelector('.journey-navigation').getBoundingClientRect(),bottom=document.querySelector('.step-navigation').getBoundingClientRect();return {math:math.top,mathBottom:math.bottom,safeTop:nav.bottom+12,bottom:bottom.top,scroll:scrollY,max:document.documentElement.scrollHeight-innerHeight};});
  try{
   await page.goto(base+'/');await page.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);
   await page.locator('#vdemo-resample').click();await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);await frames();
   const before=await snapshot();ok(before?.mode==='adaptive',width+' real Lens checkpoint');note.before=before;
   ok(!await open(),width+' fresh session collapsed');
   await page.evaluate(()=>{window.readingRng=Math.random;window.readingRngCalls=0;Math.random=()=>{readingRngCalls++;return readingRng();};});
   await click('#trace-math > summary');ok(await open(),width+' original expanded');
   await click('#trace-next');ok(await open(),width+' Next expanded');await click('#trace-next');ok(await open(),width+' second Next expanded');
   await click('#trace-math > summary');await click('#trace-previous');await click('#trace-previous');ok(!await open(),width+' Previous keeps collapsed');
   await click('button[data-step="probability"]');ok(!await open(),width+' direct stepper keeps collapsed');await click('#trace-math > summary');await click('button[data-step="sites"]');ok(await open(),width+' direct stepper keeps expanded');
   for(const selector of ['[data-sites="sampled"]','[data-sites="rendered"]'])if(await page.locator(selector).isVisible())await click(selector);
   ok(await open(),width+' inspection retains expansion');
   // Set an actual reading position; navigate using the visible bottom controls.
   for(const [from,to,control]of [['original','features','#trace-next'],['features','probability','#trace-next'],['probability','sites','#trace-next'],['sites','probability','#trace-previous'],['colors','final','#trace-next']]){
    await click(`button[data-step="${from}"]`);
    await page.evaluate(()=>{const el=document.querySelector('#trace-math'),journey=document.querySelector('.journey-navigation');window.scrollTo({top:scrollY+el.getBoundingClientRect().top-journey.getBoundingClientRect().height-80,behavior:'instant'});});await frames();
    const a=await position();
    if(width<500)await page.locator(control).tap();else await page.locator(control).click();await frames();
    const b=await position(),drift=Math.abs(b.math-a.math),clamped=Math.abs(b.scroll-b.max)<2;
    note.anchors.push({from,to,before:a,after:b,drift,clamped});
    ok(await open(),`${width} ${from}→${to}: math stays expanded`);
    ok(drift<=2||(clamped&&b.math>=b.safeTop-2&&b.math<b.bottom),`${width} ${from}→${to}: math anchor readable, drift=${drift}`);
    ok(b.math>=b.safeTop-2&&b.math<b.bottom,`${width} ${from}→${to}: heading clears sticky controls`);
   }
   // Deep mathematics moves the next section start below the sticky strip.
   await click('button[data-step="probability"]');await page.evaluate(()=>{const e=document.querySelector('#trace-math');scrollTo({top:scrollY+e.getBoundingClientRect().top+230,behavior:'instant'});});await frames();await click('#trace-previous');const deep=await position();ok(deep.math>=deep.safeTop-2&&deep.math<deep.bottom,width+' deep reader sees next math heading');
   for(const expanded of [true,false]){
    if(await open()!==expanded)await click('#trace-math > summary');await click('button[data-step="features"]');
    await page.evaluate(()=>{const e=document.querySelector('#trace-visual-frame');scrollTo({top:scrollY+e.getBoundingClientRect().top-210,behavior:'instant'});});await frames();
    const y=await page.locator('#trace-visual-frame').evaluate(e=>e.getBoundingClientRect().top);await click('#trace-next');
    const y2=await page.locator('#trace-visual-frame').evaluate(e=>e.getBoundingClientRect().top);ok(Math.abs(y2-y)<=2,`${width} main image anchor with math ${expanded}`);ok(await page.locator('#trace-math').evaluate(e=>e.getBoundingClientRect().top)>height*.5,width+' main reading never jumps to math');
   }
   // Open again for refresh and ordinary route tests.
   await click('#trace-math > summary');await click('button[data-step="probability"]');
   await page.evaluate(()=>{document.querySelector('astro-dev-toolbar')?.remove();const e=document.querySelector('#trace-math');scrollTo({top:scrollY+e.getBoundingClientRect().top-190,behavior:'instant'});});await frames();
   const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,normal:['#trace-math','.advanced-content','#trace-detail'].every(s=>!['auto','scroll','hidden'].includes(getComputedStyle(document.querySelector(s)).overflowY)),nav:document.querySelector('.step-navigation').getBoundingClientRect().toJSON(),equations:[...document.querySelectorAll('#trace-equations p')].every(e=>e.scrollWidth<=e.clientWidth+1),reportButtons:document.querySelectorAll('#trace-diagnostics,.local-recovery').length,debug:!!document.querySelector('#computation-tutorial').__voroLensDiagnostics,safeArea:getComputedStyle(document.querySelector('.step-navigation')).bottom}));
   note.layout=layout;ok(!layout.overflow&&layout.normal&&layout.equations&&layout.nav.bottom<=height,width+' natural math flow and safe bottom navigation');ok(!layout.reportButtons&&!layout.debug,width+' public recovery panel and production diagnostic handle absent');
   ok(await page.evaluate(()=>readingRngCalls)===0,width+' exploration uses zero sampling RNG');await page.evaluate(()=>Math.random=readingRng);
   await page.screenshot({path:`output/playwright/tutorial-reading/math-${width}.png`});
   ok(JSON.stringify(await snapshot())===JSON.stringify(before),width+' step exploration leaves entire checksum and source/trace/final hashes unchanged');
   const other=await context.newPage();await other.goto('about:blank');await other.bringToFront();await page.bringToFront();await other.close();ok(JSON.stringify(await snapshot())===JSON.stringify(before),width+' background/foreground preserves exact checkpoint');
   await page.reload();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);ok(await open(),width+' refresh preserves math preference');ok(await page.locator('#trace-restoration-note').isVisible(),width+' genuine restore has contextual note');ok(JSON.stringify(await snapshot())===JSON.stringify(before),width+' refresh preserves source/settings/trace/output');
   await page.locator('.return-link').click();await page.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);ok(await page.locator('#saved-data-open').count()===1,width+' shared footer entry exists on Lens');
   await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);ok(await open(),width+' Lens→Tutorial retains preference');ok(await page.locator('#trace-restoration-note').isHidden(),width+' ordinary visit has no repeated restore banner');ok(JSON.stringify(await snapshot())===JSON.stringify(before),width+' Lens→Tutorial→Lens→Tutorial preserves exact checkpoint');
   if(width<500){
    await page.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));
    await click('button[data-step="original"]');const b=await page.locator('#trace-next').boundingBox();await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await frames();ok(await page.locator('#computation-tutorial').getAttribute('data-step')==='probability',width+' double tap advances exactly twice; actual='+await page.locator('#computation-tutorial').getAttribute('data-step'));ok(await page.evaluate(()=>visualViewport.scale)===1,width+' touch retains viewport scale');ok(await open(),width+' touch retains math preference');
   }
   await click('button[data-step="final"]');if(await open())await click('#trace-math > summary');await page.locator('#saved-data-open').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));await page.screenshot({path:`output/playwright/tutorial-reading/footer-${width}.png`});
   const footer=await page.evaluate(()=>({gap:document.querySelector('.footer').getBoundingClientRect().top-document.querySelector('#trace-result').getBoundingClientRect().bottom,entry:document.querySelector('#saved-data-open').getBoundingClientRect().toJSON()}));note.footer=footer;ok(footer.gap<100,width+' clean footer spacing');
   // New results inherit only the display preference; mathematical content comes from the new trace.
   await click('#trace-math > summary');await page.locator('.return-link').click();await page.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);await page.locator('label.preset:has(input[value="lowpoly"])').first().click();await page.locator('#vdemo-resample').click();await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#trace-meta')?.textContent.includes('Low'));ok(await open(),width+' new result keeps explicit expansion preference');ok(await page.locator('button[data-step="delaunay"]').count()===1,width+' new result installs new mathematical path');
  }finally{await context.close();}
 }
 ok(!report.errors.length,'no uncaught browser errors');return report;
}
