// The Mosaic / Original / Density switch under the main picture, shared by both tabs.
// Original and Density are drawn on their own canvas above the mosaic. The mosaic canvas is never
// touched, because the Tutorial captures it and Download saves it.
import { drawPoints, POINT_STYLE } from './points-overlay.js';

const VIEW_LONG = 1536;   // long side of the overlay, sharp enough for the frame on most screens
const CAPTIONS = {
  original: 'Original photo',
  density: 'Gold gets more points, pale blue fewer',
};

// UCLA ramp: lightest blue (low) -> UCLA blue (middle) -> gold (high). The color bar in lens-tool.css repeats it.
const LOW = [218, 235, 254], MIDDLE = [39, 116, 174], HIGH = [255, 209, 0];

/**
 * Fill RGBA `out` with the density map, scaled so its highest value is 1.
 * With a mask, everything outside the selection stays transparent.
 */
export function fillDensity(out, density, mask = null) {
  let peak = 0;
  for (let i = 0; i < density.length; i++) if ((!mask || mask[i]) && density[i] > peak) peak = density[i];
  for (let i = 0, o = 0; i < density.length; i++, o += 4) {
    if (mask && !mask[i]) { out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0; continue; }
    const v = peak ? density[i] / peak : 0, from = v < 0.5 ? LOW : MIDDLE, to = v < 0.5 ? MIDDLE : HIGH;
    const t = v < 0.5 ? v * 2 : (v - 0.5) * 2;
    for (let c = 0; c < 3; c++) out[o + c] = from[c] + (to[c] - from[c]) * t;
    out[o + 3] = 255;
  }
}

/**
 * @param {object} options
 * @param {string} options.prefix  id prefix of the tab's Stage
 * @param {object} options.mosaic  the tab's engine
 * @param {() => { MW: number, MH: number, photo: CanvasImageSource, showPts: boolean }} options.read
 * @param {(ctx: CanvasRenderingContext2D, w: number, h: number) => void} [options.overlay]  drawn last, such as prompt markers
 * @param {(mode: string) => void} [options.onChange]
 */
export function createPictureView({ prefix, mosaic, read, overlay, onChange }) {
  const byId = id => document.getElementById(`${prefix}-${id}`);
  const canvas = byId('view'), mosaicCanvas = byId('mos'), caption = byId('description'), scale = byId('scale');
  const radios = [...document.querySelectorAll(`input[name="${prefix}-view"]`)];
  const mosaicCaption = caption.textContent;
  let mode = 'mosaic', photoLayer = null, photoDrawn = null, densityLayer = null;

  function sizes() {
    const { MW, MH } = read(), k = VIEW_LONG / Math.max(MW, MH);
    return [Math.round(MW * k), Math.round(MH * k)];
  }

  function refreshPhoto(photo, w, h) {
    // The working canvas keeps its identity when its content changes, so only a loaded photo is reusable.
    if (photoLayer?.width === w && photoLayer.height === h && photoDrawn === photo && !(photo instanceof HTMLCanvasElement)) return;
    photoLayer ??= document.createElement('canvas');
    photoLayer.width = w; photoLayer.height = h;
    photoLayer.getContext('2d').drawImage(photo, 0, 0, w, h);
    photoDrawn = photo;
  }

  function refreshDensity({ W, H, dens, mask }) {
    densityLayer ??= document.createElement('canvas');
    if (densityLayer.width !== W || densityLayer.height !== H) { densityLayer.width = W; densityLayer.height = H; }
    const ctx = densityLayer.getContext('2d'), image = ctx.createImageData(W, H);
    fillDensity(image.data, dens, mask);
    ctx.putImageData(image, 0, 0);
  }

  // Repaint with these points; called with every mosaic frame, so the dots follow Grow, Relax and Breathe.
  function frame(xs, ys, n) {
    if (mode === 'mosaic' || !canvas.width) return;
    const { W, H } = mosaic.s, { MW, showPts } = read(), w = canvas.width, h = canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    if (photoLayer) ctx.drawImage(photoLayer, 0, 0);
    if (mode === 'density') ctx.drawImage(densityLayer, 0, 0, w, h);
    if (showPts) drawPoints(ctx, xs, ys, n, w / W, h / H, { radius: POINT_STYLE.radius * w / MW });
    overlay?.(ctx, w, h);
  }

  // The photo, the selection or the density changed.
  function update() {
    const s = mosaic.s;
    if (mode === 'mosaic' || !s.grid) return;
    const [w, h] = sizes();
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    // The density map covers the whole picture unless there's a selection; then the photo shows around it.
    if (mode === 'original' || s.mask) refreshPhoto(read().photo, w, h);
    if (mode === 'density') refreshDensity(s);
    frame(s.seedX, s.seedY, s.grid.next.length);
  }

  function show(next) {
    if (next === mode) return;
    mode = next;
    for (const radio of radios) radio.checked = radio.value === mode;
    const other = mode !== 'mosaic';
    canvas.hidden = !other;
    canvas.setAttribute('aria-label', CAPTIONS[mode] ?? '');
    if (other) mosaicCanvas.setAttribute('aria-hidden', 'true'); else mosaicCanvas.removeAttribute('aria-hidden');
    caption.textContent = CAPTIONS[mode] ?? mosaicCaption;
    scale.hidden = mode !== 'density';
    // Give the memory back when it isn't needed.
    photoLayer = photoDrawn = densityLayer = null;
    if (!other) canvas.width = canvas.height = 0;
    update();
    onChange?.(mode);
  }
  for (const radio of radios) radio.addEventListener('change', () => { if (radio.checked) show(radio.value); });

  return { update, frame, show, mode: () => mode };
}
