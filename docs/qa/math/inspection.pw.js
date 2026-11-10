async(page)=>{
 const base=new URL(page.url()).origin;const report={checks:[],runs:[],spacing:[]};const assert=(ok,m)=>{if(!ok)throw new Error(m);report.checks.push(m);};
 const ready=()=>page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const statistics=()=>page.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const record=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result);});db.close();const t=record.trace,{inspectTrace}=await import('/src/lib/trace/sampling-inspection.js'),a=inspectTrace(t),s=a.sampling;const hash=data=>{let h=2166136261;for(const byte of new Uint8Array(data.buffer,data.byteOffset,data.byteLength))h=Math.imul(h^byte,16777619)>>>0;return h.toString(16);};return {source:{id:t.source.id,name:t.source.name,width:t.source.width,height:t.source.height},run:t.runId,frame:t.frameId,realization:t.realizationId,mode:t.mode,style:t.style.id,parameters:t.parameters,hashes:[t.density,t.cdf,t.sampledSites.x,t.sampledSites.y,t.sites.x,t.final.rgba].map(hash),options:{sites:a.sites,colors:a.colors,features:a.features},movement:a.movement,colors:{changed:a.changedColors,maxDifference:a.maxColorDifference},sampling:{n:s.n,bins:s.bins,high:s.highProbability,edge:s.edgeRich,dark:s.darknessRich,outsideMask:s.outsideMask,boundaryRounded:s.boundaryRounded,collapsedPositivePixels:s.collapsedPositivePixels,maxNormalizationDifference:s.maxNormalizationDifference,cdfEnd:s.cdfEnd,uniformComponent:s.uniformComponent}};});
 const shot=async(name,width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(100);await page.evaluate(()=>{document.querySelector('astro-dev-toolbar')?.remove();window.scrollTo({top:Math.min(document.querySelector('#trace-heading').getBoundingClientRect().top,document.querySelector('#trace-visual-frame').getBoundingClientRect().top)+scrollY-190,behavior:'instant'});});await page.screenshot({path:`output/playwright/tutorial-math/${name}-${width}.png`});};
 await page.goto(base+'/');await page.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);await page.locator('#tab-adaptive').click();await page.locator('label.preset:has(input[name="vdemo-preset"][value="mosaic"])').click();await page.locator('#vdemo-samples button:first-child').click();await page.locator('#vdemo-resample').click();await page.getByRole('link',{name:'Tutorial',exact:true}).click();await ready();
 report.runs.push(await statistics());
 await page.locator('.return-link').click();await page.locator('#vdemo-file').setInputFiles('public/samples/sam_sample2.jpg');await page.waitForFunction(()=>document.querySelector('#vdemo-filename')?.textContent==='sam_sample2.jpg');await page.locator('#vdemo-resample').click();await page.getByRole('link',{name:'Tutorial',exact:true}).click();await ready();
 const before=await statistics();report.runs.push(before);
 await page.evaluate(()=>{window.qaRandom=Math.random;window.qaDraws=0;Math.random=()=>{qaDraws++;return qaRandom();};});
 let densityPixels;
 for(const step of ['density','probability','sites','features','colors','final']){
  await page.locator(`button[data-step="${step}"]`).click();
  if(step==='density')densityPixels=await page.locator('#trace-canvas').evaluate(c=>c.toDataURL());
  if(step==='probability'){
   assert(await page.locator('#trace-cdf-figure').isVisible(),'Probability exposes a real CDF chart');assert(await page.locator('#trace-canvas').evaluate(c=>c.toDataURL())!==densityPixels,'Probability spatial bins differ from the continuous density map');
   assert(await page.locator('#trace-bins tr').count()===16,'expected/observed comparison covers all 16 bins');
   const expected=await page.locator('#trace-bins tr').evaluateAll(rows=>rows.map(r=>r.children[1].textContent));assert(expected.every((v,i)=>v===before.sampling.bins[i].expected.toFixed(1)),'displayed expected counts equal actual CDF-derived expectations');
  }
  if(step==='sites'){
   assert(await page.locator('#trace-site-controls').isHidden(),'identical sampled/rendered sites hide redundant toggle');
   const probability=await page.locator('#trace-canvas').evaluate(c=>c.toDataURL());await page.locator('#trace-seed-background').click();assert(await page.locator('#trace-canvas').evaluate(c=>c.toDataURL())!==probability,'same actual sites can be inspected against source and probability');await page.locator('#trace-seed-background').click();
  }
  if(step==='colors')assert(await page.locator('#trace-color-controls').isHidden(),'Mosaic source/styled identity hides redundant color toggle');
  for(const [w,h]of [[390,844],[1440,900]])await shot(step,w,h);
 }
 assert(await page.evaluate(()=>window.qaDraws)===0,'step, inspection and background changes make zero random calls');await page.evaluate(()=>Math.random=qaRandom);
 const after=await statistics();assert(before.frame===after.frame&&JSON.stringify(before.hashes)===JSON.stringify(after.hashes),'navigation preserves exact sites, distribution and final frame');
 assert(await page.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();const c=document.querySelector('#trace-canvas'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return a.every((v,i)=>v===t.final.rgba[i]);}),'Tutorial Result is byte-identical to saved Lens canvas');
 for(const [width,height]of [[360,800],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]]){
  await page.setViewportSize({width,height});await page.locator('button[data-step="final"]').click();
  const spacing=await page.evaluate(()=>{const r=document.querySelector('.local-recovery').getBoundingClientRect(),f=document.querySelector('.footer').getBoundingClientRect();return {width:innerWidth,gap:f.top-r.bottom,overflow:document.documentElement.scrollWidth-innerWidth};});report.spacing.push(spacing);assert(spacing.gap<=48&&spacing.overflow===0,`footer spacing and page width at ${width}`);
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
  assert(await page.evaluate(()=>document.querySelector('.footer-org').getBoundingClientRect().bottom<document.querySelector('.step-navigation').getBoundingClientRect().top),'footer link can scroll above bottom navigation');
  if([390,1440].includes(width))await page.screenshot({path:`output/playwright/tutorial-math/bottom-${width}.png`});
 }
 await page.locator('button[data-step="probability"]').click();await page.locator('#trace-math summary').click();await page.locator('#trace-bin-details summary').click();await shot('probability-expanded',390,844);await shot('probability-expanded',1440,900);
 assert(await page.locator('.explanation-panel').evaluate(e=>getComputedStyle(e).overflowY==='visible'),'long math remains in normal document flow');
 await page.reload();await ready();assert(await page.locator('#computation-tutorial').getAttribute('data-run-id')===before.run,'LAN refresh retains exact run after new inspections');
 for(const style of ['glass','tiles','lowpoly','honeycomb']){
  await page.locator('.return-link').click();await page.locator(`label.preset:has(input[name="vdemo-preset"][value="${style}"])`).click();
  if(style==='honeycomb'){await page.waitForTimeout(700);if(await page.locator('#vdemo-breathe').getAttribute('aria-pressed')==='true')await page.locator('#vdemo-breathe').click();}
  else await page.locator('#vdemo-resample').click();
  await page.getByRole('link',{name:'Tutorial',exact:true}).click();await ready();const data=await statistics();report.runs.push(data);
  await page.locator('button[data-step="sites"]').click();
  assert(await page.locator('#trace-site-controls').isVisible()===(data.movement.moved>0||data.movement.countDifferent),`${style} site comparison follows actual recorded difference`);
  if(style==='honeycomb'){
   assert(data.movement.moved>0,'Honeycomb has actual moved sites');await page.locator('[data-sites="rendered"]').click();await shot('moved-sites',390,844);await shot('moved-sites',1440,900);
   assert(await page.locator('button[data-step="lloyd"]').count()===1,'actual relaxation exposes Lloyd stage');
  }else assert(await page.locator('button[data-step="lloyd"]').count()===0,`${style} has no fake Lloyd stage`);
  await page.locator('button[data-step="colors"]').click();assert(await page.locator('#trace-color-controls').isVisible()===(data.options.colors.length>1),`${style} color comparison follows actual changed RGB`);
  if(style==='lowpoly')assert(await page.locator('button[data-step="delaunay"]').count()===1,'Low-poly exposes real triangle connectivity');
 }
 return report;
}
