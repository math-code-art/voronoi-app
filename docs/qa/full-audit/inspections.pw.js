async(launcher)=>{
 const context=await launcher.context().browser().newContext(),p=await context.newPage(),report={checks:[],views:[]},ok=(v,m)=>{if(!v)throw Error(m);report.checks.push(m);};
 try{
  await p.goto('http://localhost:4339/');await p.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);
  for(const style of ['mosaic','glass','tiles','lowpoly','honeycomb']){
   await p.locator(`label.preset:has(input[name="vdemo-preset"][value="${style}"])`).click();await p.locator('#vdemo-resample').click();if(style==='honeycomb'){await p.locator('#vdemo-relax').click();await p.waitForTimeout(550);}
   await p.getByRole('link',{name:'Tutorial',exact:true}).click();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
   for(const [width,height]of [[390,844],[768,1024],[1440,900],[1920,1080]]){
    await p.setViewportSize({width,height});
    for(const [step,attribute]of [['features','feature'],['sites','sites'],['colors','colors']]){
     await p.locator(`button[data-step="${step}"]`).click();await p.locator('#trace-math > summary').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await p.locator('#trace-math > summary').click();
     const buttons=await p.locator(`[data-${attribute}]`).all();let visible=0;
     for(const button of buttons){if(!await button.isVisible())continue;visible++;await button.click();const mode=await button.getAttribute('data-'+attribute);
      const data=await p.evaluate(async({step,mode})=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace');r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();const root=document.querySelector('#computation-tutorial'),c=document.querySelector('#trace-canvas'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let exact=true;
       if(step==='colors')for(let i=0;i<t.geometry.labels.length;i++){const k=t.geometry.labels[i],colors=mode==='source'?t.colors.source:t.colors.styled;for(let j=0;j<3;j++)if(pixels[i*4+j]!==colors[k*3+j])exact=false;}
       if(step==='features')for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=Math.min(t.source.height-1,Math.floor((y+.5)*t.source.height/c.height))*t.source.width+Math.min(t.source.width-1,Math.floor((x+.5)*t.source.width/c.width)),v=new Uint8ClampedArray([t.features[mode][i]*255])[0],o=(y*c.width+x)*4;for(let j=0;j<3;j++)if(pixels[o+j]!==v)exact=false;}
       return {exact,body:root.innerText,primary:document.querySelector('#trace-explanation').textContent,math:document.querySelector('#trace-math').innerText,caption:document.querySelector('#trace-caption').textContent,run:t.runId,frame:t.frameId,overflow:document.documentElement.scrollWidth-innerWidth,captionFits:document.querySelector('#trace-caption').scrollHeight<=22};
      },{step,mode});
      ok(data.exact,`${style} ${width} ${step} ${mode}: exact recorded array pixels`);ok(!data.body.includes(data.run)&&!data.body.includes(data.frame)&&data.overflow===0,`${style} ${width} ${step} ${mode}: no public identity or overflow`);
      if(step==='colors'&&mode==='source')ok(data.primary.includes('before any style color changes'),`${style} ${width}: source comparison describes pre-style colors`);
      report.views.push({style,width,height,step,mode,...data});
     }
     await p.locator('#trace-math > summary').click();
    }
    await p.locator('button[data-step="probability"]').click();ok(await p.locator('#trace-caption').evaluate(e=>e.scrollHeight<=22),`${style} ${width}: chance legend fits its caption row`);
   }
   await p.locator('.return-link').click();await p.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);
  }
  return report;
 }finally{await context.close();}
}
