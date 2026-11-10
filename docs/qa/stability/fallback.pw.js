async launcher=>{
 const report={checks:[],views:[],errors:[]},ok=(v,m)=>{if(!v)throw Error(m);report.checks.push(m);};
 for(const kind of ['no-workers','worker-constructor-failure','worker-runtime-failure','delayed-navigation']){
  const c=await launcher.context().browser().newContext({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await c.addInitScript(kind=>{
   sessionStorage.setItem('vorolens-portal','seen');
   if(kind==='no-workers'){Object.defineProperty(window,'Worker',{value:undefined});return;}
   const Original=Worker,descriptor=Object.getOwnPropertyDescriptor(Original.prototype,'onmessage');
   window.Worker=class extends Original{constructor(url,options){const tutorial=String(url).includes('tutorial-processing'),storage=String(url).includes('checkpoint.worker');if(kind==='worker-constructor-failure'&&(tutorial||storage))throw new DOMException('QA blocked module worker','NotSupportedError');super(url,options);
    if(kind==='worker-runtime-failure'&&(tutorial||storage)){setTimeout(()=>this.dispatchEvent(new ErrorEvent('error',{cancelable:true,message:'QA simulated worker failure'})),20);}
    if(kind==='delayed-navigation'&&tutorial){Object.defineProperty(this,'onmessage',{set(fn){descriptor.set.call(this,e=>setTimeout(()=>fn(e),180));}});}
   }};
  },kind);
  const click=async s=>p.locator(s).evaluate(e=>e.click());
  const ready=(expected)=>p.waitForFunction(expected=>{const r=document.querySelector('#computation-tutorial'),c=document.querySelector('#trace-canvas');return !!r?.dataset.runId&&document.querySelector('#trace-visual-status').hidden&&c.dataset.renderFrame===r.dataset.frameId&&c.dataset.renderStep===r.dataset.step&&(!expected||r.dataset.step===expected);},expected);
  try{
   await p.goto('http://localhost:4363/');await p.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);await p.locator('#vdemo-file').setInputFiles('public/samples/sam_sample2.jpg');await p.waitForFunction(()=>document.querySelector('#vdemo-filename')?.textContent==='sam_sample2.jpg');await click('#vdemo-resample');await p.getByRole('link',{name:'Tutorial',exact:true}).click();await ready();
   const before=await p.evaluate(()=>({origin:performance.timeOrigin,run:document.querySelector('#computation-tutorial').dataset.runId}));
   for(let i=0;i<55;i++){await click(`button[data-step="${i%2?'features':'probability'}"]`);if(i%2)await click(`[data-feature="${i%4?'edges':'luminance'}"]`);}await ready('probability');
   const result=await p.evaluate(()=>{const r=document.querySelector('#computation-tutorial'),d=r.__voroLensDiagnostics;return {origin:performance.timeOrigin,run:r.dataset.runId,grid:[d.trace.source.width,d.trace.source.height],reason:d.trace.computationResolution.reason,cache:d.displayCache(),tasks:d.renderTasks()};});report.views.push({kind,...result});ok(result.origin===before.origin&&result.run===before.run,kind+' no reload/run replacement across 55 switches');ok(result.tasks.every(t=>!t.active&&!t.pending),kind+' no abandoned tasks');
   ok(result.grid[0]===(kind==='no-workers'?220:440),kind+' correct explicit resolution');if(kind==='no-workers')ok(result.reason==='worker-unavailable','220 fallback provenance');
   if(kind==='delayed-navigation'){
    await click('button[data-step="features"]');await click('[data-feature="luminance"]');await p.locator('.return-link').click();await p.waitForFunction(()=>document.documentElement.dataset.vorolensPage==='lens');await p.locator('#vdemo-file').setInputFiles('public/samples/sam_sample1.jpg');await p.waitForFunction(()=>document.querySelector('#vdemo-filename')?.textContent==='sam_sample1.jpg');await click('#vdemo-resample');await p.getByRole('link',{name:'Tutorial',exact:true}).click();await ready();await p.waitForTimeout(700);const next=await p.evaluate(()=>({run:document.querySelector('#computation-tutorial').dataset.runId,paint:document.querySelector('#trace-canvas').dataset.renderRun,name:document.querySelector('#trace-source').textContent}));ok(next.run!==before.run&&next.paint===next.run&&next.name==='sam_sample1.jpg','abandoned old run cannot overwrite newly generated image');
   }
   await p.reload();await ready();ok(true,kind+' checkpoint restores');ok(!errors.length,kind+' errors handled locally');
  }catch(error){report.failure=kind+': '+error.message;report.pageState={url:p.url(),body:(await p.locator('body').innerText()).slice(0,1000),errors};return report;}finally{await c.close();}
 }
 return report;
}
