async(page)=>{
 const base=new URL(page.url()).origin,report={checks:[],images:[],layouts:[]};const ok=(value,label)=>{if(!value)throw new Error(label);report.checks.push(label);};
 const ready=()=>page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const shot=async(name,w,h)=>{await page.setViewportSize({width:w,height:h});await page.waitForTimeout(150);await page.evaluate(()=>{document.querySelector('astro-dev-toolbar')?.remove();window.scrollTo({top:Math.min(document.querySelector('#trace-heading').getBoundingClientRect().top,document.querySelector('#trace-visual-frame').getBoundingClientRect().top)+scrollY-185,behavior:'instant'});});await page.screenshot({path:`output/playwright/tutorial-exhibition/${name}-${w}.png`});};
 await page.goto(base+'/');await page.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);await page.locator('#tab-adaptive').click();
 for(const file of [null,'sam_sample2.jpg','sam_sample1.jpg']){
  if(file){await page.locator('#vdemo-file').setInputFiles('public/samples/'+file);await page.waitForFunction(name=>document.querySelector('#vdemo-filename')?.textContent===name,file);}else await page.locator('#vdemo-samples button:first-child').click();
  await page.locator('#vdemo-resample').click();await page.getByRole('link',{name:'Tutorial',exact:true}).click();await ready();
  report.images.push(await page.locator('#trace-source').textContent());ok(await page.locator('#computation-tutorial').getAttribute('data-step-count')==='7','compact seven-step Adaptive journey: '+(file??'sample'));
  await page.locator('button[data-step="probability"]').click();ok(await page.locator('#trace-cdf-figure').isHidden(),'CDF is optional by default');ok(await page.locator('#trace-explanation').textContent()==='Gold marks places with a stronger chance of receiving points. The computer uses these chances to place points randomly.','plain chances explanation matches gold map');
  if(file==='sam_sample2.jpg'){
   const run=await page.locator('#computation-tutorial').getAttribute('data-run-id'),frame=await page.locator('#computation-tutorial').getAttribute('data-frame-id');
   await page.evaluate(()=>{window.qaOriginalRandom=Math.random;window.qaDrawCount=0;Math.random=()=>{qaDrawCount++;return qaOriginalRandom();};});
   for(const [width,height]of [[360,800],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(100);const bounds=[];
    for(const id of ['original','features','probability','sites','ownership','colors','final']){
     await page.locator(`button[data-step="${id}"]`).click();
     const state=await page.evaluate(()=>{const b=document.querySelector('#trace-visual-frame').getBoundingClientRect(),nav=document.querySelector('.step-navigation').getBoundingClientRect();return {x:b.x,y:b.y+scrollY,w:b.width,h:b.height,navY:nav.y,overflow:document.documentElement.scrollWidth-innerWidth,text:document.querySelector('#trace-reading').textContent};});
     ok(state.overflow===0,`no horizontal overflow ${width} ${id}`);ok(!/CDF|row-major|Float32|RGB|arg min|ρᵢ/.test(state.text),`plain primary layer ${width} ${id}`);bounds.push(state);
    }
    const first=bounds[0];ok(bounds.every(b=>Math.abs(b.x-first.x)<1&&Math.abs(b.y-first.y)<1&&Math.abs(b.w-first.w)<1&&Math.abs(b.h-first.h)<1&&Math.abs(b.navY-first.navY)<1),`stable image and navigation ${width}`);report.layouts.push({width,height,frame:first});
   }
   ok(await page.evaluate(()=>qaDrawCount)===0,'all step navigation makes zero RNG calls');await page.evaluate(()=>Math.random=qaOriginalRandom);
   for(const id of ['probability','sites','ownership','final']){await page.locator(`button[data-step="${id}"]`).click();for(const [w,h]of [[390,844],[1440,900]])await shot('adaptive-'+id,w,h);}
   await page.locator('button[data-step="probability"]').click();await page.locator('#trace-math > summary').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.locator('#trace-math > summary').click();ok(await page.locator('#trace-cdf-figure').isVisible(),'real CDF remains available in Explore the math');
   ok(await page.locator('#trace-math').evaluate(e=>e.getBoundingClientRect().width>document.querySelector('.explanation-panel').getBoundingClientRect().width*1.5),'advanced math uses content width on desktop');
   await page.evaluate(()=>window.scrollTo({top:document.querySelector('#trace-cdf-figure').getBoundingClientRect().top+scrollY-180,behavior:'instant'}));await page.screenshot({path:'output/playwright/tutorial-exhibition/advanced-cdf-1440.png'});
   ok(await page.locator('.explanation-panel').evaluate(e=>getComputedStyle(e).overflowY==='visible'),'no nested explanation scrolling');
   await page.evaluate(runId=>sessionStorage.setItem('vorolens-tutorial-view',JSON.stringify({runId,stepId:'density',mathOpen:false})),run);await page.reload();await ready();ok(await page.locator('#computation-tutorial').getAttribute('data-step')==='probability','old Density preference resolves to merged chances');ok(await page.locator('#computation-tutorial').getAttribute('data-frame-id')===frame,'refresh preserves exact Lens frame');
  }
  await page.locator('.return-link').click();await page.waitForSelector('#vdemo-file');
 }
 return report;
}
