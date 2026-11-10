import { displaySize, measurementPixels, chancePixels, cellIndices, assetCache } from './display-raster.js';
import { frameForStep } from './exhibition-view.js';
import { samplingDistribution, resolveSitesView } from './sampling-inspection.js';
import { recordedTriangleOffsets } from './geometry-inspection.js';
import { resource } from './resources.js';
import { renderDiagnostic } from './diagnostics.js';
import { abortError } from './latest-task.js';
import { drawPoints, POINT_STYLE } from '../points-overlay.js';
const canvasResources=new WeakMap();
const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;canvasResources.set(c,resource('offscreen-canvas',w*h*4));return c;};
const releaseCanvas=c=>{if(!c)return;canvasResources.get(c)?.release();c.width=c.height=0;};
function sourceCanvas(frame) {
  const c = makeCanvas(frame.width, frame.height);
  try{c.getContext('2d').putImageData(new ImageData(frame.rgba instanceof Uint8ClampedArray?frame.rgba:new Uint8ClampedArray(frame.rgba), frame.width, frame.height), 0, 0);return c;}
  catch(error){releaseCanvas(c);throw error;}
}
export function cropSourceRect(source, full, crop) {
  return { x: crop.x * source.width / full.width, y: crop.y * source.height / full.height,
    width: crop.width * source.width / full.width, height: crop.height * source.height / full.height };
}
function photoBase(ctx, t, crop, photo, recorded = t.original, smooth = true) {
  const source = photo || sourceCanvas(recorded), rect = cropSourceRect({ width: photo?.naturalWidth || source.width, height: photo?.naturalHeight || source.height }, t.final, crop);
  if (photo) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }
  ctx.imageSmoothingEnabled = smooth; ctx.imageSmoothingQuality = 'high';
  try {ctx.drawImage(source, rect.x, rect.y, rect.width, rect.height, 0, 0, ctx.canvas.width, ctx.canvas.height);}
  finally {if (!photo) releaseCanvas(source);}
}
function categoricalOverlay(ctx,t,crop,step,colors){
 const {width:w,height:h}=ctx.canvas,grid=step==='mask'?t.source:t.final,{xs,rows}=cellIndices(grid,t.final,crop,w,h),image=ctx.getImageData(0,0,w,h),out=image.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=rows[y]+xs[x],o=(y*w+x)*4;
  if(step==='mask'&&t.selection?.mask[p]){out[o]=out[o]*76/255+39*179/255;out[o+1]=out[o+1]*76/255+116*179/255;out[o+2]=out[o+2]*76/255+174*179/255;}
  if(step==='colors'&&t.geometry.labels[p]>=0){const k=t.geometry.labels[p]*3;out[o]=colors[k];out[o+1]=colors[k+1];out[o+2]=colors[k+2];out[o+3]=255;}
 }ctx.putImageData(image,0,0);
}
function render(canvas, t, step, feature, inspection, view, crop, photo, pixelRatio, palette) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height, sx = w / crop.width, sy = h / crop.height;
  const map = step === 'probability' || step === 'density' || step === 'sites' && inspection.background === 'probability';
  let reconstruction = 'native source crop; one high-quality resize';
  if (step === 'features' || map) {
    const values = step === 'features' ? t.features[feature] : step === 'density' ? t.density : (inspection.analysis?.sampling ?? samplingDistribution(t)).probabilities;
    const rgba = inspection.raster ?? (step === 'features' ? measurementPixels(values, t.source, t.final, crop, w, h) : chancePixels(values, t.source, t.final, crop, w, h));
    ctx.putImageData(new ImageData(rgba, w, h), 0, 0);
    reconstruction = step === 'features' ? 'bounded cubic of recorded measurements' : 'exact recorded chance cells; global maximum';
  } else if (['final', 'delaunay', 'region'].includes(step)) {
    photoBase(ctx, t, crop, null, step === 'region' ? t.region : t.final, step !== 'region');
    reconstruction = 'recorded output crop; one resize';
  } else photoBase(ctx, t, crop, photo);
  if (step === 'mask' || step === 'colors') categoricalOverlay(ctx, t, crop, step, inspection.colors === 'source' ? t.colors.source : t.colors.styled);
  // Vector overlays are rasterized directly into the final crop at screen DPR.
  // Coordinates and topology come only from recorded sites, masks and labels.
  ctx.save(); ctx.setTransform(sx, 0, 0, sy, -crop.x * sx, -crop.y * sy);
  ctx.strokeStyle = palette.gold || '#ffd100'; ctx.lineWidth = 1.2 * pixelRatio / sx;
  if (step === 'mask' && view.outline) ctx.stroke(new Path2D(view.outline));
  if (step === 'ownership') {
    const { width: W, height: H, labels } = t.geometry;
    ctx.beginPath();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = y * W + x; if (labels[p] < 0) continue;
      if (x + 1 < W && labels[p + 1] !== labels[p]) { ctx.moveTo(x + 1, y); ctx.lineTo(x + 1, y + 1); }
      if (y + 1 < H && labels[p + W] !== labels[p]) { ctx.moveTo(x, y + 1); ctx.lineTo(x + 1, y + 1); }
    }
    ctx.stroke();
  }
  if (step === 'delaunay') {
    const { triangles, trianglePoints: points } = t.geometry; ctx.beginPath();
    for (const i of recordedTriangleOffsets(t)) { const a = triangles[i] * 2, b = triangles[i + 1] * 2, c = triangles[i + 2] * 2; ctx.moveTo(points[a], points[a + 1]); ctx.lineTo(points[b], points[b + 1]); ctx.lineTo(points[c], points[c + 1]); ctx.closePath(); }
    ctx.stroke();
  }
  if (step === 'lloyd') {
    const it = t.relaxation.pending || t.relaxation.iterations.at(-1), kx = t.final.width / t.source.width, ky = t.final.height / t.source.height;
    ctx.beginPath();
    if (it) for (let k = 0; k < it.beforeX.length; k++) { ctx.moveTo(it.beforeX[k] * kx, it.beforeY[k] * ky); ctx.lineTo(it.targetX[k] * kx, it.targetY[k] * ky); }
    ctx.stroke();
  }
  const start = step === 'sites' && resolveSitesView(inspection.sites) === 'start' && t.sampledSites;
  const draw = (sites, n, color) => drawPoints(ctx, sites.x, sites.y, n, t.final.width / t.source.width, t.final.height / t.source.height,
    { radius: POINT_STYLE.radius * pixelRatio / sx, color: color || POINT_STYLE.color });
  if (start) {
    const a = t.sampledSites, kx = t.final.width / t.source.width, ky = t.final.height / t.source.height; ctx.beginPath();
    for (let k = 0; k < Math.min(t.parameters.activeSeedCount, a.x.length); k++) { ctx.moveTo(a.x[k] * kx, a.y[k] * ky); ctx.lineTo(t.sites.x[k] * kx, t.sites.y[k] * ky); }
    ctx.stroke(); draw(a, a.x.length, 'rgba(255,255,255,0.8)');
  }
  if (['sites', 'ownership', 'lloyd'].includes(step)) draw(t.sites, t.parameters.activeSeedCount);
  if (step === 'delaunay') {
    const pts = t.geometry.trianglePoints, n = t.parameters.activeSeedCount;
    const xs = new Float64Array(n), ys = new Float64Array(n);
    for (let i = 0; i < n; i++) { xs[i] = pts[i * 2]; ys[i] = pts[i * 2 + 1]; }
    drawPoints(ctx, xs, ys, n, 1, 1, { radius: POINT_STYLE.radius * pixelRatio / sx });
  }
  ctx.restore();
  const photographic = !map && step !== 'features' && !['final', 'region', 'delaunay'].includes(step);
  return { reconstruction, source: photographic && photo ? 'original' : 'recorded', sourceSize: photographic && photo ? [photo.naturalWidth, photo.naturalHeight] : step === 'features' || map ? [t.source.width, t.source.height] : [t.final.width, t.final.height], crop: [crop.x, crop.y, crop.width, crop.height], size: [w, h] };
}
export function createDisplayAssets({maxBytes=32*1024*1024,processor}={}){
 const cache=assetCache(maxBytes);let scope='',photoFor=null,photoVersion=0,generations=0,generationMs=0,maxGenerationMs=0;
 const dependsOnPhoto=(step,inspection)=>!['features','density','probability','final','region','delaunay'].includes(step)&&!(step==='sites'&&inspection.background==='probability');
 function describe(t,step,feature,inspection,view,{photo=null,cssWidth=512,pixelRatio=1,palette}={}){
  const next=`${t.runId}:${t.frameId}:${t.source.id}:${t.selection?.id||''}`;if(scope!==next){cache.clear();scope=next;}
  if(photo!==photoFor){photoFor=photo;photoVersion++;cache.deleteWhere(e=>e.usesPhoto);}
  const crop=frameForStep(view,step),size=displaySize(crop,cssWidth,pixelRatio),usesPhoto=dependsOnPhoto(step,inspection);
  const key=JSON.stringify([scope,step,feature,inspection.sites,inspection.colors,inspection.background,crop,size,palette,usesPhoto?photoVersion:0]);
  return {key,crop,size,photo,palette:palette??{},usesPhoto,scope};
 }
 function build(t,step,feature,inspection,view,spec,raster){
  const start=performance.now(),canvas=makeCanvas(spec.size.width,spec.size.height);renderDiagnostic('image-generation-start',{step,width:canvas.width,height:canvas.height});
  try{const metadata=render(canvas,t,step,feature,{...inspection,raster},view,spec.crop,spec.photo,spec.size.pixelRatio,spec.palette),ms=performance.now()-start;generations++;generationMs+=ms;maxGenerationMs=Math.max(maxGenerationMs,ms);
   const entry={canvas,metadata,usesPhoto:spec.usesPhoto,bytes:canvas.width*canvas.height*4,release:()=>releaseCanvas(canvas)};entry.cached=cache.put(spec.key,entry);renderDiagnostic('image-generation-end',{step,ms,cacheBytes:cache.stats().bytes});return entry;
  }catch(error){releaseCanvas(canvas);throw error;}
 }
 function paint(target,entry){try{if(target.width!==entry.canvas.width)target.width=entry.canvas.width;if(target.height!==entry.canvas.height)target.height=entry.canvas.height;const ctx=target.getContext('2d');if(!ctx)throw Error('Canvas context unavailable');ctx.clearRect(0,0,target.width,target.height);ctx.drawImage(entry.canvas,0,0);target.dataset.displaySource=entry.metadata.source;target.dataset.displayAsset=JSON.stringify(entry.metadata);return entry.metadata;}finally{if(!entry.cached)entry.release();}}
 return {
  draw(target,t,step,feature,inspection,view,options={}){const style=getComputedStyle(target),spec=describe(t,step,feature,inspection,view,{...options,palette:{gold:style.getPropertyValue('--gold').trim()}}),entry=cache.get(spec.key)??build(t,step,feature,inspection,view,spec);return paint(target,entry);},
  async prepare(t,step,feature,inspection,view,options={},signal){if(signal?.aborted)throw abortError();const spec=describe(t,step,feature,inspection,view,options);let entry=cache.get(spec.key);if(entry)return entry;
   let raster;const map=['features','density','probability'].includes(step)||step==='sites'&&inspection.background==='probability';
   if(map&&processor)raster=await processor.raster(t,step,feature,spec.crop,spec.size.width,spec.size.height,signal);
   if(signal?.aborted||scope!==spec.scope)throw abortError();const token=raster?resource('raster-transfer',raster.byteLength):null;
   try{return build(t,step,feature,inspection,view,spec,raster);}finally{token?.release();}
  },
  paint,
  reduceMemory(){cache.clear();cache.resize(4*1024*1024);},
  stats:()=>({...cache.stats(),generations,generationMs,maxGenerationMs}),
  dispose(){cache.clear();photoFor=null;scope='';},
 };
}
