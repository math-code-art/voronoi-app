async(page)=>{
 const checks=[];
 for(const [width,height]of [[390,844],[1440,900]]){
  await page.setViewportSize({width,height});
  for(const step of ['original','final']){
   await page.locator(`button[data-step="${step}"]`).click();
   const result=await page.evaluate(async step=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();const c=document.querySelector('#trace-canvas'),p=c.getContext('2d').getImageData(0,0,c.width,c.height).data,f=t[step];return {full:document.querySelector('#computation-tutorial').dataset.focus==='full',exact:c.width===f.width&&c.height===f.height&&p.every((x,i)=>x===f.rgba[i]),outline:!document.querySelector('#trace-selection-outline').hidden};},step);
   if(!result.full||!result.exact||result.outline!==(step==='original'))throw Error('full first/final framing '+JSON.stringify(result));checks.push({width,step,...result});
   await page.evaluate(()=>{document.querySelector('astro-dev-toolbar')?.remove();window.scrollTo({top:Math.min(document.querySelector('#trace-heading').getBoundingClientRect().top,document.querySelector('#trace-visual-frame').getBoundingClientRect().top)+scrollY-185,behavior:'instant'});});await page.screenshot({path:`output/playwright/tutorial-correspondence/${step}-${width}.png`});
  }
 }
 return {checks};
}
