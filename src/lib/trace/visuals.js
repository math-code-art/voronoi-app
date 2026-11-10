// Read-only presentation of captured arrays. No engine/geometry/sampling imports.
import { siteToOutput, outputToWorkingIndex } from './steps.js';
import { samplingDistribution, siteMovement, resolveSitesView } from './sampling-inspection.js';
import { chanceMaximum, chanceColor } from './chance-map.js';
import { recordedTriangleOffsets } from './geometry-inspection.js';
import { drawPoints } from '../points-overlay.js';
import { DISPLAY_SCALE, isSharpStep, drawPhotoBase, drawMapLayer, drawOverlayLayer } from './sharp-view.js';
// Faint dots for the first draw in the "Where they started" view only.
const START_POINT = { color: 'rgba(255,255,255,0.8)' };
function put(ctx, frame) { ctx.putImageData(new ImageData(new Uint8ClampedArray(frame.rgba), frame.width, frame.height), 0, 0); }
export function drawTrace(canvas, t, step, feature = 'luminance', inspection = {}) {
  // inspection.sharp asks for display quality, with sharp.photo as the real photo when there is one.
  const sharp = isSharpStep(step) ? inspection.sharp : null, scale = sharp ? DISPLAY_SCALE : 1;
  if (canvas.width !== t.final.width * scale) canvas.width = t.final.width * scale;
  if (canvas.height !== t.final.height * scale) canvas.height = t.final.height * scale;
  const ctx = canvas.getContext('2d'), w = t.final.width, h = t.final.height, sitesView = resolveSitesView(inspection.sites) ?? 'lens';
  if (step === 'final') { put(ctx, t.final); return; }
  if (step === 'region') { put(ctx, t.region); return; }
  if (sharp) drawPhotoBase(ctx, t, sharp.photo); else put(ctx, t.original);
  if (step === 'original') return;
  // Show the actual colored triangle result beneath its genuine connections.
  if (step === 'delaunay') put(ctx, t.final);
  const theme = getComputedStyle(canvas);
  const gold = inspection.palette?.gold || theme.getPropertyValue('--gold').trim();
  const probabilityBackground = step === 'sites' && inspection.background === 'probability';
  const analysis = step === 'probability' || probabilityBackground ? (inspection.analysis ?? {sampling:samplingDistribution(t),movement:siteMovement(t)}) : null;
  const isMap = ['features', 'density', 'probability'].includes(step) || probabilityBackground;
  const values = step === 'features' ? t.features[feature] : step === 'density' ? t.density : analysis ? analysis.sampling.probabilities : null;
  let maximum = 1;
  if (values && step !== 'features') maximum = chanceMaximum(values);
  if (sharp && isMap) drawMapLayer(ctx, t, values, maximum, step === 'features');
  else if (sharp && (step === 'mask' || step === 'ownership' || step === 'colors')) drawOverlayLayer(ctx, t, step, inspection.colors === 'source' ? t.colors.source : t.colors.styled);
  else if (isMap || step === 'mask' || step === 'ownership' || step === 'colors') {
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
  // Lines and dots keep their output-size coordinates and on-screen size.
  if (sharp) ctx.setTransform(scale, 0, 0, scale, 0, 0);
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
  const sx = t.final.width / t.source.width, sy = t.final.height / t.source.height, n = t.parameters.activeSeedCount;
  if (step === 'sites' && sitesView === 'start' && t.sampledSites) {
    // Where they started: the recorded first draw, with straight lines to where each
    // active point is now. Lines join recorded endpoints; they are not motion paths.
    const a = t.sampledSites;
    ctx.strokeStyle = gold; ctx.lineWidth = 1.25; ctx.beginPath();
    for (let k = 0; k < Math.min(n, a.x.length); k++) { ctx.moveTo(a.x[k] * sx, a.y[k] * sy); ctx.lineTo(t.sites.x[k] * sx, t.sites.y[k] * sy); }
    ctx.stroke();
    drawPoints(ctx, a.x, a.y, a.x.length, sx, sy, START_POINT);
  }
  // Every point dot in the Tutorial is the Lens's own current points, drawn by the
  // same helper and in the same output frame as Lens "Show points".
  if (step === 'delaunay') {
    const pts = t.geometry.trianglePoints, xs = new Float64Array(n), ys = new Float64Array(n);
    for (let k = 0; k < n; k++) { xs[k] = pts[k * 2]; ys[k] = pts[k * 2 + 1]; }
    drawPoints(ctx, xs, ys, n);
  } else if (['sites', 'ownership', 'lloyd'].includes(step)) drawPoints(ctx, t.sites.x, t.sites.y, n, sx, sy);
  if (sharp) ctx.setTransform(1, 0, 0, 1, 0, 0);
}
