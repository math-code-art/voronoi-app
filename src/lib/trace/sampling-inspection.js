// Read-only diagnostics of a captured realization. No RNG, engine calls or changed artifacts.
const cache = new WeakMap();
const different = (a,b) => !a || !b || a.length !== b.length || a.some((v,i)=>v!==b[i]);
const median = values => {const a=[...values].sort((x,y)=>x-y),m=a.length>>1;return a.length?(a.length%2?a[m]:(a[m-1]+a[m])/2):0;};

// Continuous-uniform thresholds and the actual binary-search bounds. The final
// pixel also receives any tiny tail above the last stored Float32 CDF value.
// Exact r=0 on a zero prefix is a separate finite-RNG endpoint caveat, not mass.
export function effectiveProbabilities(cdf) {
  const p=new Float64Array(cdf.length);let previous=0;
  for(let i=0;i<p.length;i++){const end=i===p.length-1?1:Math.min(1,Math.max(0,cdf[i]));p[i]=end-previous;previous=end;}
  return p;
}
export function siteMovement(t) {
  const a=t.sampledSites,b=t.sites,n=t.parameters.activeSeedCount;
  if(!a)return {available:false,moved:0,countDifferent:false};
  const count=Math.min(a.x.length,n),working=[],output=[];let moved=0;
  for(let i=0;i<count;i++){
    const dx=b.x[i]-a.x[i],dy=b.y[i]-a.y[i];
    working.push(Math.hypot(dx,dy));output.push(Math.hypot(dx*t.final.width/t.source.width,dy*t.final.height/t.source.height));
    if(dx!==0||dy!==0)moved++;
  }
  const summarize=a=>({mean:a.reduce((x,y)=>x+y,0)/(a.length||1),median:median(a),max:a.reduce((x,y)=>Math.max(x,y),0)});
  return {available:true,moved,compared:count,countDifferent:a.x.length!==n,working:summarize(working),output:summarize(output)};
}
// Which average a recorded move used. Moves saved before density weighting have no field: those were even.
export const moveWeighting=move=>move?.weighting==='density'?'density':'even';
export const shownMove=t=>t.relaxation.pending||t.relaxation.iterations?.at(-1)||null;
// How the recorded moves, taken together, treated the density: 'density', 'even', or 'mixed' when an
// older saved result was relaxed again. Equal density everywhere is the plain average, so that is 'even'.
export function relaxationStyle(t){
  const moves=[...(t.relaxation.iterations??[]),...(t.relaxation.pending?[t.relaxation.pending]:[])];
  const kinds=new Set(moves.map(moveWeighting)),positive=t.density.find(v=>v>0);
  if(!kinds.has('density')||t.density.every(v=>v===0||v===positive))return 'even';
  return kinds.size>1?'mixed':'density';
}
// Points-step views: 'lens' = the current Lens points (as Show points draws them),
// 'start' = the first draw with lines to where each point is now. Older saved
// names stay readable: 'rendered' was the current points; 'sampled'/'chosen'/'combined'
// all showed the first draw.
export const SITES_VIEWS=['lens','start'];
export function resolveSitesView(view){
  if(view==='rendered')return 'lens';
  if(['sampled','chosen','combined'].includes(view))return 'start';
  return SITES_VIEWS.includes(view)?view:null;
}
export function inspectionOptions(t) {
  const movement=siteMovement(t),featuresDifferent=different(t.features.luminance,t.features.edges);
  let changedColors=0,maxColorDifference=0,visibleChangedColors=0;
  const changed=new Uint8Array(t.parameters.activeSeedCount),seen=new Uint8Array(changed.length);
  for(let i=0;i<changed.length;i++)for(let channel=0;channel<3;channel++){
    const d=Math.abs(t.colors.source[i*3+channel]-t.colors.styled[i*3+channel]);
    maxColorDifference=Math.max(maxColorDifference,d);if(d)changed[i]=1;
  }
  for(const v of changed)changedColors+=v;
  if(changedColors)for(const k of t.geometry.labels)if(k>=0&&changed[k]&&!seen[k]){seen[k]=1;visibleChangedColors++;}
  return {
    features:featuresDifferent?['luminance','edges']:['luminance'],
    // The Lens points come first. "Where they started" is offered only when motion moved them.
    sites:movement.available&&movement.moved?['lens','start']:['lens'],
    colors:visibleChangedColors?['styled','source']:['source'],
    movement,changedColors,visibleChangedColors,maxColorDifference,featuresDifferent,
    maxFeatureDifference:t.features.luminance.reduce((max,v,i)=>Math.max(max,Math.abs(v-t.features.edges[i])),0),
  };
}
const pixelOf=(x,y,w,h)=>Math.min(h-1,Math.max(0,Math.floor(y)))*w+Math.min(w-1,Math.max(0,Math.floor(x)));
function quarter(values,p,points,w,h){
  const indices=Array.from(values,(_,i)=>i).sort((a,b)=>values[b]-values[a]||a-b),selected=new Uint8Array(values.length),size=Math.ceil(values.length/4);let mass=0,observed=0;
  for(let k=0;k<size;k++){selected[indices[k]]=1;mass+=p[indices[k]];}
  if(points)for(let k=0;k<points.x.length;k++)observed+=selected[pixelOf(points.x[k],points.y[k],w,h)];
  return {pixels:size,area:size/values.length,mass,expected:points?mass*points.x.length:null,observed:points?observed:null};
}
export function samplingDistribution(t) {
  const {width:w,height:h}=t.source,p=effectiveProbabilities(t.cdf),points=t.sampledSites,n=points?.x.length??t.parameters.seedCount;
  const bins=Array.from({length:16},(_,i)=>({row:i>>2,column:i%4,mass:0,observed:points?0:null,area:1/16}));
  // Integrate each pixel's probability over equal-area bins using the sampler's
  // uniform subpixel jitter. This avoids treating uneven integer bins as equal area.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const mass=p[y*w+x];if(!mass)continue;
    const x0=Math.min(3,Math.floor(x*4/w)),x1=Math.min(3,Math.floor((x+1)*4/w));
    const y0=Math.min(3,Math.floor(y*4/h)),y1=Math.min(3,Math.floor((y+1)*4/h));
    for(let by=y0;by<=y1;by++)for(let bx=x0;bx<=x1;bx++){
      const overlapX=Math.max(0,Math.min(x+1,(bx+1)*w/4)-Math.max(x,bx*w/4));
      const overlapY=Math.max(0,Math.min(y+1,(by+1)*h/4)-Math.max(y,by*h/4));
      bins[by*4+bx].mass+=mass*overlapX*overlapY;
    }
  }
  let boundaryRounded=0,outsideMask=0;
  if(points)for(let k=0;k<n;k++){
    const x=points.x[k],y=points.y[k],bx=Math.min(3,Math.max(0,Math.floor(x*4/w))),by=Math.min(3,Math.max(0,Math.floor(y*4/h)));
    bins[by*4+bx].observed++;
    if(x<0||y<0||x>=w||y>=h)boundaryRounded++;
    if(t.selection?.mask&&!t.selection.mask[pixelOf(x,y,w,h)])outsideMask++;
  }
  for(const b of bins){b.expected=n*b.mass;b.densityRatio=b.mass/b.area;}
  return {probabilities:p,bins,n,hasOriginalDraw:!!points,boundaryRounded,outsideMask,cdfEnd:t.cdf.at(-1)};
}
export function samplingDiagnostics(t) {
  const distribution=samplingDistribution(t),{probabilities:p}=distribution,{width:w,height:h}=t.source,points=t.sampledSites;
  const totalDensity=t.density.reduce((a,b)=>a+b,0);
  let maxNormalizationDifference=0,collapsedPositivePixels=0;
  for(let i=0;i<p.length;i++){maxNormalizationDifference=Math.max(maxNormalizationDifference,Math.abs(p[i]-t.density[i]/totalDensity));if(t.density[i]>0&&p[i]===0)collapsedPositivePixels++;}
  const highProbability=quarter(p,p,points,w,h),edgeRich=quarter(t.features.edges,p,points,w,h),darknessRich=quarter(Float32Array.from(t.features.luminance,v=>1-v),p,points,w,h);
  return {...distribution,highProbability,edgeRich,darknessRich,maxNormalizationDifference,collapsedPositivePixels,uniformComponent:0};
}
export function inspectTrace(t){
  if(!cache.has(t))cache.set(t,{...inspectionOptions(t),sampling:samplingDiagnostics(t)});
  return cache.get(t);
}
// Straight segments connect selected *stored* CDF values, including the last one.
// This is a compact overview, not a newly computed or hypothetical random draw.
export function cdfChartPoints(cdf,limit=256){
  const values=[[0,0]],stride=Math.max(1,Math.ceil(cdf.length/limit));
  for(let i=stride-1;i<cdf.length;i+=stride)values.push([(i+1)/cdf.length,cdf[i]]);
  if(values.at(-1)[0]!==1)values.push([1,cdf.at(-1)]);
  return values;
}
