async(page)=>{
 const base=new URL(page.url()).origin;
 await page.goto(base+'/');await page.waitForFunction(()=>!document.querySelector('#panel-adaptive')?.inert);
 await page.locator('#tab-sam').click();await page.waitForFunction(()=>!document.querySelector('#panel-sam')?.inert);
 await page.locator('#sam-file').setInputFiles('public/samples/sam_sample2.jpg');await page.waitForFunction(()=>document.querySelector('#sam-filename')?.textContent==='sam_sample2.jpg');
 await page.waitForFunction(()=>document.querySelector('#sam-status')?.hidden,null,{timeout:90000});
 const canvas=page.locator('#sam-mos'),b=await canvas.boundingBox();await canvas.click({position:{x:b.width*.48,y:b.height*.5}});
 await page.waitForTimeout(3000);
 await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const read=()=>page.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const record=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result);});db.close();const t=record.trace;const hash=a=>{let h=2166136261;for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^b,16777619)>>>0;return h.toString(16);};return {checksum:record.checksum,run:t.runId,frame:t.frameId,mode:t.mode,source:t.source.id,selection:t.selection.kind,mask:t.selection.id,selected:t.selection.mask.reduce((a,b)=>a+b,0),prompts:t.selection.prompts.length,perObject:t.workspace.objectMasks.filter(Boolean).length,hashes:[t.selection.mask,t.sites.x,t.sites.y,t.density,t.final.rgba].map(hash)};});
 const before=await read();if(before.mode!=='sam'||before.selection!=='sam'||before.selected<1)throw new Error('real SAM region not ready '+JSON.stringify(before));
 await page.locator('button[data-step="mask"]').click();await page.setViewportSize({width:390,height:844});await page.screenshot({path:'output/playwright/tutorial-recovery/sam-mask-390.png',fullPage:true});
 await page.reload();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const after=await read();if(JSON.stringify(before)!==JSON.stringify(after))throw new Error('SAM refresh changed data');
 await page.locator('.return-link').click();await page.waitForFunction(()=>document.querySelector('#tab-sam')?.getAttribute('aria-selected')==='true'&&!document.querySelector('#panel-sam')?.inert);
 const equal=await page.evaluate(async()=>{const db=await new Promise(res=>{const r=indexedDB.open('vorolens-workspace',1);r.onsuccess=()=>res(r.result);});const t=await new Promise(res=>{const r=db.transaction('checkpoints').objectStore('checkpoints').get('current');r.onsuccess=()=>res(r.result.trace);});db.close();const c=document.querySelector('#sam-mos'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return a.every((v,i)=>v===t.final.rgba[i]);});if(!equal)throw new Error('SAM Lens final differs');
 await page.waitForTimeout(2500);await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const again=await read();if(again.frame!==before.frame||JSON.stringify(again.hashes)!==JSON.stringify(before.hashes))throw new Error('model reloaded altered saved SAM');
 await page.locator('.return-link').click();await page.waitForFunction(()=>!document.querySelector('#panel-sam')?.inert);
 await page.evaluate(()=>{const input=document.querySelector('#sam-wb');input.value='.8';input.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.getByRole('link',{name:'Tutorial',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.dataset.runId);
 const edited=await read();if(edited.mask!==before.mask||edited.source!==before.source||edited.run===before.run)throw new Error('restored SAM edit lost applied selection');
 return {scenario:'E real SAM selection, refresh, Lens restore, model reload and parameter editing',before,after,again,edited,lensFinalEqual:equal};
}
