// Offline diagnostics only. Never imported by the application.
import fs from 'node:fs';
import { computeLuminance, computeEdges, computeDensity } from '../../../src/lib/voronoi/field.js';
import { sampleSeeds } from '../../../src/lib/voronoi/sampling.js';
import { effectiveProbabilities, samplingDistribution } from '../../../src/lib/trace/sampling-inspection.js';
const raw=JSON.parse(fs.readFileSync(process.argv[2]??'output/playwright/tutorial-correspondence/reproduction.json'));
const c=raw.case,W=c.source.width,H=c.source.height,n=c.sampled.x.length,cdf=Float32Array.from(c.cdf),mask=Uint8Array.from(c.selection.mask);
const lum=new Float32Array(W*H),edge=lum.slice(),density=lum.slice(),rebuiltCDF=lum.slice();
computeLuminance(Uint8ClampedArray.from(Object.values(c.source.rgba)),W*H,lum);computeEdges(lum,W,H,edge);computeDensity(lum,edge,c.parameters.brightnessWeight,c.parameters.edgeWeight,mask,density,rebuiltCDF);
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const t={source:c.source,parameters:c.parameters,selection:{mask},cdf,sampledSites:c.sampled};
const d=samplingDistribution(t),p=effectiveProbabilities(cdf),maximum=Math.max(...p);
const counts=(sites,selected)=>sites.x.reduce((n,x,k)=>n+selected[Math.min(H-1,Math.floor(sites.y[k]))*W+Math.min(W-1,Math.floor(x))],0);
const groups={};
for(const [name,test]of Object.entries({zero:v=>v===0,blueSide:v=>v>0&&v<maximum*.5,higherSide:v=>v>=maximum*.5,selected:(_,i)=>!!mask[i]})){
 const selected=Uint8Array.from(p,(v,i)=>+test(v,i)),pixels=selected.reduce((a,b)=>a+b,0),mass=p.reduce((a,b,i)=>a+b*selected[i],0);
 groups[name]={pixels,area:pixels/p.length,mass,expected:n*mass,observed:counts(c.sampled,selected),afterMovement:counts(c.current,selected),probabilityPerPixel:pixels?mass/pixels:0};
}
const pearson=bins=>bins.reduce((s,b)=>s+(b.expected?(b.observed-b.expected)**2/b.expected:b.observed?Infinity:0),0);
let seed=82031;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const diagnostic=sampleSeeds(cdf,W,60000,rand),study=samplingDistribution({...t,sampledSites:diagnostic}),alpha=1e-6,bound=Math.sqrt(Math.log(32/alpha)/(2*60000));
const statistic=pearson(d.bins),repetitions=5000;let extreme=0;
for(let i=0;i<repetitions;i++){const bins=d.bins.map(b=>({...b,observed:0})),s=sampleSeeds(cdf,W,n,rand);for(let k=0;k<n;k++)bins[Math.min(3,Math.floor(s.y[k]*4/H))*4+Math.min(3,Math.floor(s.x[k]*4/W))].observed++;if(pearson(bins)>=statistic)extreme++;}
const report={identity:{run:c.run,frame:c.frame,realization:c.realization,source:c.source.id,mask:c.selection.id,hashes:c.hashes},rebuild:{luminance:same(lum,c.features.luminance),edges:same(edge,c.features.edges),density:same(density,c.density),cdf:same(rebuiltCDF,c.cdf)},maximum,groups,bins:d.bins,actualDraw:{n,statistic,method:'Monte Carlo Pearson statistic with the actual CDF, jitter and N=300; +1 corrected p estimate',repetitions,pValue:(extreme+1)/(repetitions+1),outsideMask:d.outsideMask},separateStudy:{seedStart:82031,n:60000,alpha,simultaneousHoeffdingBound:bound,bins:study.bins,pass:study.bins.every(b=>Math.abs(b.observed/60000-b.mass)<bound)},relaxation:c.relaxation,movement:c.movement};
fs.writeFileSync('output/playwright/tutorial-correspondence/analysis.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,bins:undefined,separateStudy:{...report.separateStudy,bins:undefined}},null,2));
