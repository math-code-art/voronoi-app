// Render styles layered on the flat mosaic. A style is a plain object; every field is optional:
//   saturate: 1.3              boost (>1) or mute (<1) cell colours
//   jitter:   14               per-cell brightness jitter, +/- this many levels (tile look)
//   ramp:     [[r,g,b], ...]   recolour each cell by its luminance along this palette
//   edges:    { color: [r,g,b], width: 1 }   lines along cell borders (width in px at 512 px)
//   triangles: true            fill the Delaunay triangulation of the seeds instead (low-poly)
import { Delaunay } from 'd3-delaunay';

const clamp8 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

// Stable pseudo-random value in [0, 1) per seed index, so jitter doesn't flicker between frames.
const hash01 = (k) => (Math.imul(k + 1, 2654435761) >>> 0) / 4294967296;

function sampleRamp(ramp, t) {
  const f = Math.min(ramp.length - 1, Math.max(0, t * (ramp.length - 1)));
  const i = Math.min(ramp.length - 2, f | 0), u = f - i, a = ramp[i], b = ramp[i + 1];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

// Per-cell colours after the style's colour transforms (returns the input when there are none).
export function styleColors(colors, n, style) {
  if (!style || !(style.saturate || style.jitter || style.ramp)) return colors;
  const out = new Uint8Array(n * 3);
  for (let k = 0; k < n; k++) {
    let r = colors[k * 3], g = colors[k * 3 + 1], b = colors[k * 3 + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    if (style.ramp) [r, g, b] = sampleRamp(style.ramp, l / 255);
    if (style.saturate) { r = l + (r - l) * style.saturate; g = l + (g - l) * style.saturate; b = l + (b - l) * style.saturate; }
    if (style.jitter) { const j = (hash01(k) * 2 - 1) * style.jitter; r += j; g += j; b += j; }
    out[k * 3] = clamp8(r); out[k * 3 + 1] = clamp8(g); out[k * 3 + 2] = clamp8(b);
  }
  return out;
}

// Paint a line over every pixel whose cell differs from a neighbour up to `r` px away
// (horizontally or vertically). Masked-out neighbours count as different, which outlines
// the object; the image border does not.
export function drawEdges(labels, MW, MH, d, color, r) {
  const [er, eg, eb] = color;
  for (let y = 0; y < MH; y++) {
    for (let x = 0; x < MW; x++) {
      const i = y * MW + x, k = labels[i];
      if (k < 0) continue;
      let edge = false;
      for (let s = 1; s <= r && !edge; s++) {
        if ((x - s >= 0 && labels[i - s] !== k) || (x + s < MW && labels[i + s] !== k) ||
            (y - s >= 0 && labels[i - s * MW] !== k) || (y + s < MH && labels[i + s * MW] !== k)) edge = true;
      }
      if (edge) { const o = i * 4; d[o] = er; d[o + 1] = eg; d[o + 2] = eb; }
    }
  }
}

// Fill each Delaunay triangle of the seeds with the mean colour of its three corners.
// Pixels outside the seeds' convex hull keep whatever was drawn before (the flat mosaic).
export function drawTriangles(seedX, seedY, n, colors, W, H, out, mask, capture = null) {
  if (n < 3) return;
  const MW = out.width, MH = out.height, d = out.data, sx = MW / W, sy = MH / H;
  const pts = new Float64Array(n * 2);
  for (let k = 0; k < n; k++) { pts[k * 2] = seedX[k] * sx; pts[k * 2 + 1] = seedY[k] * sy; }
  const tri = new Delaunay(pts).triangles;
  if (capture) { capture.triangles = tri; capture.trianglePoints = pts; }
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t], b = tri[t + 1], c = tri[t + 2];
    const ax = pts[a * 2], ay = pts[a * 2 + 1], bx = pts[b * 2], by = pts[b * 2 + 1], cx = pts[c * 2], cy = pts[c * 2 + 1];
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area === 0) continue;
    const cr = (colors[a * 3] + colors[b * 3] + colors[c * 3]) / 3;
    const cg = (colors[a * 3 + 1] + colors[b * 3 + 1] + colors[c * 3 + 1]) / 3;
    const cb = (colors[a * 3 + 2] + colors[b * 3 + 2] + colors[c * 3 + 2]) / 3;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(MW - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(MH - 1, Math.ceil(Math.max(ay, by, cy)));
    const sgn = area > 0 ? 1 : -1;
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5;
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5;
        // Edge functions: inside when all three share the triangle's orientation.
        const w0 = ((bx - px) * (cy - py) - (by - py) * (cx - px)) * sgn;
        const w1 = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) * sgn;
        const w2 = ((ax - px) * (by - py) - (ay - py) * (bx - px)) * sgn;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        if (mask && !mask[Math.min(H - 1, (py / sy) | 0) * W + Math.min(W - 1, (px / sx) | 0)]) continue;
        const o = (y * MW + x) * 4;
        d[o] = cr; d[o + 1] = cg; d[o + 2] = cb; d[o + 3] = 255;
      }
    }
  }
}
