async(launcherPage)=>{
 const context=await launcherPage.context().browser().newContext({viewport:{width:1440,height:900}});
 const page=await context.newPage();
 try{
  await page.goto(new URL(launcherPage.url()).origin+'/');
  const recorded=await (async(page)=>{
 await page.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);await page.locator('#tab-sam').click();await page.waitForFunction(()=>!document.querySelector('#panel-sam')?.hidden&&!document.querySelector('#panel-sam')?.inert);
 await page.locator('.sam__preset[data-src$="sam_sample0.jpg"]').click();await page.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});
 if(await page.locator('#sam-multi').getAttribute('aria-pressed')==='true')await page.locator('#sam-multi').click();
 const b=await page.locator('#sam-mos').boundingBox();await page.locator('#sam-mos').click({position:{x:b.width*.5,y:b.height*.2}});await page.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:30000});
 await page.locator('label.preset:has(input[name="sam-preset"][value="honeycomb"])').click();await page.waitForTimeout(1800);if(await page.locator('#sam-breathe').getAttribute('aria-pressed')==='true')await page.locator('#sam-breathe').click();
 await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 for(const step of ['probability','sites']){await page.locator(`button[data-step="${step}"]`).click();await page.setViewportSize({width:1440,height:900});await page.evaluate(()=>{document.querySelector('astro-dev-toolbar')?.remove();window.scrollTo({top:Math.min(document.querySelector('#trace-heading').getBoundingClientRect().top,document.querySelector('#trace-visual-frame').getBoundingClientRect().top)+scrollY-185,behavior:'instant'});});await page.screenshot({path:`output/playwright/tutorial-image-guided/new-run-${step}-1440.png`});}
 return await page.evaluate(async()=>{
  const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();
  const {samplingDiagnostics,siteMovement}=await import('/src/lib/trace/sampling-inspection.js'),{resultView,sitePopulation}=await import('/src/lib/trace/exhibition-view.js');const d=samplingDiagnostics(t),v=resultView(t),hash=a=>{let h=2166136261;for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^b,16777619)>>>0;return h.toString(16);};
  return {case:{source:t.source,mode:t.mode,style:t.style,parameters:t.parameters,selection:{...t.selection,mask:Array.from(t.selection.mask)},run:t.runId,frame:t.frameId,realization:t.realizationId,animation:t.animation,relaxation:{count:t.relaxation.count,pending:!!t.relaxation.pending},features:{luminance:Array.from(t.features.luminance),edges:Array.from(t.features.edges)},density:Array.from(t.density),cdf:Array.from(t.cdf),sampled:{x:Array.from(t.sampledSites.x),y:Array.from(t.sampledSites.y)},current:{x:Array.from(t.sites.x),y:Array.from(t.sites.y)},roi:v.focus,population:sitePopulation(t,v),movement:siteMovement(t),hashes:[t.source.rgba,t.selection.mask,t.cdf,t.sampledSites.x,t.sampledSites.y,t.sites.x,t.sites.y,t.final.rgba].map(hash)},statistics:{bins:d.bins,high:d.highProbability,edge:d.edgeRich,dark:d.darknessRich,outsideMask:d.outsideMask,collapsedPositivePixels:d.collapsedPositivePixels},primary:document.querySelector('#trace-reading').textContent};
 });
}
)(page);
  const browser=await (async(page)=>{
 const report={checks:[],layouts:[]};const ok=(v,m)=>{if(!v)throw Error(m);report.checks.push(m);};
 const state=()=>page.evaluate(async()=>{
  const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();
  const hash=a=>{let h=2166136261;for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^b,16777619)>>>0;return h.toString(16);};
  return {run:t.runId,frame:t.frameId,source:t.source.id,hashes:[t.source.rgba,t.selection.mask,t.cdf,t.sampledSites.x,t.sampledSites.y,t.sites.x,t.sites.y,t.final.rgba].map(hash)};
 });
 await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);const before=await state();report.identity=before;
 await page.evaluate(()=>{window.qaRng=Math.random;window.qaRngCalls=0;Math.random=()=>{qaRngCalls++;return qaRng();};});
 try{
  for(const [width,height]of [[390,844],[768,1024],[1440,900]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(200);const bounds=[];
   for(const step of ['probability','sites']){
    await page.locator(`button[data-step="${step}"]`).click();await page.waitForTimeout(200);
    const result=await page.evaluate(async step=>{
     const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();
     const {drawTrace}=await import('/src/lib/trace/visuals.js'),{resultView,frameForStep}=await import('/src/lib/trace/exhibition-view.js'),{inspectTrace}=await import('/src/lib/trace/sampling-inspection.js');
     const c=document.querySelector('#trace-canvas'),full=document.createElement('canvas'),v=resultView(t),f=frameForStep(v,step),theme=getComputedStyle(c),pointRadius=Math.min(3.5,Math.max(.75,(t.parameters.activeSeedCount<=20?3.5:2)*f.width/Math.max(1,document.querySelector('#trace-visual-frame').clientWidth)));
     const ctx=full.getContext('2d',{willReadFrequently:true}),arcs=[],originalArc=ctx.arc;ctx.arc=function(...a){arcs.push(a);return originalArc.apply(this,a);};
     drawTrace(full,t,step,'luminance',{sites:'chosen',background:'probability',analysis:inspectTrace(t),pointRadius,palette:{gold:theme.getPropertyValue('--gold').trim(),ink:theme.getPropertyValue('--ucla-darkest-blue').trim()}});
     const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=ctx.getImageData(f.x,f.y,f.width,f.height).data,box=document.querySelector('#trace-visual-frame').getBoundingClientRect(),nav=document.querySelector('.step-navigation').getBoundingClientRect();
     const exactCoordinates=arcs.length===t.sampledSites.x.length&&arcs.every(([x,y],k)=>x===t.sampledSites.x[k]*t.final.width/t.source.width&&y===t.sampledSites.y[k]*t.final.height/t.source.height);
     return {exact:a.length===b.length&&a.every((x,i)=>x===b[i]),exactCoordinates,run:document.querySelector('#computation-tutorial').dataset.runId,frame:document.querySelector('#computation-tutorial').dataset.frameId,roi:[f.x,f.y,f.width,f.height].join(','),box:{x:box.x,y:box.y+scrollY,width:box.width,height:box.height},overflow:document.documentElement.scrollWidth-innerWidth,navAccessible:nav.top>=0&&nav.bottom<=innerHeight,explanationVisible:document.querySelector('#trace-explanation').scrollHeight===document.querySelector('#trace-explanation').clientHeight,nestedScroll:[...document.querySelectorAll('.explanation-panel,.advanced-content')].some(e=>['scroll','auto'].includes(getComputedStyle(e).overflowY)),touchAction:getComputedStyle(document.querySelector('#trace-seed-background')).touchAction};
    },step);
    ok(result.exact,`${width} ${step}: exact recorded map/overlay crop`);ok(result.run===before.run&&result.frame===before.frame,`${width} ${step}: same actual run/frame`);ok(result.overflow===0&&result.navAccessible&&result.explanationVisible&&!result.nestedScroll,`${width} ${step}: no overflow/clipping, accessible navigation, no nested scroll`);
    if(step==='sites'){
     const comparison=await page.evaluate(()=>({evidence:JSON.parse(document.querySelector('#trace-placement-comparison').dataset.evidence),run:document.querySelector('#trace-placement-comparison').dataset.runId,hidden:document.querySelector('#trace-placement-comparison').hidden,rows:['higher','lower'].map(name=>[document.querySelector(`#trace-${name}-expected`).textContent,document.querySelector(`#trace-${name}-observed`).textContent]),text:document.querySelector('#trace-reading').textContent}));
     ok(!comparison.hidden&&comparison.run===before.run,'equal-space evidence belongs to the same actual run and is visible without Explore the math');
     ok(comparison.evidence.higher.area===comparison.evidence.lower.area,'all available locations are grouped into exactly equal areas');
     for(const [i,name]of ['higher','lower'].entries())ok(comparison.rows[i][0]===`≈ ${comparison.evidence[name].expected.toFixed(0)}`&&comparison.rows[i][1]===String(comparison.evidence[name].observed),'visible expected/placed counts match actual evidence');
     ok(!/random|match perfectly|preserv.*detail/i.test(comparison.text),'primary story explains image guidance and measured blue counts without a randomness excuse');
     report.evidence=comparison.evidence;
    }
    if(step==='sites'){ok(result.exactCoordinates,`${width}: all 300 exact initial coordinates, not moved endpoints`);ok(result.touchAction==='manipulation',`${width}: comparison switch preserves touch behavior`);ok(await page.locator('#trace-site-controls').isHidden(),'advanced coordinate pair hidden by default');ok(await page.locator('#trace-value').isHidden(),'redundant all-active count absent');}
    bounds.push(result);
    await page.evaluate(()=>{document.querySelector('astro-dev-toolbar')?.remove();window.scrollTo({top:Math.min(document.querySelector('#trace-heading').getBoundingClientRect().top,document.querySelector('#trace-visual-frame').getBoundingClientRect().top)+scrollY-185,behavior:'instant'});});
    await page.screenshot({path:`output/playwright/tutorial-image-guided/${step}-${width}.png`});
   }
   ok(JSON.stringify(bounds[0].box)===JSON.stringify(bounds[1].box)&&bounds[0].roi===bounds[1].roi,`${width}: identical chance/point frame, scale, ROI and placement`);report.layouts.push({width,height,bounds});
   await page.locator('#trace-placement-comparison').scrollIntoViewIfNeeded();await page.screenshot({path:`output/playwright/tutorial-image-guided/comparison-${width}.png`});
   await page.locator('#trace-seed-background').click();ok(await page.locator('#trace-caption').textContent()==='Chosen points · your photo','one switch shows exact choices over source photo');
   await page.screenshot({path:`output/playwright/tutorial-image-guided/photo-${width}.png`});await page.locator('#trace-seed-background').click();
  }
  await page.locator('#trace-math > summary').click();ok(await page.locator('#trace-site-controls').isVisible(),'real Honeycomb movement can still be inspected');await page.locator('[data-sites="sampled"]').click();await page.locator('[data-sites="rendered"]').click();await page.locator('#trace-math > summary').click();
  for(const step of ['original','mask','features','lloyd','ownership','colors','region','final'])await page.locator(`button[data-step="${step}"]`).click();
  const finalExact=await page.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();const c=document.querySelector('#trace-canvas'),p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return c.width===t.final.width&&c.height===t.final.height&&p.every((x,i)=>x===t.final.rgba[i]);});ok(finalExact,'final whole-image pixels match Lens exactly');
  ok(await page.evaluate(()=>qaRngCalls)===0,'navigation/comparison draws zero random samples');
 }finally{await page.evaluate(()=>Math.random=qaRng);}
 ok(JSON.stringify(before)===JSON.stringify(await state()),'source, mask, CDF, initial/current points and final hashes unchanged');
 await page.locator('button[data-step="probability"]').click();await page.locator('button[data-step="sites"]').click();await page.reload();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);ok(await page.locator('#computation-tutorial').getAttribute('data-step')==='sites','refresh restores Points');ok(JSON.stringify(before)===JSON.stringify(await state()),'refresh restores the exact recorded computation');
 return report;
}
)(page);
  return {isolation:'fresh nonpersistent BrowserContext; launcher profile and user Chrome storage untouched',recorded,browser};
 }finally{await context.close();}
}
