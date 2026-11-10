import { analysisDimensions } from './resolution-provenance.js';
// Resolution belongs to a new computation, never to a Tutorial viewport.
export function defaultAnalysisTarget(workerSupported = typeof Worker !== 'undefined') { return workerSupported ? 440 : 220; }
export function normalResolution(width,height,target=defaultAnalysisTarget(),reason='default') {
  if(![220,440].includes(target))throw Error('unsupported-normal-resolution');
  const grid=analysisDimensions(width,height,target);
  return {version:1,target,nativeSize:[width,height],grid:[grid.width,grid.height],reason};
}
export function validNormalResolution(t) {
  const r=t.computationResolution;if(r===undefined)return true;
  if(r?.version!==1||![220,440].includes(r.target)||!['default','user','worker-unavailable'].includes(r.reason)||!Array.isArray(r.nativeSize)||r.nativeSize.length!==2||r.grid?.length!==2)return false;
  let expected;try{expected=normalResolution(...r.nativeSize,r.target,r.reason);}catch{return false;}
  if(r.grid?.[0]!==t.source.width||r.grid?.[1]!==t.source.height||expected.grid.some((v,i)=>v!==r.grid[i]))return false;
  if(r.selectionBasis&&(r.selectionBasis.grid?.length!==2||!r.selectionBasis.grid?.every(n=>Number.isInteger(n)&&n>0)||r.selectionBasis.rule!=='nearest-recorded-cells'))return false;
  if(r.nativeSize[0]!==t.source.originalWidth||r.nativeSize[1]!==t.source.originalHeight)return false;
  const roi=r.roi;if(roi&&(![roi.x,roi.y,roi.width,roi.height].every(Number.isInteger)||roi.x<0||roi.y<0||roi.width<1||roi.height<1||roi.x+roi.width>t.final.width||roi.y+roi.height>t.final.height))return false;
  return true;
}
