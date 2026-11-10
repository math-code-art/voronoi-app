import { nearestSeed } from './partition.js';
import { styleColors, drawEdges, drawTriangles } from './styles.js';

// Per-pixel cell labels, reused across frames while the size is unchanged.
let labelScratch = new Int32Array(0);
const BLOCK = 16;

// Label every output pixel with its nearest seed. Voronoi cells are convex, so a block whose
// four corner pixels share a seed lies entirely in that seed's cell and can be filled without
// searching. Only blocks that cross a cell border are split. The result matches a per-pixel search.
export function fillLabels(grid, W, H, MW, MH, labels) {
  const sx = W / MW, sy = H / MH;
  const seedAt = (X, Y) => nearestSeed(grid, (X + 0.5) * sx, (Y + 0.5) * sy);
  function fill(x0, y0, x1, y1, tl, tr, bl, br) {
    if (tl === tr && tr === bl && bl === br) {
      for (let Y = y0; Y <= y1; Y++) labels.fill(tl, Y * MW + x0, Y * MW + x1 + 1);
      return;
    }
    const w = x1 - x0, h = y1 - y0;
    if (w <= 1 && h <= 1) {
      labels[y0 * MW + x0] = tl; labels[y0 * MW + x1] = tr; labels[y1 * MW + x0] = bl; labels[y1 * MW + x1] = br;
    } else if (w >= h) {
      const m = (x0 + x1) >> 1;
      fill(x0, y0, m, y1, tl, seedAt(m, y0), bl, seedAt(m, y1));
      fill(m + 1, y0, x1, y1, seedAt(m + 1, y0), tr, seedAt(m + 1, y1), br);
    } else {
      const m = (y0 + y1) >> 1;
      fill(x0, y0, x1, m, tl, tr, seedAt(x0, m), seedAt(x1, m));
      fill(x0, m + 1, x1, y1, seedAt(x0, m + 1), seedAt(x1, m + 1), bl, br);
    }
  }
  for (let Y = 0; Y < MH; Y += BLOCK) {
    const y1 = Math.min(MH - 1, Y + BLOCK - 1);
    for (let X = 0; X < MW; X += BLOCK) {
      const x1 = Math.min(MW - 1, X + BLOCK - 1);
      fill(X, Y, x1, y1, seedAt(X, Y), seedAt(x1, Y), seedAt(X, y1), seedAt(x1, y1));
    }
  }
}

export function renderMosaic(grid, colors, W, H, out, mask, style = null, capture = null) {
  const MW = out.width, MH = out.height, d = out.data;
  const sx = W / MW, sy = H / MH, n = grid.next.length;
  const cols = styleColors(colors, n, style);
  const edges = style && style.edges;
  if (!capture && labelScratch.length !== MW * MH) labelScratch = new Int32Array(MW * MH);
  if (capture && capture.labels?.length !== MW * MH) capture.labels = new Int32Array(MW * MH);
  const labels = capture ? capture.labels : labelScratch;
  if (capture) { capture.width = MW; capture.height = MH; capture.colors = cols; capture.triangles = null; capture.trianglePoints = null; }

  fillLabels(grid, W, H, MW, MH, labels);
  for (let Y = 0, p = 0; Y < MH; Y++) {
    const wy = Math.min(H - 1, ((Y + 0.5) * sy) | 0);
    for (let X = 0; X < MW; X++, p++) {
      const o = p * 4;
      if (mask && !mask[wy * W + Math.min(W - 1, ((X + 0.5) * sx) | 0)]) { d[o + 3] = 0; labels[p] = -1; continue; }
      const c = labels[p] * 3;
      d[o] = cols[c]; d[o + 1] = cols[c + 1]; d[o + 2] = cols[c + 2]; d[o + 3] = 255;
    }
  }

  if (style && style.triangles) drawTriangles(grid.seedX, grid.seedY, n, cols, W, H, out, mask, capture);
  if (edges) drawEdges(labels, MW, MH, d, edges.color, Math.max(1, Math.round((edges.width || 1) * Math.max(MW, MH) / 512)));
  return out;
}
