// Uniform grid over the first `n` seeds, for fast nearest-seed queries.
// Bucket size is chosen so each bucket holds about one seed on average.
export function buildGrid(seedX, seedY, n, W, H) {
  const cell = Math.max(2, Math.round(Math.sqrt((W * H) / Math.max(1, n))));
  const gw = Math.ceil(W / cell), gh = Math.ceil(H / cell);
  const heads = new Int32Array(gw * gh).fill(-1);
  const next = new Int32Array(n).fill(-1);
  for (let k = 0; k < n; k++) {
    const gx = Math.min(gw - 1, Math.max(0, (seedX[k] / cell) | 0));
    const gy = Math.min(gh - 1, Math.max(0, (seedY[k] / cell) | 0));
    const b = gy * gw + gx; next[k] = heads[b]; heads[b] = k;
  }
  return { cell, gw, gh, heads, next, seedX, seedY };
}

// Nearest seed to (x, y) in working-grid coordinates: search rings of buckets outward
// until the ring is farther away than the best distance found so far.
export function nearestSeed(grid, x, y) {
  const { cell, gw, gh, heads, next, seedX, seedY } = grid;
  const gx = Math.min(gw - 1, Math.max(0, (x / cell) | 0)), gy = Math.min(gh - 1, Math.max(0, (y / cell) | 0));
  let best = -1, bestD = Infinity;
  for (let r = 0; ; r++) {
    const x0 = Math.max(0, gx - r), x1 = Math.min(gw - 1, gx + r);
    const y0 = Math.max(0, gy - r), y1 = Math.min(gh - 1, gy + r);
    for (let cyi = y0; cyi <= y1; cyi++) {
      for (let cxi = x0; cxi <= x1; cxi++) {
        if (Math.max(Math.abs(cxi - gx), Math.abs(cyi - gy)) !== r) continue;
        for (let k = heads[cyi * gw + cxi]; k !== -1; k = next[k]) {
          const dx = seedX[k] - x, dy = seedY[k] - y; const d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; best = k; }
        }
      }
    }
    if (best !== -1 && (r * cell) * (r * cell) > bestD) break;
    if (x0 === 0 && y0 === 0 && x1 === gw - 1 && y1 === gh - 1) break;
  }
  return best;
}
