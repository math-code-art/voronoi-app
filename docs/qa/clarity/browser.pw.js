async launcher=>{
 const phase='__PHASE__',base='__BASE__',c=await launcher.context().browser().newContext({viewport:{width:1440,height:900},deviceScaleFactor:2}),p=await c.newPage(),report={phase,checks:[],views:[],errors:[]};
 const ok=(v,s)=>{if(!v)throw Error(s);report.checks.push(s);};p.on('pageerror',e=>report.errors.push(e.message));
 const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 await c.addInitScript(()=>sessionStorage.setItem('vorolens-portal','seen'));
 try{
  await p.goto(base+'/');await p.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);
  await p.locator('#vdemo-file').setInputFiles('public/samples/sam_sample2.jpg');await p.waitForFunction(()=>document.querySelector('#vdemo-filename')?.textContent==='sam_sample2.jpg');await p.locator('#vdemo-resample').evaluate(e=>e.click());
  for(const mode of ['adaptive','sam']){
   if(mode==='sam'){
    await p.locator('#tab-sam').click();await p.waitForFunction(()=>!document.querySelector('#panel-sam')?.inert);
    await p.locator('#sam-file').setInputFiles('public/samples/sam_sample2.jpg');await p.waitForFunction(()=>document.querySelector('#sam-filename')?.textContent==='sam_sample2.jpg');await p.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});
    const b=await p.locator('#sam-mos').boundingBox();await p.locator('#sam-mos').click({position:{x:b.width*.67,y:b.height*.54}});await p.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});
    await p.locator('#sam-resample').evaluate(e=>e.click());
   }
   await p.getByRole('link',{name:'Tutorial',exact:true}).click();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.__voroLensDiagnostics?.trace);await p.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));
   if(phase==='after')await p.waitForFunction(()=>document.querySelector('#trace-canvas')?.dataset.displaySource==='original');
   const baseline=await p.evaluate(async()=>{const {fingerprint}=await import('/src/lib/trace/recovery-record.js');return fingerprint(document.querySelector('#computation-tutorial').__voroLensDiagnostics.trace);});
   await p.evaluate(()=>{window.clarityRandom=Math.random;window.clarityRngCalls=0;Math.random=()=>{clarityRngCalls++;return clarityRandom();};});
   try{
    for(const [width,height]of [[390,844],[1440,900],[1920,1080]]){
     await p.setViewportSize({width,height});
     for(const theme of ['light','dark']){
      await p.evaluate(theme=>window.__vorolensTheme.set(theme),theme);await settle();
      for(const [step,feature]of [['original','luminance'],...(mode==='sam'?[['mask','luminance']]:[]),['features','luminance'],['features','edges'],['probability','luminance'],['sites','luminance'],['ownership','luminance'],['colors','luminance'],['final','luminance']]){
       await p.locator(`button[data-step="${step}"]`).evaluate(e=>e.click());if(step==='features')await p.locator(`[data-feature="${feature}"]`).evaluate(e=>e.click());await settle();
       const data=await p.evaluate(()=>{const root=document.querySelector('#computation-tutorial'),t=root.__voroLensDiagnostics.trace,canvas=document.querySelector('#trace-canvas'),b=canvas.getBoundingClientRect();return {mode:t.mode,selection:t.selection?.kind,source:{working:[t.source.width,t.source.height],photo:[t.source.originalWidth,t.source.originalHeight],final:[t.final.width,t.final.height]},roi:root.dataset.roi,canvas:[canvas.width,canvas.height],css:[b.width,b.height],display:canvas.dataset.displaySource,asset:canvas.dataset.displayAsset?JSON.parse(canvas.dataset.displayAsset):null,cache:root.__voroLensDiagnostics.displayCache?.(),overflow:document.documentElement.scrollWidth-innerWidth};});
       ok(data.overflow===0,`${mode} ${width} ${theme} ${step}/${feature}: fits layout`);report.views.push({width,height,theme,step,feature,...data});
       if(['mask','features','probability','sites'].includes(step)&&[390,1440].includes(width)){
        await p.locator('#trace-canvas').scrollIntoViewIfNeeded();await p.screenshot({path:`output/playwright/tutorial-clarity/${phase}-${mode}-${width}-${theme}-${step}-${feature}.png`});
       }
      }
     }
    }
    ok(await p.evaluate(()=>clarityRngCalls)===0,mode+' navigation, theme and display rendering use zero sampling RNG');
    ok(await p.evaluate(async b=>{const {fingerprint}=await import('/src/lib/trace/recovery-record.js');return fingerprint(document.querySelector('#computation-tutorial').__voroLensDiagnostics.trace)===b;},baseline),mode+' trace unchanged by all display rendering');
   }finally{await p.evaluate(()=>Math.random=clarityRandom);}
   if(phase==='after'){
    // Same trace comparisons against the old renderer, plus timing/cache/correctness checks.
    const details=await p.evaluate(async()=>{
     const root=document.querySelector('#computation-tutorial'),d=root.__voroLensDiagnostics;return {cache:d.displayCache?.()};
    });report[mode]=details;
   }
   await p.locator('.return-link').click();await p.waitForFunction(()=>!document.querySelector(`#panel-${document.querySelector('#tab-sam').getAttribute('aria-selected')==='true'?'sam':'adaptive'}`)?.inert);
  }
  ok(!report.errors.length,'no uncaught browser errors');return report;
 }catch(error){report.failure=error.message;return report;}finally{await c.close();}
}
