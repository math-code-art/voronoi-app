// Presentation only. All rectangles use output-pixel boundaries; no cropped computation.
const cache=new WeakMap();
export function resultView(t){
  if(cache.has(t))return cache.get(t);
  const full=Object.freeze({x:0,y:0,width:t.final.width,height:t.final.height});
  const mask=t.mode==='sam'?t.selection?.mask:null,{width:W,height:H}=t.source;
  let minX=W,minY=H,maxX=-1,maxY=-1,pixels=0,path='';
  if(mask)for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(mask[y*W+x]){pixels++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
  let focus=full,bounds=null;
  if(pixels){
    bounds=Object.freeze({x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1});
    const px=Math.max(3,bounds.width*.12),py=Math.max(3,bounds.height*.12),sx=full.width/W,sy=full.height/H;
    const x=Math.max(0,Math.floor((minX-px)*sx)),y=Math.max(0,Math.floor((minY-py)*sy));
    const right=Math.min(full.width,Math.ceil((maxX+1+px)*sx)),bottom=Math.min(full.height,Math.ceil((maxY+1+py)*sy));
    focus=x===0&&y===0&&right===full.width&&bottom===full.height?full:Object.freeze({x,y,width:right-x,height:bottom-y});
    const num=n=>Number(n.toFixed(3));
    for(let yy=minY;yy<=maxY;yy++)for(let xx=minX;xx<=maxX;xx++)if(mask[yy*W+xx]){
      const x0=num(xx*sx),x1=num((xx+1)*sx),y0=num(yy*sy),y1=num((yy+1)*sy);
      if(!yy||!mask[(yy-1)*W+xx])path+=`M${x0} ${y0}H${x1}`;
      if(yy===H-1||!mask[(yy+1)*W+xx])path+=`M${x0} ${y1}H${x1}`;
      if(!xx||!mask[yy*W+xx-1])path+=`M${x0} ${y0}V${y1}`;
      if(xx===W-1||!mask[yy*W+xx+1])path+=`M${x1} ${y0}V${y1}`;
    }
  }
  // The dev experiment holds the canonical baseline ROI fixed across grids.
  if(t.analysis?.kind==='feature-resolution'&&t.analysis.roi)focus=Object.freeze({...t.analysis.roi});
  if(t.computationResolution?.roi)focus=Object.freeze({...t.computationResolution.roi});
  const view=Object.freeze({full,focus,maskBounds:bounds,maskPixels:pixels,outline:path,hasSelection:pixels>0});cache.set(t,view);return view;
}
export function frameForStep(view,step){return ['original','final'].includes(step)?view.full:view.focus;}
export function workingToView(t,frame,x,y){return [x*t.final.width/t.source.width-frame.x,y*t.final.height/t.source.height-frame.y];}
export function sitePopulation(t,view=resultView(t)){
  const a=t.sampledSites,b=t.sites,n=t.parameters.activeSeedCount,{width:W,height:H}=t.source,mask=t.selection?.mask;
  const inside=(x,y)=>!!mask&&x>=0&&y>=0&&x<W&&y<H&&!!mask[Math.floor(y)*W+Math.floor(x)];
  const visible=(x,y)=>{const [u,v]=workingToView(t,view.focus,x,y);return u>=0&&v>=0&&u<view.focus.width&&v<view.focus.height;};
  let sampledInside=0,activeInside=0,sampledVisible=0,activeVisible=0,moved=0;
  if(a)for(let i=0;i<a.x.length;i++){sampledInside+=inside(a.x[i],a.y[i]);sampledVisible+=visible(a.x[i],a.y[i]);}
  for(let i=0;i<n;i++){activeInside+=inside(b.x[i],b.y[i]);activeVisible+=visible(b.x[i],b.y[i]);if(a&&(a.x[i]!==b.x[i]||a.y[i]!==b.y[i]))moved++;}
  return {sampled:a?.x.length??null,requested:t.parameters.seedCount,active:n,inactive:a?Math.max(0,a.x.length-n):null,sampledInside:mask&&a?sampledInside:null,activeInside:mask?activeInside:null,sampledVisible:a?sampledVisible:null,activeVisible,moved,activation:'array-prefix',cause:n<t.parameters.seedCount?(t.animation.kind==='grow'?'grow':'recorded-prefix'):'all-active'};
}
// Alias an older saved Density stage to the merged chances stage.
export const resolveStepId=id=>id==='density'?'probability':id;
