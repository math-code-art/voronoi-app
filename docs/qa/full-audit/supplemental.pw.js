async(launcher)=>{
 const browser=launcher.context().browser(),base='http://localhost:4339',report={checks:[],paths:[]},ok=(v,m)=>{if(!v)throw Error(m);report.checks.push(m);};
 const read=page=>page.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace');r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();return {run:t.runId,frame:t.frameId,parameters:t.parameters,kind:t.selection?.kind,relaxation:t.relaxation.count,pending:!!t.relaxation.pending,style:t.style.id,mode:t.mode,shape:t.selection?{width:t.source.width,height:t.source.height,mask:[...t.selection.mask],prompts:t.selection.prompts}:null};});
 const review=async(page,name)=>{
  await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);const state=await read(page),steps=await page.locator('#trace-steps button').evaluateAll(a=>a.map(b=>b.dataset.step));
  const path={name,state,steps,views:[]};report.paths.push(path);
  for(const [width,height]of [[390,844],[768,1024],[1440,900],[1920,1080]]){
   await page.setViewportSize({width,height});
   for(const step of steps){
    await page.locator(`button[data-step="${step}"]`).click();await page.locator('#trace-math > summary').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.locator('#trace-math > summary').click();
    const data=await page.evaluate(()=>({body:document.querySelector('#trace-result').innerText,math:document.querySelector('#trace-math').innerText,primary:document.querySelector('#trace-reading').innerText,overflow:document.documentElement.scrollWidth-innerWidth,dev:!!document.querySelector('#computation-tutorial').__voroLensDiagnostics,sections:[...document.querySelectorAll('.math-section h3')].map(e=>e.textContent),formulas:[...document.querySelectorAll('#trace-equations p')].map(e=>({w:e.clientWidth,s:e.scrollWidth})),scroll:getComputedStyle(document.querySelector('#trace-detail')).overflowY}));
    ok(!data.body.includes(state.run)&&!data.body.includes(state.frame)&&!data.dev,`${name} ${width} ${step}: no public identity or production debug handle`);ok(data.sections.length===3&&data.overflow===0&&!['auto','scroll'].includes(data.scroll)&&data.formulas.every(f=>f.s<=f.w+1),`${name} ${width} ${step}: structured math and readable equations`);path.views.push({width,height,step,...data});
    if(step==='colors'||step==='final'||step==='mask'){await page.screenshot({path:`output/playwright/tutorial-full-audit/${name}-${step}-final-${width}.png`});}
    await page.locator('#trace-math > summary').click();
   }
  }
  const after=await read(page);ok(after.run===state.run&&after.frame===state.frame,name+' views preserve run/frame');
  await page.locator('.return-link').click();await page.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);return path;
 };
 {
  const context=await browser.newContext(),p=await context.newPage();try{
   await p.goto(base+'/');await p.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);await p.locator('label.preset:has(input[name="vdemo-preset"][value="honeycomb"])').click();await p.waitForTimeout(650);await p.locator('#vdemo-resample').click();const a=await review(p,'honeycomb-without-lloyd');ok(!a.steps.includes('lloyd')&&a.state.relaxation===0&&!a.state.pending,'Honeycomb name alone does not invent settling');
   await p.locator('label.preset:has(input[name="vdemo-preset"][value="mosaic"])').click();await p.locator('#vdemo-relax').click();await p.waitForTimeout(550);const b=await review(p,'mosaic-with-lloyd');ok(b.steps.includes('lloyd'),'Mosaic with actual movement includes settling');
   await p.evaluate(()=>{for(const [id,value]of [['vdemo-wb','.85'],['vdemo-we','.15'],['vdemo-n','250']]){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));}});await p.waitForTimeout(120);await p.locator('#vdemo-resample').click();const c=await review(p,'changed-applied-weights');ok(c.state.parameters.seedCount===250&&c.state.parameters.brightnessWeight===.85&&c.state.parameters.edgeWeight===.15,'sliders are applied directly to current density and point count');ok(c.views.filter(v=>v.step==='probability').every(v=>v.math.includes('wᵦ = 0.85 and wₑ = 0.15')),'new weight explanations replace previous values');
  }finally{await context.close();}
 }
 {
  const context=await browser.newContext(),p=await context.newPage();try{
   await context.route('**/_astro/sam.worker-*.js',route=>route.fulfill({contentType:'application/javascript',body:"self.onmessage=()=>self.postMessage({type:'error',message:'QA simulated unavailable model'});"}));
   await p.goto(base+'/');await p.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);await p.locator('#tab-sam').click();await p.waitForFunction(()=>!document.querySelector('#panel-sam')?.inert&&document.querySelector('#sam-status')?.textContent.includes('placeholder'));
   const box=await p.locator('#sam-mos').boundingBox();await p.locator('#sam-mos').click({position:{x:box.width*.5,y:box.height*.5}});await p.locator('label.preset:has(input[name="sam-preset"][value="lowpoly"])').click();await p.waitForTimeout(2600);const a=await review(p,'placeholder-lowpoly');ok(a.state.kind==='placeholder','injected model failure produces a real placeholder path, not a claimed prediction');
   const {width:W,height:H,mask,prompts}=a.state.shape,prompt=prompts.at(-1),r=.3*Math.min(W,H);ok(mask.every((v,i)=>v===+((i%W-prompt.x)**2+(Math.floor(i/W)-prompt.y)**2<=r*r)),'placeholder mask equals actual 0.30-short-side disc');ok(a.views.filter(v=>v.step==='mask').every(v=>v.primary.includes('not an object-model prediction')),'placeholder copy never calls the temporary circle a model prediction');
   await p.locator('#sam-clear').click();await p.locator('#sam-showpts').click();const empty=await review(p,'empty-lowpoly-markers');
   ok(empty.state.kind==='none'&&empty.views.filter(v=>v.step==='colors').every(v=>v.primary.includes('empty selection')),'empty Low-poly comparison describes calculated but unpainted colors');
   ok(empty.views.filter(v=>v.step==='final').every(v=>v.math.includes('empty shape kept all mosaic fill out')),'empty result never claims a mosaic fill occurred');

  }finally{await context.close();}
 }
 return report;
}
