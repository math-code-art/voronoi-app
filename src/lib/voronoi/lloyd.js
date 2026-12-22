import { nearestSeed } from './partition.js';

// Label every (masked) working-grid pixel with its nearest seed and accumulate each
// cell's centroid sums. With a mask, centroids are of each cell's masked part.
// `weight` (one value per pixel) makes them weighted centroids, sum(w * x) / sum(w): equation 10 of
// arXiv 2611.33829 with w = density, where the pixel sum is the quadrature. Null counts every pixel once.
export function assignLabels(grid, W, H, mask, label, weight = null) {
  const n = grid.next.length;
  const sumX = new Float64Array(n), sumY = new Float64Array(n), mass = new Float64Array(n), cnt = new Int32Array(n);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (mask && !mask[i]) continue;
      const k = nearestSeed(grid, x, y), w = weight ? weight[i] : 1;
      label[i] = k; sumX[k] += w * x; sumY[k] += w * y; mass[k] += w; cnt[k]++;
    }
  }
  return { sumX, sumY, mass, cnt };
}

// One Lloyd step's destinations: each seed's cell centroid. Seeds whose cell is empty (or weighs nothing) stay put.
export function centroids(seedX, seedY, acc) {
  const n = acc.cnt.length;
  const x = Float32Array.from(seedX.subarray(0, n)), y = Float32Array.from(seedY.subarray(0, n));
  for (let k = 0; k < n; k++) { if (acc.mass[k] > 0) { x[k] = acc.sumX[k] / acc.mass[k]; y[k] = acc.sumY[k] / acc.mass[k]; } }
  return { x, y };
}

// Nearest in-mask pixel centre to (px, py) by square-ring search, or null if none within range.
export function nearestInside(mask, W, H, px, py, maxR = 90) {
  const x = Math.min(W - 1, Math.max(0, px | 0)), y = Math.min(H - 1, Math.max(0, py | 0));
  if (mask[y * W + x]) return [px, py];
  for (let r = 1; r < maxR; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (mask[ny * W + nx]) return [nx + 0.5, ny + 0.5];
      }
    }
  }
  return null;
}

// A centroid of a non-convex masked cell can land outside the mask; pull it back in.
export function snapIntoMask(x, y, mask, W, H) {
  for (let k = 0; k < x.length; k++) {
    const p = nearestInside(mask, W, H, x[k], y[k]);
    if (p) { x[k] = p[0]; y[k] = p[1]; }
  }
}

// Mean distance moved between two seed sets (used to detect convergence).
export function meanShift(ax, ay, bx, by, n) {
  let s = 0;
  for (let k = 0; k < n; k++) s += Math.hypot(bx[k] - ax[k], by[k] - ay[k]);
  return n ? s / n : 0;
}
