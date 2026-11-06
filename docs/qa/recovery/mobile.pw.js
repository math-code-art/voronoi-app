async(page)=>{
 const base=new URL(page.url()).origin;
 const context=await page.context().browser().newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const p=await context.newPage();const checks=[];const assert=(ok,m)=>{if(!ok)throw new Error(m);checks.push(m);};
 try{
 await p.goto(base+'/');await p.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);
 await p.locator('#vdemo-resample').tap();await p.getByRole('link',{name:'Tutorial',exact:true}).tap();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 await p.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));
 const run=await p.locator('#computation-tutorial').getAttribute('data-run-id'),time=await p.evaluate(()=>performance.timeOrigin);
 const tap=async(selector)=>{const b=await p.locator(selector).boundingBox();await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);};
 await tap('#trace-next');await tap('#trace-next');
 assert(await p.locator('#computation-tutorial').getAttribute('data-step')==='density','F two quick Next taps advance exactly two steps');
 await tap('#trace-previous');await tap('#trace-previous');
 assert(await p.locator('#computation-tutorial').getAttribute('data-step')==='original','F two quick Previous taps return exactly two steps');
 for(let i=0;i<4;i++){await tap('#trace-next');await tap('#trace-previous');}
 assert(await p.evaluate(()=>visualViewport.scale)===1,'F touch interaction did not change viewport scale');
 assert(await p.evaluate(()=>performance.timeOrigin)===time,'F no reload during repeated taps');
 assert(await p.locator('#computation-tutorial').getAttribute('data-run-id')===run,'F no result reset during repeated taps');
 const controls=await p.evaluate(()=>({actions:[...document.querySelectorAll('#trace-steps button,#trace-next,#trace-previous,#trace-top')].map(b=>getComputedStyle(b).touchAction),targets:[...document.querySelectorAll('#trace-steps button,#trace-next,#trace-previous')].map(b=>b.getBoundingClientRect().height),meta:document.querySelector('meta[name="viewport"]').content}));
 assert(controls.actions.every(x=>x==='manipulation')&&Math.min(...controls.targets)>=44,'navigation uses manipulation and at least 44px touch targets');
 assert(!controls.meta.includes('user-scalable=no')&&!controls.meta.includes('maximum-scale'),'pinch zoom remains allowed by viewport metadata');
 await p.locator('button[data-step="features"]').tap();await p.locator('[data-feature="edges"]').tap();
 await p.locator('#trace-next').focus();await p.keyboard.press('Enter');assert(await p.locator('#computation-tutorial').getAttribute('data-step')==='density','keyboard Enter navigation retained');
 await p.locator('#trace-math summary').tap();
 await p.evaluate(()=>window.scrollTo({top:document.querySelector('#trace-heading').getBoundingClientRect().top+scrollY-175,behavior:'instant'}));
 await p.screenshot({path:'output/playwright/tutorial-recovery/mobile-touch-390.png'});
 return {checks,controls,run,scale:await p.evaluate(()=>visualViewport.scale),engine:'Chromium touch/mobile emulation; no physical iPhone'};
 }finally{await context.close();}
}
