// Display-quality drawing for the Tutorial. Presentation only: it reads captured values and
// changes none of them. Photos and overlays are drawn at twice the output size, so high-density
// screens get real detail. Maps stay 220 px of data, enlarged smoothly instead of as hard blocks.
import { outputToWorkingIndex } from './steps.js';
import { chanceColor } from './chance-map.js';

export const DISPLAY_SCALE = 2;   // a whole number, so crops stay on exact pixel boundaries

const SHARP_STEPS = new Set(['original', 'mask', 'features', 'density', 'probability', 'sites', 'lloyd', 'ownership', 'colors']);
export const isSharpStep = (step) => SHARP_STEPS.has(step);

const SELECTION_TINT = [39, 116, 174, 179];   // 70% over the photo, as in the plain view
const BORDER_GOLD = [255, 209, 0, 255];

/** A map's values as pixels at the working grid's own size. */
export function mapPixels(t, values, maximum, grey) {
  const { width: W, height: H } = t.source, rgba = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const v = Math.max(0, Math.min(1, values[i] / maximum));
    const c = grey ? [v * 255, v * 255, v * 255] : chanceColor(values[i], maximum);
    rgba[i * 4] = c[0]; rgba[i * 4 + 1] = c[1]; rgba[i * 4 + 2] = c[2]; rgba[i * 4 + 3] = 255;
  }
  return rgba;
}

/** What a step lays over the photo, on a transparent output-size layer. */
export function overlayPixels(t, step, colors) {
  const w = t.final.width, h = t.final.height, labels = t.geometry.labels, rgba = new Uint8ClampedArray(w * h * 4);
  const set = (o, c) => { rgba[o] = c[0]; rgba[o + 1] = c[1]; rgba[o + 2] = c[2]; rgba[o + 3] = c[3]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, o = p * 4;
    if (step === 'mask') { if (t.selection.mask?.[outputToWorkingIndex(x, y, t)]) set(o, SELECTION_TINT); }
    else if (step === 'colors') { if (labels[p] >= 0) { const k = labels[p] * 3; set(o, [colors[k], colors[k + 1], colors[k + 2], 255]); } }
    else if (step === 'ownership' && labels[p] >= 0 && ((x + 1 < w && labels[p + 1] !== labels[p]) || (y + 1 < h && labels[p + w] !== labels[p]))) set(o, BORDER_GOLD);
  }
  return rgba;
}

function drawPixels(ctx, rgba, width, height, smooth) {
  const layer = document.createElement('canvas');
  layer.width = width; layer.height = height;
  layer.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  ctx.imageSmoothingEnabled = smooth;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(layer, 0, 0, ctx.canvas.width, ctx.canvas.height);
}

/** The real photo when it's available, or the recorded one enlarged. */
export function drawPhotoBase(ctx, t, photo) {
  if (photo) { ctx.drawImage(photo, 0, 0, ctx.canvas.width, ctx.canvas.height); return; }
  drawPixels(ctx, t.original.rgba, t.original.width, t.original.height, true);
}

export const drawMapLayer = (ctx, t, values, maximum, grey) => drawPixels(ctx, mapPixels(t, values, maximum, grey), t.source.width, t.source.height, true);
export const drawOverlayLayer = (ctx, t, step, colors) => drawPixels(ctx, overlayPixels(t, step, colors), t.final.width, t.final.height, false);
