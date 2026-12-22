import {describe,it,expect,vi,afterEach} from 'vitest';
import {fixture,paths} from '../../../docs/qa/full-audit/fixtures.mjs';
import {tutorialSteps,siteToOutput,outputToWorkingIndex} from './steps.js';
import {stepMath,mathText,inspectionCopy,contentFacts} from './education.js';
import {stepPresentation} from './presentation.js';
import {inspectTrace,effectiveProbabilities} from './sampling-inspection.js';
import {resultView,sitePopulation,frameForStep} from './exhibition-view.js';
import {recordedTriangleCount,recordedTriangleOffsets} from './geometry-inspection.js';
import {drawTrace} from './visuals.js';
import {srgbToLinear,nearestInside,createMosaic} from '../voronoi/index.js';
import {readFileSync} from 'node:fs';
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
const forbidden=/row-major|pixel buffer|active prefix|Realization |Source image UUID|Frame run-|\/src\/|file:\/\//i;
describe('all educational execution paths',()=>{
 it.each(paths().map(config=>[JSON.stringify(config),config]))('ties public claims and formulas to the real engine: %s',(_,config)=>{
  const {t}=fixture(config),before=structuredClone(t),analysis=inspectTrace(t),view=resultView(t),population=sitePopulation(t,view);
  const random=vi.spyOn(Math,'random').mockImplementation(()=>{throw Error('Tutorial sampled');});
  for(const step of tutorialSteps(t)){
   const math=stepMath(t,step.id),p=stepPresentation(step,t),copy=inspectionCopy(t,step.id,{analysis,view,population});
   const text=[step.title,step.text,step.detail,p.insight,p.value,mathText(math),copy.note,copy.caption,copy.focus].join(' ');
   expect(text).not.toMatch(forbidden);for(const secret of [t.runId,t.frameId,t.realizationId,t.source.id,t.selection?.id].filter(Boolean))expect(text).not.toContain(secret);
   expect(math.what.length).toBeGreaterThan(15);expect(math.how.length).toBeGreaterThan(0);expect(math.why.length).toBeGreaterThan(0);
   expect(frameForStep(view,step.id)).toBe(['original','final'].includes(step.id)?view.full:view.focus);
   if(step.id==='sites'){expect(step.text).toContain(`${t.parameters.activeSeedCount} points that made your mosaic`);expect(mathText(math)).toContain(`began as ${t.sampledSites.x.length} points`);}
  }
  expect(tutorialSteps(t).some(s=>s.id==='lloyd')).toBe(config.motion==='lloyd');expect(tutorialSteps(t).some(s=>s.id==='delaunay')).toBe(recordedTriangleCount(t)>0);expect(tutorialSteps(t).some(s=>s.id==='mask')).toBe(config.mode==='sam');
  expect(t).toEqual(before);expect(random).not.toHaveBeenCalled();
 });
});
it('the luminance and density formulas agree with the actual recorded values and applied parameters',()=>{
 for(const weights of [[1,0],[0,1],[.37,.63],[0,0]]){
  const {t}=fixture({mode:'sam',weights});const math=stepMath(t,'features'),density=stepMath(t,'probability');
  expect(math.equations).toContain('L = 0.2126 Rₗ + 0.7152 Gₗ + 0.0722 Bₗ');expect(density.how.join(' ')).toContain(`wᵦ = ${weights[0]} and wₑ = ${weights[1]}`);
  for(let i=0;i<t.density.length;i++){
   const a=t.source.rgba,o=i*4,L=.2126*srgbToLinear(a[o])+.7152*srgbToLinear(a[o+1])+.0722*srgbToLinear(a[o+2]);expect(t.features.luminance[i]).toBeCloseTo(L,7);
   const expected=t.selection.mask[i]?Math.max(1e-6,weights[0]*(1-t.features.luminance[i])+weights[1]*t.features.edges[i]):0;expect(t.density[i]).toBe(Math.fround(expected));
  }
  const p=effectiveProbabilities(t.cdf);expect(p.reduce((a,b)=>a+b,0)).toBeCloseTo(1,12);for(let i=0;i<p.length;i++)expect(p[i]).toBe((i===p.length-1?1:Math.min(1,t.cdf[i]))-(i?Math.min(1,t.cdf[i-1]):0));
  expect(density.equations[1]).toMatch(/^Ideal model:/);expect(density.why.join(' ')).toContain('rounding');
 }
});
it.each(['mosaic','glass','tiles','honeycomb','lowpoly'])('source color and %s transformations agree with the real channel math',style=>{
 const {t}=fixture({style,motion:'lloyd'}),s=t.style.effective??{},math=stepMath(t,'colors'),text=mathText(math);
 for(let k=0;k<t.parameters.activeSeedCount;k++){
  const x=Math.min(t.source.width-1,Math.max(0,Math.floor(t.sites.x[k]))),y=Math.min(t.source.height-1,Math.max(0,Math.floor(t.sites.y[k]))),offset=(y*t.source.width+x)*4;
  const source=[...t.source.rgba.slice(offset,offset+3)];expect([...t.colors.source.slice(k*3,k*3+3)]).toEqual(source);
  const l=.299*source[0]+.587*source[1]+.114*source[2];let c=source;
  if(s.ramp){const f=Math.min(s.ramp.length-1,Math.max(0,l/255*(s.ramp.length-1))),i=Math.min(s.ramp.length-2,Math.floor(f)),u=f-i;c=c.map((_,j)=>s.ramp[i][j]+(s.ramp[i+1][j]-s.ramp[i][j])*u);expect(text).toContain('0.299');}
  if(s.saturate){c=c.map(v=>l+(v-l)*s.saturate);expect(text).toContain(`Saturation ${s.saturate}`);}
  if(s.jitter){const j=((Math.imul(k+1,2654435761)>>>0)/4294967296*2-1)*s.jitter;c=c.map(v=>v+j);expect(text).toContain(`J = ${s.jitter}`);}
  c=c.map(v=>Math.min(255,Math.max(0,Math.round(v))));expect([...t.colors.styled.slice(k*3,k*3+3)]).toEqual(c);
 }
 expect(text.includes('linear-light values')).toBe(!!(s.saturate||s.ramp));expect(text.includes('final style adds borders')).toBe(!!s.edges);
});
it('nearest-point explanations match an exhaustive Euclidean check of the actual output labels',()=>{
 for(const motion of ['none','grow','lloyd']){
  const {t}=fixture({mode:'sam',style:'lowpoly',motion});
  for(let y=0;y<t.final.height;y++)for(let x=0;x<t.final.width;x++){
   const label=t.geometry.labels[y*t.final.width+x],i=outputToWorkingIndex(x,y,t);if(!t.selection.mask[i]){expect(label).toBe(-1);continue;}
   const wx=(x+.5)*t.source.width/t.final.width,wy=(y+.5)*t.source.height/t.final.height,d=k=>(t.sites.x[k]-wx)**2+(t.sites.y[k]-wy)**2;
   expect(d(label)).toBe(Math.min(...Array.from({length:t.parameters.activeSeedCount},(_,k)=>d(k))));
  }
 }
});
it.each([['mosaic','density'],['honeycomb','even']])('Lloyd destinations in %s are actual %s integer-grid averages, and the text says so',(style,weighting)=>{
 const {t}=fixture({style,motion:'lloyd'}),weighted=weighting==='density',move=t.relaxation.iterations[0],N=t.parameters.activeSeedCount,sums=Array.from({length:N},()=>[0,0,0]);
 for(let y=0;y<t.source.height;y++)for(let x=0;x<t.source.width;x++){
  let owner=0,d=Infinity;for(let k=0;k<N;k++){const q=(move.beforeX[k]-x)**2+(move.beforeY[k]-y)**2;if(q<d){d=q;owner=k;}}
  const w=weighted?t.density[y*t.source.width+x]:1;sums[owner][0]+=w*x;sums[owner][1]+=w*y;sums[owner][2]+=w;
 }
 for(let k=0;k<N;k++){const [x,y,n]=sums[k];expect(move.targetX[k]).toBe(n?Math.fround(x/n):move.beforeX[k]);expect(move.targetY[k]).toBe(n?Math.fround(y/n):move.beforeY[k]);}
 expect(move.weighting).toBe(weighting);
 const math=mathText(stepMath(t,'lloyd'));
 expect(math.includes('not weighted by the sampling density')).toBe(!weighted);expect(math.includes('weighted by the sampling density, so')).toBe(weighted);expect(math.includes('Σρx / Σρ')).toBe(weighted);
 const words=allWords(t);expect(words.includes('spread more evenly')).toBe(!weighted);expect(words.includes('more softly than')).toBe(weighted);
});
const allWords=t=>tutorialSteps(t).flatMap(step=>{const p=stepPresentation(step,t);return [step.text,step.detail,p.insight,p.value];}).join(' ');
it('explains a result saved before density weighting as even, and a later weighted move as a mix',()=>{
 const {t}=fixture({motion:'lloyd'});delete t.relaxation.iterations[0].weighting;const words=allWords(t);
 expect(words).toContain('not weighted by the sampling density');expect(words).toContain('spread more evenly');expect(words).not.toMatch(/more softly|Σρ|more weight where/);
 t.relaxation.iterations.push({...structuredClone(t.relaxation.iterations[0]),iteration:2,weighting:'density'});t.relaxation.count=2;const mixed=allWords(t);
 expect(mixed).toContain('Some moves used the unweighted middle');expect(mixed).toContain('Some of those moves leaned');expect(mixed).toContain('Σρx / Σρ');
});
it('says a weighted average is the plain one when every place has the same density',()=>{
 const {t}=fixture({weights:[0,0],motion:'lloyd'}),words=allWords(t);
 expect(words).toContain('this weighted average equals the plain one');expect(words).not.toMatch(/more softly|count for more/);
});
it('qualifies the bounded first-ring mask correction instead of calling it an exact nearest projection',()=>{
 const mask=new Uint8Array(25);mask[1*5+1]=1;mask[3*5+3]=1;expect(nearestInside(mask,5,5,2.9,2.9)).toEqual([1.5,1.5]);expect(Math.hypot(3.5-2.9,3.5-2.9)).toBeLessThan(Math.hypot(1.5-2.9,1.5-2.9));
 const {t}=fixture({mode:'sam',motion:'lloyd'});expect(mathText(stepMath(t,'lloyd'))).toContain('bounded and can fail');
});
it('omits zero-area recorded triangles and renders connections over the exact colored result',()=>{
 const {t}=fixture({style:'lowpoly'}),copy=structuredClone(t);copy.geometry.triangles=new Int32Array([0,1,2]);copy.geometry.trianglePoints=new Float64Array([0,0,1,1,2,2]);expect(recordedTriangleCount(copy)).toBe(0);expect(tutorialSteps(copy).some(s=>s.id==='delaunay')).toBe(false);
 const frames=[],moves=[],ctx={putImageData:f=>frames.push(f),beginPath(){},closePath(){},moveTo:(...a)=>moves.push(a),lineTo(){},stroke(){},fill(){},arc(){}};
 vi.stubGlobal('ImageData',class{constructor(data,width,height){Object.assign(this,{data,width,height});}});vi.stubGlobal('getComputedStyle',()=>({getPropertyValue:()=> '#123456'}));drawTrace({getContext:()=>ctx},t,'delaunay');expect(frames.at(-1).data).toEqual(t.final.rgba);expect(moves.length).toBe(recordedTriangleOffsets(t).length);
});
it('empty masks describe no fill while preserving optional markers; fresh parameters do not leave stale copy',()=>{
 const a=fixture({mode:'sam',selection:'none'}).t;a.overlays={points:true,prompts:[]};expect(tutorialSteps(a).filter(s=>['mask','probability','ownership','colors'].includes(s.id)).map(s=>s.text).join(' ')).not.toContain('photo stays unchanged');expect(mathText(stepMath(a,'final'))).toContain('point dots');expect(a.density.every(v=>v===1)).toBe(true);
 const b=fixture({weights:[.15,.85],N:71}).t,c=fixture({weights:[.9,0],N:113}).t;expect(mathText(stepMath(b,'probability'))).toContain('wᵦ = 0.15 and wₑ = 0.85');expect(mathText(stepMath(c,'probability'))).toContain('wᵦ = 0.9 and wₑ = 0');expect(tutorialSteps(c).find(s=>s.id==='sites').text).toContain('113');expect(tutorialSteps(b).find(s=>s.id==='sites').text).toContain('71');
});
it('keeps internal diagnostics out of visitor markup and gates the developer trace handle',()=>{
 const html=readFileSync(new URL('../../components/tutorial/ComputationTutorial.astro',import.meta.url),'utf8'),client=readFileSync(new URL('./tutorial-client.js',import.meta.url),'utf8');
 expect(html).not.toContain('trace-provenance');expect(html).not.toContain('trace-population-detail');expect(html).not.toContain('Row-major');expect(html).toContain('What happens?');expect(html).toContain('How does the math work?');expect(html).toContain('Why does this matter for my image?');expect(client).toContain('if(import.meta.env.DEV)');expect(client).toContain('root.__voroLensDiagnostics');
});

it('saturation does not promise a visible change when the actual input colors are achromatic',()=>{
 const {t}=fixture({style:'glass',flat:true});expect(t.colors.styled).toEqual(t.colors.source);expect(tutorialSteps(t).find(s=>s.id==='colors').text).not.toMatch(/more vivid|brighter/);
 const analysis=inspectTrace(t),view=resultView(t);expect(analysis.colors).toHaveLength(1);expect(inspectionCopy(t,'colors',{analysis,view,population:sitePopulation(t,view)}).note).toContain('same in this picture');
});
