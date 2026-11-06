import { nearestSeed } from './partition.js';
import { styleColors, drawEdges, drawTriangles } from './styles.js';

// Per-pixel cell labels for the edge pass, reused across frames while the size is unchanged.
let labelScratch = new Int32Array(0);

// Paint the mosaic into `out` (an ImageData of any size): each output pixel takes the
// colour of its nearest seed. Pixels outside the mask are left transparent.
// `style` (see styles.js) adds colour transforms, cell borders, or low-poly triangles.
export function renderMosaic(grid, colors, W, H, out, mask, style = null, capture = null) {
  const MW = out.width, MH = out.height, d = out.data;
  const sx = W / MW, sy = H / MH, n = grid.next.length;
  const cols = styleColors(colors, n, style);
  const edges = style && style.edges;
  if (edges && labelScratch.length !== MW * MH) labelScratch = new Int32Array(MW * MH);
  if (capture && capture.labels?.length !== MW * MH) capture.labels = new Int32Array(MW * MH);
  const labels = capture ? capture.labels : edges ? labelScratch : null;
  if (capture) { capture.width = MW; capture.height = MH; capture.colors = cols; capture.triangles = null; capture.trianglePoints = null; }

  for (let Y = 0; Y < MH; Y++) {
    for (let X = 0; X < MW; X++) {
      const p = Y * MW + X, o = p * 4;
      const wx = (X + 0.5) * sx, wy = (Y + 0.5) * sy;
      if (mask && !mask[Math.min(H - 1, wy | 0) * W + Math.min(W - 1, wx | 0)]) { d[o + 3] = 0; if (labels) labels[p] = -1; continue; }
      const k = nearestSeed(grid, wx, wy), c = k * 3;
      if (labels) labels[p] = k;
      d[o] = cols[c]; d[o + 1] = cols[c + 1]; d[o + 2] = cols[c + 2]; d[o + 3] = 255;
    }
  }

  if (style && style.triangles) drawTriangles(grid.seedX, grid.seedY, n, cols, W, H, out, mask, capture);
  if (edges) drawEdges(labels, MW, MH, d, edges.color, Math.max(1, Math.round((edges.width || 1) * Math.max(MW, MH) / 512)));
  return out;
}
