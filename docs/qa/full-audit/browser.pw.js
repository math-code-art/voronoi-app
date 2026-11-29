async(launcher)=>{
 const context=await launcher.context().browser().newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),base=new URL(launcher.url()).origin;
 const report={isolation:'nonpersistent test context; user profiles untouched',checks:[],paths:[],errors:[]};page.on('pageerror',e=>report.errors.push(e.message));
 const ok=(v,message)=>{if(!v)throw Error(message);report.checks.push(message);};
 const checkpoint=()=>page.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace');r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();const hash=a=>{let h=2166136261;for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^b,16777619)>>>0;return h.toString(16);};return {run:t.runId,frame:t.frameId,style:t.style.id,mode:t.mode,parameters:t.parameters,selection:t.selection?.kind,animation:t.animation,relaxation:t.relaxation.count,pending:!!t.relaxation.pending,hashes:[t.cdf,t.sampledSites.x,t.sampledSites.y,t.sites.x,t.sites.y,t.geometry.labels,t.final.rgba].map(hash)};});
 const lensReady=async(mode)=>{await page.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);await page.locator(`#tab-${mode}`).click();await page.waitForFunction(mode=>!document.querySelector(`#panel-${mode}`).hidden&&!document.querySelector(`#panel-${mode}`).inert,mode);};
 const review=async(name,expected)=>{
  await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
  const before=await checkpoint();ok(before.mode===expected.mode&&before.style===expected.style,name+' is the applied mode/style');if(expected.kind)ok(before.selection===expected.kind,name+' actual selection kind');if(expected.grow)ok(before.animation.kind==='grow'&&before.parameters.activeSeedCount<before.parameters.seedCount,name+' records real partial Grow');
  const steps=await page.locator('#trace-steps button').evaluateAll(nodes=>nodes.map(n=>n.dataset.step));const path={name,before,steps,views:[]};report.paths.push(path);
  ok(steps.includes('lloyd')===(before.relaxation>0||before.pending),name+' settling follows actual history');ok(steps.includes('delaunay')===(expected.style==='lowpoly'),name+' triangle step follows actual rendered connections');
  await page.evaluate(()=>{window.auditRandom=Math.random;window.auditRandomCalls=0;Math.random=()=>{auditRandomCalls++;return auditRandom();};});
  try{
   for(const [width,height]of [[390,844],[768,1024],[1440,900],[1920,1080]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(100);
    for(const step of steps){
     await page.locator(`button[data-step="${step}"]`).click();if(await page.locator('#trace-math').getAttribute('open')!==null)await page.locator('#trace-math > summary').click();
     await page.locator('#trace-math > summary').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.locator('#trace-math > summary').click();
     const data=await page.evaluate(async({step,width})=>{
      const root=document.querySelector('#computation-tutorial'),debug=root.__voroLensDiagnostics,t=debug.trace,{drawTrace}=await import('/src/lib/trace/visuals.js'),{resultView,frameForStep}=await import('/src/lib/trace/exhibition-view.js'),{stepMath}=await import('/src/lib/trace/education.js');
      const frame=frameForStep(resultView(t),step),feature=root.dataset.inspection==='edges'?'edges':'luminance',siteMode=step==='sites'?root.dataset.inspection:'rendered',colorMode=step==='colors'?root.dataset.inspection:'styled',canvas=document.querySelector('#trace-canvas'),scratch=document.createElement('canvas'),ctx=scratch.getContext('2d',{willReadFrequently:true}),theme=getComputedStyle(canvas),pointRadius=Math.min(3.5,Math.max(.75,(t.parameters.activeSeedCount<=20?3.5:2)*frame.width/Math.max(1,document.querySelector('#trace-visual-frame').clientWidth)));
      const background=document.querySelector('#trace-seed-background').getAttribute('aria-pressed')==='true'?'probability':'source';
      drawTrace(scratch,t,step,feature,{sites:siteMode,colors:colorMode,background,analysis:debug.analysis,pointRadius,palette:{gold:theme.getPropertyValue('--gold').trim(),ink:theme.getPropertyValue('--ucla-darkest-blue').trim()}});
      const a=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data,b=ctx.getImageData(frame.x,frame.y,frame.width,frame.height).data;
      const math=stepMath(t,step,feature),body=document.querySelector('#trace-result').innerText,nav=document.querySelector('.step-navigation').getBoundingClientRect(),sections=[...document.querySelectorAll('.math-section h3')].map(x=>x.textContent);
      const educational=[document.querySelector('#trace-math-intro').textContent,document.querySelector('#trace-detail').innerText,document.querySelector('#trace-equations').innerText,document.querySelector('#trace-math-why').innerText].join(' ');
      const expectedText=[math.what,...math.how,...math.equations,...math.why].join(' ');
      const read=e=>({text:e.textContent,width:e.clientWidth,scroll:e.scrollWidth,overflow:getComputedStyle(e).overflowY});
      return {run:root.dataset.runId,frame:root.dataset.frameId,roi:root.dataset.roi,exactPixels:a.length===b.length&&a.every((v,i)=>v===b[i]),mathExact:step==='colors'&&colorMode==='source'?educational.includes(math.how[0]):educational.replace(/\s+/g,' ')===expectedText.replace(/\s+/g,' '),noPrivateIds:![t.runId,t.frameId,t.realizationId,t.source.id].some(id=>body.includes(id)),sections,heading:document.querySelector('#trace-heading').textContent,primary:document.querySelector('#trace-reading').innerText,math:educational,caption:document.querySelector('#trace-caption').textContent,inspection:document.querySelector('#trace-inspection-note').textContent,overflow:document.documentElement.scrollWidth-innerWidth,navigationVisible:nav.top>=0&&nav.bottom<=innerHeight,equations:[...document.querySelectorAll('#trace-equations p')].map(read),normalScroll:['.explanation-panel','.advanced-content','#trace-detail'].every(s=>!['auto','scroll'].includes(getComputedStyle(document.querySelector(s)).overflowY))};
     },{step,width});
     ok(data.run===before.run&&data.frame===before.frame,`${name} ${width} ${step}: same run/frame`);ok(data.exactPixels,`${name} ${width} ${step}: exact current artifact/crop`);ok(data.mathExact&&data.noPrivateIds,`${name} ${width} ${step}: exact educational text without identifiers`);ok(data.sections.join('|')==='What happens?|How does the math work?|Why does this matter for my image?',`${name} ${width} ${step}: educational structure`);ok(data.overflow===0&&data.normalScroll&&data.navigationVisible&&data.equations.every(e=>e.scroll<=e.width+1),`${name} ${width} ${step}: readable formulas, normal flow, accessible navigation`);
     path.views.push({width,height,step,...data});
     if([390,1440].includes(width)){
      await page.evaluate(()=>{document.querySelector('astro-dev-toolbar')?.remove();const y=document.querySelector('#trace-math').getBoundingClientRect().top+scrollY-180;window.scrollTo({top:y,behavior:'instant'});});
      await page.screenshot({path:`output/playwright/tutorial-full-audit/${name}-${step}-math-${width}.png`});
     }
     await page.locator('#trace-math > summary').click();
    }
   }
   // Exercise all meaningful paired controls and the map/photo comparison.
   for(const step of ['features','sites','colors']){
    await page.locator(`button[data-step="${step}"]`).click();await page.locator('#trace-math > summary').click();
    const attr=step==='features'?'feature':step==='sites'?'sites':'colors';for(const button of await page.locator(`[data-${attr}]`).all())if(await button.isVisible())await button.click();
    await page.locator('#trace-math > summary').click();
   }
   await page.locator('button[data-step="sites"]').click();await page.locator('#trace-seed-background').click();await page.locator('#trace-seed-background').click();
   ok(await page.evaluate(()=>auditRandomCalls)===0,name+' all views/controls use zero RNG');
  }finally{await page.evaluate(()=>Math.random=auditRandom);}
  const after=await checkpoint();ok(JSON.stringify(before)===JSON.stringify(after),name+' exploration preserves all computation hashes');await page.reload();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);ok((await checkpoint()).frame===before.frame,name+' refresh retains exact result');
  await page.locator('.return-link').click();await lensReady(expected.mode);
 };
 try{
  await page.goto(base+'/');await lensReady('adaptive');
  for(const style of ['mosaic','glass','tiles','lowpoly','honeycomb']){
   await page.locator(`label.preset:has(input[name="vdemo-preset"][value="${style}"])`).click();if(style==='honeycomb')await page.waitForTimeout(650);else await page.locator('#vdemo-resample').click();await review('adaptive-'+style,{mode:'adaptive',style});
  }
  await page.locator('label.preset:has(input[name="vdemo-preset"][value="mosaic"])').click();await page.locator('#vdemo-grow').click();await review('adaptive-grow',{mode:'adaptive',style:'mosaic',grow:true});
  await page.evaluate(()=>{for(const [id,value]of [['vdemo-wb','0'],['vdemo-we','0'],['vdemo-n','150']]){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));}});await page.waitForTimeout(150);await page.locator('#vdemo-resample').click();await review('adaptive-zero-weights',{mode:'adaptive',style:'mosaic'});
  for(const [name,w,h]of [['portrait',60,180],['wide',240,60],['extreme-tall',3,300]]){
   const pixels=await page.evaluate(({w,h})=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#203060');g.addColorStop(1,'#f0b050');x.fillStyle=g;x.fillRect(0,0,w,h);return c.toDataURL().split(',')[1];},{w,h});
   await page.locator('#vdemo-file').setInputFiles({name:`audit-${name}.png`,mimeType:'image/png',buffer:Buffer.from(pixels,'base64')});await page.waitForFunction(name=>document.querySelector('#vdemo-filename').textContent===name,`audit-${name}.png`);await page.locator('#vdemo-resample').click();await review('adaptive-'+name,{mode:'adaptive',style:'mosaic'});
  }
  await lensReady('sam');await page.locator('.sam__preset[data-src$="sam_sample2.jpg"]').click();await page.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});const box=await page.locator('#sam-mos').boundingBox();await page.locator('#sam-mos').click({position:{x:box.width*.67,y:box.height*.54}});await page.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:30000});
  for(const style of ['mosaic','glass','tiles','lowpoly','honeycomb']){
   await page.locator(`label.preset:has(input[name="sam-preset"][value="${style}"])`).click();if(style==='honeycomb')await page.waitForTimeout(650);else await page.locator('#sam-resample').click();await review('sam-'+style,{mode:'sam',style,kind:'sam'});
  }
  await page.locator('label.preset:has(input[name="sam-preset"][value="mosaic"])').click();await page.locator('#sam-grow').click();await review('sam-grow',{mode:'sam',style:'mosaic',kind:'sam',grow:true});
  await page.locator('#sam-clear').click();await page.locator('#sam-showpts').click();await review('sam-empty-markers',{mode:'sam',style:'mosaic',kind:'none'});
  ok(report.errors.length===0,'no uncaught browser errors');return report;
 }finally{await context.close();}
}
