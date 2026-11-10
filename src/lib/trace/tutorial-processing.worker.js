import { inspectTrace } from './sampling-inspection.js';
import { placementEvidence } from './placement-evidence.js';
import { measurementPixels,chancePixels } from './display-raster.js';
import { uniqueBufferBytes } from './resources.js';
let fields=null;
self.onmessage=({data})=>{try{
 if(data.method==='inspect'){
  const t=data.trace,prepared=t.tutorialInspection,analysis=prepared?.inspection??inspectTrace(t),evidence=prepared?.evidence??placementEvidence(t,analysis.sampling);
  fields={key:data.key,source:{width:t.source.width,height:t.source.height},full:{width:t.final.width,height:t.final.height},features:t.features,density:t.density,probabilities:analysis.sampling.probabilities};
  self.postMessage({id:data.id,value:{analysis,evidence,fieldBytes:uniqueBufferBytes(fields)}});
 }else{
  if(fields?.key!==data.key)throw new DOMException('Obsolete analysis frame','AbortError');
  const values=data.step==='features'?fields.features[data.feature]:data.step==='density'?fields.density:fields.probabilities;
  const rgba=data.step==='features'?measurementPixels(values,fields.source,fields.full,data.crop,data.width,data.height):chancePixels(values,fields.source,fields.full,data.crop,data.width,data.height);
  self.postMessage({id:data.id,value:rgba},[rgba.buffer]);
 }
}catch(error){self.postMessage({id:data.id,error:{name:error.name,message:error.message}});}};
