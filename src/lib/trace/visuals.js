// Read-only presentation of captured arrays. No engine/geometry/sampling imports.
import { siteToOutput, outputToWorkingIndex } from './steps.js';
import { samplingDistribution, siteMovement } from './sampling-inspection.js';
import { chanceMaximum, chanceColor } from './chance-map.js';
import { recordedTriangleOffsets } from './geometry-inspection.js';
function put(ctx, frame) { ctx.putImageData(new ImageData(new Uint8ClampedArray(frame.rgba), frame.width, frame.height), 0, 0); }
export function drawTrace(canvas, t, step, feature = 'luminance', inspection = {}) {
  if (canvas.width !== t.final.width) canvas.width = t.final.width;
  if (canvas.height !== t.final.height) canvas.height = t.final.height;
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height, radius=inspection.pointRadius??2.2;
  if (step === 'final') { put(ctx, t.final); return; }
  if (step === 'region') { put(ctx, t.region); return; }
  put(ctx, t.original);
  if (step === 'original') return;
  // Show the actual colored triangle result beneath its genuine connections.
  if (step === 'delaunay') put(ctx, t.final);
  const theme = getComputedStyle(canvas);
  const gold = inspection.palette?.gold || theme.getPropertyValue('--gold').trim();
  const ink = inspection.palette?.ink || theme.getPropertyValue('--ucla-darkest-blue').trim();
  const probabilityBackground = step === 'sites' && inspection.background === 'probability';
  const analysis = step === 'probability' || probabilityBackground || (step === 'sites' && inspection.sites === 'rendered') ? (inspection.analysis ?? {sampling:samplingDistribution(t),movement:siteMovement(t)}) : null;
  const isMap = ['features', 'density', 'probability'].includes(step) || probabilityBackground;
  const values = step === 'features' ? t.features[feature] : step === 'density' ? t.density : analysis ? analysis.sampling.probabilities : null;
  let maximum = 1;
  if (values && step !== 'features') maximum = chanceMaximum(values);
  if (isMap || step === 'mask' || step === 'ownership' || step === 'colors') {
    const img = ctx.getImageData(0, 0, w, h), d = img.data, labels = t.geometry.labels;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x, i = outputToWorkingIndex(x, y, t), o = p * 4;
      if (isMap) {
        const value = values[i];
        const v = Math.max(0, Math.min(1, value / maximum));
        const color = step === 'features' ? [v * 255, v * 255, v * 255] : chanceColor(value, maximum);
        d[o] = color[0]; d[o+1] = color[1]; d[o+2] = color[2];
        d[o+3] = 255;
      } else if (step === 'mask' && t.selection.mask?.[i]) {
        d[o] = d[o] * .3 + 39 * .7; d[o+1] = d[o+1] * .3 + 116 * .7; d[o+2] = d[o+2] * .3 + 174 * .7;
      } else if (step === 'colors' && labels[p] >= 0) {
        const k = labels[p] * 3, colors = inspection.colors === 'source' ? t.colors.source : t.colors.styled; d[o] = colors[k]; d[o+1] = colors[k+1]; d[o+2] = colors[k+2]; d[o+3] = 255;
      } else if (step === 'ownership' && labels[p] >= 0 && ((x+1 < w && labels[p+1] !== labels[p]) || (y+1 < h && labels[p+w] !== labels[p]))) {
        d[o] = 255; d[o+1] = 209; d[o+2] = 0; d[o+3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  if (step === 'delaunay') {
    const { triangles: tri, trianglePoints: pts } = t.geometry;
    ctx.strokeStyle = gold; ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (const i of recordedTriangleOffsets(t)) { const a=tri[i]*2,b=tri[i+1]*2,c=tri[i+2]*2; ctx.moveTo(pts[a],pts[a+1]); ctx.lineTo(pts[b],pts[b+1]); ctx.lineTo(pts[c],pts[c+1]); ctx.closePath(); }
    ctx.stroke();
  }
  if (step === 'lloyd') {
    const it = t.relaxation.pending || t.relaxation.iterations.at(-1);
    ctx.strokeStyle = gold; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let k=0; k<it.beforeX.length; k++) { ctx.moveTo(...siteToOutput(it.beforeX[k],it.beforeY[k],t)); ctx.lineTo(...siteToOutput(it.targetX[k],it.targetY[k],t)); }
    ctx.stroke();
  }
  if (step === 'sites' && inspection.sites === 'rendered' && t.sampledSites && analysis.movement.moved) {
    // Exact endpoint displacements, not invented motion paths or enlarged movement.
    ctx.strokeStyle = gold; ctx.lineWidth = 1.25; ctx.beginPath();
    for(let k=0;k<t.parameters.activeSeedCount;k++) {ctx.moveTo(...siteToOutput(t.sampledSites.x[k],t.sampledSites.y[k],t));ctx.lineTo(...siteToOutput(t.sites.x[k],t.sites.y[k],t));}
    ctx.stroke();
  }
  if (step === 'sites' && inspection.sites === 'combined' && t.sampledSites) {
    // Gray is the recorded original draw; gold is exactly the current active prefix.
    // No chronological activation history or replacement positions are invented.
    ctx.fillStyle='#a6adb4';ctx.strokeStyle=ink;ctx.lineWidth=radius*.18;
    for(let k=0;k<t.sampledSites.x.length;k++){
      const unchanged=k<t.parameters.activeSeedCount&&t.sampledSites.x[k]===t.sites.x[k]&&t.sampledSites.y[k]===t.sites.y[k];
      if(unchanged)continue;
      ctx.beginPath();ctx.arc(...siteToOutput(t.sampledSites.x[k],t.sampledSites.y[k],t),radius*.45,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
  }
  if (['sites', 'ownership', 'lloyd', 'delaunay'].includes(step)) {
    const sampled = step === 'sites' && inspection.sites !== 'rendered' && inspection.sites !== 'combined' && t.sampledSites;
    const sites = sampled ? t.sampledSites : t.sites;
    const n = sampled ? t.parameters.seedCount : t.parameters.activeSeedCount;
    ctx.fillStyle = sampled ? (inspection.sites === 'chosen' ? '#ffffff' : '#a6adb4') : gold; ctx.strokeStyle = ink; ctx.lineWidth = radius*.45;
    for (let k=0;k<n;k++) { ctx.beginPath(); ctx.arc(...(step === 'delaunay' ? [t.geometry.trianglePoints[k*2], t.geometry.trianglePoints[k*2+1]] : siteToOutput(sites.x[k], sites.y[k], t)), radius, 0, Math.PI*2); ctx.fill(); ctx.stroke(); }
  }
}
