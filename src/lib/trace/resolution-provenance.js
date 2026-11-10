// Pure coordinate/schema helpers. No experiment is enabled by importing these.
export const EXPERIMENT_KIND = 'feature-resolution';
export function analysisDimensions(width, height, target) {
  if (![220, 440, 660].includes(target) || ![width, height].every(n => Number.isInteger(n) && n > 0)) throw Error('invalid-analysis-dimensions');
  const scale = Math.min(1, target / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
export function mapBinaryMask(mask, oldWidth, oldHeight, width, height) {
  const out = new Uint8Array(width * height);
  // Preserve canonical binary cells in normalized image coordinates. This is
  // categorical reprojection, never a new segmentation or a soft mask.
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const xx = Math.min(oldWidth - 1, Math.floor(x / width * oldWidth)), yy = Math.min(oldHeight - 1, Math.floor(y / height * oldHeight));
    out[y * width + x] = mask[yy * oldWidth + xx] ? 1 : 0;
  }
  return out;
}
export function validAnalysisProvenance(t) {
  const a = t.analysis;
  if (a === undefined) return true; // Existing version-1/schema-2 traces stay compatible.
  if (a?.version !== 1 || a.kind !== EXPERIMENT_KIND || ![220,440,660].includes(a.target) || typeof a.inputChecksum !== 'string') return false;
  if (!Array.isArray(a.nativeSize) || a.nativeSize.length !== 2) return false;
  let expected;try { expected = analysisDimensions(...a.nativeSize, a.target); } catch { return false; }
  if (expected.width !== t.source.width || expected.height !== t.source.height || a.grid?.[0] !== t.source.width || a.grid?.[1] !== t.source.height) return false;
  const r = a.roi;
  if (!r || ![r.x,r.y,r.width,r.height].every(Number.isInteger) || r.x < 0 || r.y < 0 || r.width < 1 || r.height < 1 || r.x+r.width > t.final.width || r.y+r.height > t.final.height) return false;
  const cache=t.tutorialInspection;
  if(cache&&(cache.version!==1||cache.runId!==t.runId||cache.frameId!==t.frameId||cache.grid?.[0]!==t.source.width||cache.grid?.[1]!==t.source.height||cache.inspection?.sampling?.probabilities?.length!==t.cdf.length||cache.evidence?.frameId!==t.frameId))return false;
  if(cache){
    const p=cache.inspection.sampling.probabilities;let previous=0;
    if(!ArrayBuffer.isView(p))return false;
    for(let i=0;i<t.cdf.length;i++){const end=i===t.cdf.length-1?1:Math.min(1,Math.max(0,t.cdf[i]));if(p[i]!==end-previous)return false;previous=end;}
  }
  return a.maskGrid?.length === 2 && a.maskGrid.every(n => Number.isInteger(n) && n > 0) && Number.isInteger(a.seed);
}
