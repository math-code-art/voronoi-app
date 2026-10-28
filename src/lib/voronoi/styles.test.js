import { describe, it, expect } from 'vitest';
import { buildGrid, renderMosaic, styleColors } from './index.js';
import { PRESETS } from '../presets.js';

const image = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
const px = (out, x, y) => Array.from(out.data.slice((y * out.width + x) * 4, (y * out.width + x) * 4 + 4));

// Two seeds split a 40 x 20 grid down the middle (bisector at x = 20).
const W = 40, H = 20;
const seedX = Float32Array.of(10, 30), seedY = Float32Array.of(10, 10);
const colors = Uint8Array.of(200, 40, 40, 40, 40, 200);
const grid = () => buildGrid(seedX, seedY, 2, W, H);

describe('styleColors', () => {
  it('returns the input untouched without colour transforms', () => {
    expect(styleColors(colors, 2, null)).toBe(colors);
    expect(styleColors(colors, 2, { edges: { color: [0, 0, 0] } })).toBe(colors);
  });

  it('saturate > 1 pushes channels away from grey', () => {
    const out = styleColors(colors, 2, { saturate: 1.5 });
    expect(out[0]).toBeGreaterThan(200);
    expect(out[1]).toBeLessThan(40);
  });

  it('jitter is stable per cell and bounded', () => {
    const a = styleColors(colors, 2, { jitter: 10 }), b = styleColors(colors, 2, { jitter: 10 });
    expect(Array.from(a)).toEqual(Array.from(b));
    for (let i = 0; i < 6; i++) expect(Math.abs(a[i] - colors[i])).toBeLessThanOrEqual(10);
  });

  it('ramp maps dark cells to the start of the palette and light cells to the end', () => {
    const ramp = [[0, 0, 0], [255, 255, 255]];
    const out = styleColors(Uint8Array.of(0, 0, 0, 255, 255, 255), 2, { ramp });
    expect(Array.from(out)).toEqual([0, 0, 0, 255, 255, 255]);
  });
});

describe('renderMosaic styles', () => {
  it('draws edge lines on the cell border only', () => {
    const out = renderMosaic(grid(), colors, W, H, image(W, H), null, { edges: { color: [1, 2, 3], width: 1 } });
    expect(px(out, 19, 10).slice(0, 3)).toEqual([1, 2, 3]);   // left of the bisector
    expect(px(out, 20, 10).slice(0, 3)).toEqual([1, 2, 3]);   // right of it
    expect(px(out, 5, 10).slice(0, 3)).toEqual([200, 40, 40]);
    expect(px(out, 0, 0).slice(0, 3)).toEqual([200, 40, 40]); // image border is not an edge
  });

  it('outlines a mask boundary and leaves outside transparent', () => {
    const mask = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < 15; x++) mask[y * W + x] = 1;
    const out = renderMosaic(grid(), colors, W, H, image(W, H), mask, { edges: { color: [1, 2, 3], width: 1 } });
    expect(px(out, 14, 10)).toEqual([1, 2, 3, 255]);
    expect(px(out, 16, 10)[3]).toBe(0);
  });

  it('low-poly fills triangles with the mean corner colour', () => {
    const sx = Float32Array.of(0, 40, 0, 40), sy = Float32Array.of(0, 0, 20, 20);
    const cols = Uint8Array.of(90, 0, 0, 0, 90, 0, 0, 0, 90, 90, 90, 90);
    const out = renderMosaic(buildGrid(sx, sy, 4, W, H), cols, W, H, image(W, H), null, { triangles: true });
    // Every pixel lies in one of the two triangles covering the rectangle; each is a mean of 3 corners.
    for (const [x, y] of [[2, 2], [37, 17], [20, 10]]) {
      const [r, g, b] = px(out, x, y);
      expect(r + g + b).toBeGreaterThanOrEqual(89);
      expect(r + g + b).toBeLessThanOrEqual(181);
      expect([r, g, b].filter((v) => v === 90).length).toBe(0); // not a flat Voronoi cell colour
    }
  });

  it('every preset renders a fully opaque image', () => {
    for (const p of PRESETS) {
      const out = renderMosaic(grid(), colors, W, H, image(W, H), null, p.style);
      for (let i = 3; i < out.data.length; i += 4) expect(out.data[i]).toBe(255);
    }
  });
});
