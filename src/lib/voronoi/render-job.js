// One self-contained mosaic frame: everything a Worker needs, and nothing tied to the page.
import { buildGrid } from './partition.js';
import { renderMosaic } from './render.js';

let pixels = new Uint8ClampedArray(0);

export function renderJob({ W, H, MW, MH, n, seedX, seedY, colors, mask, style }) {
  if (pixels.length !== MW * MH * 4) pixels = new Uint8ClampedArray(MW * MH * 4);
  const out = { width: MW, height: MH, data: pixels };
  return renderMosaic(buildGrid(seedX, seedY, n, W, H), colors, W, H, out, mask, style);
}
