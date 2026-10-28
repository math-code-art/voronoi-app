// Inverse-transform sampling: draw N pixels with probability proportional to density
// (binary search in the CDF), then jitter each seed uniformly inside its pixel.
export function sampleSeeds(cdf, W, N, rand = Math.random) {
  const npx = cdf.length;
  const x = new Float32Array(N), y = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    const r = rand();
    let lo = 0, hi = npx - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < r) lo = mid + 1; else hi = mid; }
    x[k] = (lo % W) + rand();
    y[k] = ((lo / W) | 0) + rand();
  }
  return { x, y };
}

// Each cell is painted with the source colour at its generator's location.
export function sampleSeedColors(rgba, W, H, seedX, seedY, n) {
  const out = new Uint8Array(n * 3);
  for (let k = 0; k < n; k++) {
    const sx = Math.min(W - 1, Math.max(0, seedX[k] | 0));
    const sy = Math.min(H - 1, Math.max(0, seedY[k] | 0));
    const si = (sy * W + sx) * 4;
    out[k * 3] = rgba[si]; out[k * 3 + 1] = rgba[si + 1]; out[k * 3 + 2] = rgba[si + 2];
  }
  return out;
}
