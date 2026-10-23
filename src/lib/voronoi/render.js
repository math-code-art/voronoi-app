import { nearestSeed } from './partition.js';

// Paint the mosaic into `out` (an ImageData of any size): each output pixel takes the
// colour of its nearest seed. Pixels outside the mask are left transparent.
export function renderMosaic(grid, colors, W, H, out, mask) {
  const MW = out.width, MH = out.height, d = out.data;
  const sx = W / MW, sy = H / MH;
  for (let Y = 0; Y < MH; Y++) {
    for (let X = 0; X < MW; X++) {
      const o = (Y * MW + X) * 4;
      const wx = (X + 0.5) * sx, wy = (Y + 0.5) * sy;
      if (mask && !mask[Math.min(H - 1, wy | 0) * W + Math.min(W - 1, wx | 0)]) { d[o + 3] = 0; continue; }
      const c = nearestSeed(grid, wx, wy) * 3;
      d[o] = colors[c]; d[o + 1] = colors[c + 1]; d[o + 2] = colors[c + 2]; d[o + 3] = 255;
    }
  }
  return out;
}
