async(page)=>{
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
   for(const step of ['original','features','density','sites','final']){
    await page.locator(`button[data-step="${step}"]`).click();await page.waitForTimeout(30);
    const state=await page.evaluate(()=>{const frame=document.querySelector('#trace-visual-frame').getBoundingClientRect(),nav=document.querySelector('.step-navigation').getBoundingClientRect(),panel=document.querySelector('.explanation-panel'),reading=document.querySelector('#trace-reading');return {x:frame.x,y:frame.y+scrollY,w:frame.width,h:frame.height,nav:[nav.x,nav.y,nav.width,nav.height],overflow:document.documentElement.scrollWidth-innerWidth,panelOverflow:getComputedStyle(panel).overflowY,readingOverflow:getComputedStyle(reading).overflowY};});
    if(state.overflow>1)throw new Error(`page overflow ${shape} ${width} ${step}`);
    if(state.panelOverflow==='auto'||state.readingOverflow==='auto')throw new Error('nested scrolling');
    states.push(state);
   }
   for(const s of states)if(Math.abs(s.y-states[0].y)>1||Math.abs(s.w-states[0].w)>1||Math.abs(s.h-states[0].h)>1||s.nav.some((v,i)=>Math.abs(v-states[0].nav[i])>1))throw new Error(`unstable ${shape} ${width} ${JSON.stringify(states)}`);
   await page.locator('button[data-step="density"]').click();
   const flow=await page.evaluate(()=>{const d=document.querySelector('#trace-math'),p=document.querySelector('.explanation-panel');d.open=false;const before=p.getBoundingClientRect().height;d.open=true;return {growth:p.getBoundingClientRect().height-before,detailHeight:document.querySelector('#trace-detail').getBoundingClientRect().height,detailOverflow:getComputedStyle(document.querySelector('#trace-detail')).overflowY};});
   if(flow.growth<20||flow.detailOverflow==='auto')throw new Error('How it works is constrained');
   if((shape==='portrait'&&width===360)||(shape==='landscape'&&[768,1440].includes(width))||(shape==='tall'&&width===390)||(shape==='square'&&width===430)||(shape==='wide'&&width===1920)){
    await page.evaluate(()=>window.scrollTo(0,Math.max(0,document.querySelector('.journey-navigation').getBoundingClientRect().top+scrollY-70)));
    await page.screenshot({path:`output/playwright/tutorial-recovery/${shape}-${width}.png`,fullPage:true});
   }
   results.push({shape,width,height,frame:states[0],expanded:flow});
  }
 }
 return {matrix:results};
}
