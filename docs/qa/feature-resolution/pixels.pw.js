async launcher=>{
 const c=await launcher.context().browser().newContext({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'}),p=await c.newPage(),report={checks:[],views:[],errors:[]},base='__BASE__';const ok=(v,m)=>{if(!v)throw Error(m);report.checks.push(m);};p.on('pageerror',e=>report.errors.push(e.message));await c.addInitScript(()=>sessionStorage.setItem('vorolens-portal','seen'));
 try{
  await p.goto(base+'/');await p.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);await p.locator('#tab-sam').evaluate(e=>e.click());await p.locator('#sam-file').setInputFiles('public/samples/sam_sample2.jpg');await p.waitForFunction(()=>document.querySelector('#sam-filename')?.textContent==='sam_sample2.jpg');await p.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});const b=await p.locator('#sam-mos').boundingBox();await p.locator('#sam-mos').click({position:{x:b.width*.67,y:b.height*.54}});await p.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});await p.locator('#sam-resample').evaluate(e=>e.click());await p.getByRole('link',{name:'Tutorial',exact:true}).click();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
  await p.goto(base+'/dev/feature-resolution');await p.waitForFunction(()=>__featureResolutionLab?.active===220&&!document.querySelector('#experiment-run').disabled,null,{timeout:60000});
  for(const target of [220,440,660]){
   await p.evaluate(t=>__featureResolutionLab.activate(t),target);await p.evaluate(()=>document.documentElement.dataset.theme='dark');
   for(const [step,feature]of [['features','luminance'],['features','edges'],['probability','luminance']]){
    await p.locator(`button[data-step="${step}"]`).evaluate(e=>e.click());if(step==='features')await p.locator(`[data-feature="${feature}"]`).evaluate(e=>e.click());
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const data=await p.evaluate(async({target,step,feature})=>{
     const t=__featureResolutionLab.runs.get(target).trace,r=__featureResolutionLab.roi,a=document.querySelector('#trace-canvas'),{measurementPixels,chancePixels}=await import('/src/lib/trace/display-raster.js'),{effectiveProbabilities}=await import('/src/lib/trace/sampling-inspection.js'),expected=step==='features'?measurementPixels(t.features[feature],t.source,t.final,r,a.width,a.height):chancePixels(effectiveProbabilities(t.cdf),t.source,t.final,r,a.width,a.height),actual=a.getContext('2d').getImageData(0,0,a.width,a.height).data;let wrong=0;for(let i=0;i<actual.length;i++)if(actual[i]!==expected[i])wrong++;
     return {target,step,feature,wrong,size:[a.width,a.height],roi:r,sourceGrid:[t.source.width,t.source.height],maximum:t.features.edges.reduce((m,v)=>Math.max(m,v),0),metadata:JSON.parse(a.dataset.displayAsset)};
    },{target,step,feature});report.views.push(data);ok(data.wrong===0,`${target} ${step}/${feature} actual displayed pixels match its own recorded field`);
    await p.evaluate(()=>{const c=document.querySelector('#trace-canvas'),header=document.querySelector('.lab-header'),nav=document.querySelector('.journey-navigation');scrollTo({top:scrollY+c.getBoundingClientRect().top-header.offsetHeight-nav.offsetHeight-12,behavior:'instant'});});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.screenshot({path:`output/playwright/feature-resolution/pixels-${target}-${feature}-${step}.png`});
   }
  }
  ok(!report.errors.length,'no uncaught errors');return report;
 }catch(error){report.failure=error.message;return report;}finally{await c.close();}
}
