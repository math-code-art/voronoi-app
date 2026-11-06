async(page)=>{
 const report={checks:[],selections:[]};const ok=(v,m)=>{if(!v)throw new Error(m);report.checks.push(m);};
 const ready=()=>page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const snapshot=()=>page.evaluate(async()=>{
  const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();
  const {resultView,sitePopulation}=await import('/src/lib/trace/exhibition-view.js'),v=resultView(t),p=sitePopulation(t,v),hash=a=>{let h=2166136261;for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^b,16777619)>>>0;return h.toString(16);};
  return {run:t.runId,frame:t.frameId,source:t.source.id,kind:t.selection.kind,maskId:t.selection.id,maskPixels:v.maskPixels,maskArea:v.maskPixels/(t.source.width*t.source.height),full:v.full,roi:v.focus,population:p,animation:t.animation,hashes:[t.selection.mask,t.sampledSites.x,t.sampledSites.y,t.sites.x,t.final.rgba,t.cdf].map(hash),prompts:t.selection.prompts.length};
 });
 const exact=step=>page.evaluate(async(step)=>{
  const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();
  const {drawTrace}=await import('/src/lib/trace/visuals.js'),{resultView,frameForStep}=await import('/src/lib/trace/exhibition-view.js'),{inspectTrace}=await import('/src/lib/trace/sampling-inspection.js');
  const c=document.querySelector('#trace-canvas'),full=document.createElement('canvas'),v=resultView(t),f=frameForStep(v,step),theme=getComputedStyle(c),pointRadius=Math.min(3.5,Math.max(.75,(t.parameters.activeSeedCount<=20?3.5:2)*f.width/Math.max(1,document.querySelector('#trace-visual-frame').clientWidth)));
  full.getContext('2d',{willReadFrequently:true});drawTrace(full,t,step,'luminance',{sites:'combined',colors:'styled',background:'source',analysis:inspectTrace(t),pointRadius,palette:{gold:theme.getPropertyValue('--gold').trim(),ink:theme.getPropertyValue('--ucla-darkest-blue').trim()}});
  const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=full.getContext('2d').getImageData(f.x,f.y,f.width,f.height).data;
  return c.width===f.width&&c.height===f.height&&a.length===b.length&&a.every((n,i)=>n===b[i]);
 },step);
 const shot=async(name,w,h)=>{await page.setViewportSize({width:w,height:h});await page.waitForTimeout(150);await page.evaluate(()=>{document.querySelector('astro-dev-toolbar')?.remove();window.scrollTo({top:Math.min(document.querySelector('#trace-heading').getBoundingClientRect().top,document.querySelector('#trace-visual-frame').getBoundingClientRect().top)+scrollY-185,behavior:'instant'});});await page.screenshot({path:`output/playwright/tutorial-exhibition/${name}-${w}.png`});};
 await page.goto(new URL(page.url()).origin+'/');await page.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);await page.locator('#tab-sam').click();await page.waitForFunction(()=>document.querySelector('#tab-sam')?.getAttribute('aria-selected')==='true'&&!document.querySelector('#panel-sam')?.hidden&&!document.querySelector('#panel-sam')?.inert);
 await page.locator('#sam-file').setInputFiles('public/samples/sam_sample2.jpg');await page.waitForFunction(()=>document.querySelector('#sam-filename')?.textContent==='sam_sample2.jpg');await page.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});
 if(await page.locator('#sam-multi').getAttribute('aria-pressed')==='true')await page.locator('#sam-multi').click();
 const clickPoint=async(x,y)=>{await page.locator('#sam-mos').waitFor({state:'visible'});const b=await page.locator('#sam-mos').boundingBox();await page.locator('#sam-mos').click({position:{x:b.width*x,y:b.height*y}});await page.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:30000});};
 for(const name of ['small','large','irregular-partial','small-partial']){
  if(name==='small')await clickPoint(.67,.54);
  else if(name==='large')await clickPoint(.9,.15);
  else if(name==='small-partial'){if(await page.locator('#sam-multi').getAttribute('aria-pressed')==='true')await page.locator('#sam-multi').click();await clickPoint(.67,.54);}
  else{await clickPoint(.67,.54);await page.waitForTimeout(2700);await page.locator('#sam-multi').click();await clickPoint(.37,.47);}
  if(!name.includes('partial'))await page.locator('#sam-resample').click();
  await page.getByRole('link',{name:'Tutorial',exact:true}).click();await ready();const s=await snapshot();s.name=name;report.selections.push(s);ok(s.kind==='sam',name+' uses real model masks');
  if(name==='small'||name==='small-partial')ok(s.maskArea<.3&&s.roi.width*s.roi.height<s.full.width*s.full.height*.65,'small selected object is enlarged by a genuine mask crop');
  if(name==='large')ok(s.maskArea>.5,'large real selection covers most of the image');
  if(name==='irregular-partial')ok(s.prompts===2,'irregular union contains both actual selections');
  if(name.includes('partial')){ok(s.population.active<s.population.sampled,'early Grow snapshot has a smaller active prefix');ok(s.animation.kind==='grow','small active count is recorded Grow, not a mask filtering count');}
  for(const [width,height]of [[360,800],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(100);const bounds=[];
   for(const step of ['mask','features','probability','sites','ownership','colors','region']){
    await page.locator(`button[data-step="${step}"]`).click();if(step==='features'&&await page.locator('[data-feature="luminance"]').isVisible())await page.locator('[data-feature="luminance"]').click();
    ok(await page.locator('#computation-tutorial').getAttribute('data-roi')===[s.roi.x,s.roi.y,s.roi.width,s.roi.height].join(','),`${name} ${width} ${step} same ROI`);
    const b=await page.locator('#trace-visual-frame').evaluate(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y+scrollY,w:b.width,h:b.height,overflow:document.documentElement.scrollWidth-innerWidth};});ok(b.overflow===0,'SAM no page overflow');bounds.push(b);
    if(width===390)ok(await exact(step),`${name} ${step} is the exact full-artifact crop with aligned overlays`);
   }
   const a=bounds[0];ok(bounds.every(b=>Math.abs(b.x-a.x)<1&&Math.abs(b.y-a.y)<1&&Math.abs(b.w-a.w)<1&&Math.abs(b.h-a.h)<1),`${name} image frame stable across focused stages at ${width}`);
  }
  for(const step of ['original','probability','sites','ownership','final']){
   await page.locator(`button[data-step="${step}"]`).click();if(['original','final'].includes(step)){ok(await exact(step),`${name} ${step} retains exact whole frame`);ok(await page.locator('#computation-tutorial').getAttribute('data-focus')==='full',name+' first/last show whole photo');}
   if(name!=='large')for(const [w,h]of [[390,844],[1440,900]])await shot('sam-'+name+'-'+step,w,h);
  }
  await page.locator('button[data-step="sites"]').click();ok(await page.locator('#trace-site-controls').isHidden(),'technical site switches are hidden in normal view');ok(await page.locator('#trace-explanation').textContent()===(s.population.sampled+' points were placed. '+(s.population.active<s.population.sampled?s.population.active+' of them are active in this frame.':'They are all active in this frame.')),'sampled and active counts are explicit primary facts');
  const after=await snapshot();ok(JSON.stringify(after.hashes)===JSON.stringify(s.hashes),'focus and navigation preserve mask, points, CDF and final result');
  await page.reload();await ready();ok(await page.locator('#computation-tutorial').getAttribute('data-frame-id')===s.frame,'SAM refresh restores exact focused frame');
  await page.locator('.return-link').click();await page.waitForFunction(()=>document.querySelector('#tab-sam')?.getAttribute('aria-selected')==='true'&&!document.querySelector('#panel-sam')?.hidden&&!document.querySelector('#panel-sam')?.inert);await page.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});
 }
 return report;
}
