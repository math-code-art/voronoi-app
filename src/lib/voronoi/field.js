// Density field: linearized luminance + Sobel edges, combined as
//   d = w_b (1 - L) + w_e E      (zero outside an optional mask)
// and turned into a CDF for inverse-transform sampling.

export const srgbToLinear = (u) => { u /= 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };

// Rec. 709 luminance of each RGBA pixel, in linear light.
export function computeLuminance(rgba, npx, out) {
  for (let i = 0; i < npx; i++) {
    out[i] = 0.2126 * srgbToLinear(rgba[i * 4]) + 0.7152 * srgbToLinear(rgba[i * 4 + 1]) + 0.0722 * srgbToLinear(rgba[i * 4 + 2]);
  }
  return out;
}

// Sobel gradient magnitude, normalized to [0, 1]. Border pixels stay 0.
export function computeEdges(lum, W, H, out) {
  out.fill(0);
  let emax = 1e-8;
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const gx = -lum[i - W - 1] - 2 * lum[i - 1] - lum[i + W - 1] + lum[i - W + 1] + 2 * lum[i + 1] + lum[i + W + 1];
      const gy = -lum[i - W - 1] - 2 * lum[i - W] - lum[i - W + 1] + lum[i + W - 1] + 2 * lum[i + W] + lum[i + W + 1];
      const m = Math.hypot(gx, gy);
      out[i] = m; if (m > emax) emax = m;
    }
  }
  for (let i = 0; i < W * H; i++) out[i] /= emax;
  return out;
}

// Fill `dens` and `cdf`. With a mask, density is zero outside it; if the mask region has no
// density at all we fall back to uniform-in-mask, then uniform everywhere.
export function computeDensity(lum, edge, wb, we, mask, dens, cdf) {
  const npx = dens.length;
  let sum = 0;
  for (let i = 0; i < npx; i++) {
    let d = 0;
    if (!mask || mask[i]) { d = wb * (1 - lum[i]) + we * edge[i]; if (d < 1e-6) d = 1e-6; }
    dens[i] = d; sum += d;
  }
  if (sum <= 0 && mask) { for (let i = 0; i < npx; i++) { dens[i] = mask[i] ? 1 : 0; sum += dens[i]; } }
  if (sum <= 0) { dens.fill(1); sum = npx; }
  let acc = 0; const inv = 1 / sum;
  for (let i = 0; i < npx; i++) { acc += dens[i] * inv; cdf[i] = acc; }
}
