import { indexedDBBackend } from '../lib/trace/checkpoint-store.js';
import { validRecord, snapshotBytes } from '../lib/trace/recovery-record.js';
import { loadDisplaySource } from '../lib/trace/display-photo.js';
import { publishTrace, loadSavedTrace, flushCheckpoint, registerExperimentalCheckpointStore } from '../lib/trace/session.js';
import { resultView } from '../lib/trace/exhibition-view.js';
import { createDisplayAssets } from '../lib/trace/display-assets.js';
import { experimentalStore } from './checkpoint-client.js';
import { analysisDimensions } from '../lib/trace/resolution-provenance.js';
export function installFeatureResolutionLab() {
  registerExperimentalCheckpointStore(experimentalStore());
  const $=id=>document.getElementById(`experiment-${id}`),runs=new Map(),worker=new Worker(new URL('./feature-resolution.worker.js',import.meta.url),{type:'module'});
  let baseline=null,inputChecksum='',image=null,original=null,roi=null,id=0,active=null,stamp=0;
  const jobs=new Map();
  worker.onmessage=({data})=>{const job=jobs.get(data.id);if(!job)return;jobs.delete(data.id);data.error?job.reject(Error(data.error)):job.resolve(data);};
  worker.onerror=error=>{for(const job of jobs.values())job.reject(Error(error.message));jobs.clear();};
  const busy=value=>{for(const name of ['run','compare','target'])$(name).disabled=value;};
  async function compute(target) {
    if(runs.has(target))return runs.get(target);
    const start=performance.now(),size=analysisDimensions(image.naturalWidth,image.naturalHeight,target),source=document.createElement('canvas');
    source.width=size.width;source.height=size.height;const ctx=source.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,source.width,source.height);ctx.drawImage(image,0,0,source.width,source.height);
    const rgba=ctx.getImageData(0,0,source.width,source.height).data,preprocessingMs=performance.now()-start;source.width=source.height=0;
    const jobId=++id,receive=new Promise((resolve,reject)=>jobs.set(jobId,{resolve,reject}));
    const input={mode:baseline.mode,source:{width:baseline.source.width,height:baseline.source.height,name:baseline.source.name,kind:baseline.source.kind},parameters:baseline.parameters,style:baseline.style,selection:baseline.selection,workspace:baseline.workspace};
    worker.postMessage({id:jobId,rgba,width:size.width,height:size.height,input,target,nativeSize:[image.naturalWidth,image.naturalHeight],original,roi,inputChecksum},[rgba.buffer]);
    const result=await receive;result.time.preprocessingMs=preprocessingMs;result.time.roundTripMs=performance.now()-start;result.bytes=snapshotBytes(result.trace);runs.set(target,result);return result;
  }
  async function activate(target) {
    const activationStart=performance.now();
    $('status').textContent=`Preparing the ${target}px experimental run…`;
    const result=await compute(target);active=target;stamp=Math.max(Date.now(),stamp+1,result.trace.capturedAt);
    const t={...result.trace,capturedAt:stamp},presentationStart=performance.now();publishTrace(t);
    const c=$('lens');c.width=t.final.width;c.height=t.final.height;c.getContext('2d').putImageData(new ImageData(t.final.rgba.slice(),c.width,c.height),0,0);
    $('target').value=String(target);$('caption').textContent=`Experimental Lens result · ${t.source.width} × ${t.source.height} actual measurements · its own points, geometry and final pixels`;
    $('status').textContent=`Showing the ${target}px experiment. Normal Lens data is unchanged.`;
    const presentationMs=performance.now()-presentationStart,persistStart=performance.now();await flushCheckpoint();
    result.lastActivation={presentationMs,persistenceMs:performance.now()-persistStart,totalMs:performance.now()-activationStart};
    result.firstActivation??={...result.lastActivation};
    $('metrics').textContent=JSON.stringify({analysis:t.analysis,time:result.time,activation:result.lastActivation,snapshotBytes:result.bytes},null,2);
  }
  const showError=error=>{$('status').textContent=error.message;};
  $('run').onclick=async()=>{busy(true);try{await activate(Number($('target').value));}catch(error){showError(error);}finally{busy(false);}};
  $('theme').onclick=()=>{const dark=document.documentElement.dataset.theme!=='dark';document.documentElement.dataset.theme=dark?'dark':'light';$('theme').textContent=dark?'Light theme':'Dark theme';};
  function drawFigure(rows) {
    const cellW=360,cellH=Math.round(cellW*roi.height/roi.width),gap=20,heading=44,footer=62,canvas=document.createElement('canvas');
    canvas.width=4*cellW+5*gap;canvas.height=heading+rows.length*(cellH+heading)+footer;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#102433';ctx.font='bold 18px sans-serif';
    const headers=['Native source crop',...['220','440','660'].map(n=>{const t=runs.get(Number(n)).trace;return `${t.source.width} × ${t.source.height} analysis`;})];headers.forEach((text,i)=>ctx.fillText(text,gap+i*(cellW+gap),28));
    const assets=createDisplayAssets();
    try { for(let row=0;row<rows.length;row++){
      const [step,feature,label]=rows[row],top=heading+row*(cellH+heading);ctx.fillStyle='#102433';ctx.font='bold 16px sans-serif';ctx.fillText(label,gap,top+20);
      const y=top+30;ctx.drawImage(image,roi.x/baseline.final.width*image.naturalWidth,roi.y/baseline.final.height*image.naturalHeight,roi.width/baseline.final.width*image.naturalWidth,roi.height/baseline.final.height*image.naturalHeight,gap,y,cellW,cellH);
      for(let i=0;i<3;i++) { const t=runs.get([220,440,660][i]).trace,c=document.createElement('canvas');assets.draw(c,t,step,feature,{},resultView(t),{cssWidth:cellW,pixelRatio:1});ctx.drawImage(c,gap+(i+1)*(cellW+gap),y,cellW,cellH);c.width=c.height=0; }
    }} finally{assets.dispose();}
    ctx.fillStyle='#102433';ctx.font='14px sans-serif';ctx.fillText('Same source / ROI / display size. Light: fixed [0,1]. Edges and Chances: existing per-run maximum normalization.',gap,canvas.height-28);
    return canvas;
  }
  async function figures() {
    busy(true);try{
      for(const n of [220,440,660]){$('status').textContent=`Computing the ${n}px comparison…`;await compute(n);}
      const rows=[['features','luminance','Light'],['features','edges','Edges'],['probability','luminance','Chances']],links=$('figure-links');
      for(const a of links.querySelectorAll('a'))URL.revokeObjectURL(a.href);links.replaceChildren();
      for(const [key,subset]of [['light',[rows[0]]],['edges',[rows[1]]],['chances',[rows[2]]],['combined',rows]]){
        const c=drawFigure(subset),url=URL.createObjectURL(await new Promise(resolve=>c.toBlob(resolve,'image/png'))),a=document.createElement('a');a.href=url;a.download=`feature-resolution-${key}.png`;a.textContent=`Download ${key} comparison`;links.append(a);
        if(key==='combined'){const shown=$('combined');shown.width=c.width;shown.height=c.height;shown.getContext('2d').drawImage(c,0,0);}c.width=c.height=0;
      }
      $('figures').hidden=false;$('status').textContent='Comparisons are ready. Each column comes from its own complete experimental Lens run.';
    }catch(error){showError(error);}finally{busy(false);}
  }
  $('compare').onclick=figures;
  // Development-only evidence API. No experiment code is included in production.
  window.__featureResolutionLab={runs,compute,activate,figures,get baseline(){return baseline;},get roi(){return roi;},get active(){return active;}};
  async function start() {
    busy(true);try{
      const record=await indexedDBBackend().read();if(!validRecord(record))throw Error('Create and save a normal Lens result first, then open this lab in the same browser.');
      baseline=record.trace;inputChecksum=record.checksum;roi={...resultView(baseline).focus};image=await loadDisplaySource(baseline);
      if(!image)throw Error('The original source is unavailable or no longer matches the saved Lens input. Reopen the original in normal Lens before experimenting.');
      const c=document.createElement('canvas');c.width=baseline.final.width;c.height=baseline.final.height;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height);original={width:c.width,height:c.height,rgba:ctx.getImageData(0,0,c.width,c.height).data};c.width=c.height=0;
      const saved=await loadSavedTrace();if(saved?.analysis?.inputChecksum===inputChecksum){runs.set(saved.analysis.target,{trace:saved,time:{restored:true},bytes:snapshotBytes(saved)});stamp=saved.capturedAt;await activate(saved.analysis.target);}else await activate(220);
    }catch(error){showError(error);}finally{busy(false);}
  }
  window.addEventListener('pagehide',()=>{worker.terminate();runs.clear();for(const a of $('figure-links').querySelectorAll('a'))URL.revokeObjectURL(a.href);},{once:true});
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
  void start();
}
