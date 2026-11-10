import { describe, it, expect, vi } from 'vitest';
import { DISPLAY_SCALE, isSharpStep, mapPixels, overlayPixels } from './sharp-view.js';
import { drawPresentation } from './presentation-canvas.js';

const trace = () => ({
  source: { width: 2, height: 1 },
  final: { width: 4, height: 2 },
  selection: { mask: Uint8Array.from([1, 0]) },
  geometry: { labels: Int32Array.from([0, 0, 1, 1, 0, 0, 1, -1]) },
});
const pixel = (rgba, width, x, y) => Array.from(rgba.subarray((y * width + x) * 4, (y * width + x) * 4 + 4));

describe('which steps are sharpened', () => {
  it('covers the steps built on the photo and the maps, and leaves the finished mosaic alone', () => {
    for (const step of ['original', 'features', 'probability', 'sites', 'ownership', 'colors']) expect(isSharpStep(step)).toBe(true);
    for (const step of ['final', 'region', 'delaunay']) expect(isSharpStep(step)).toBe(false);
  });

  it('uses a whole-number scale, so crops stay on pixel boundaries', () => {
    expect(Number.isInteger(DISPLAY_SCALE)).toBe(true);
    expect(DISPLAY_SCALE).toBeGreaterThan(1);
  });
});

describe('mapPixels', () => {
  it('keeps exactly one pixel per calculated value, at the working grid size', () => {
    const rgba = mapPixels(trace(), Float64Array.from([0.5, 1]), 1, true);
    expect(rgba.length).toBe(2 * 1 * 4);
    expect(pixel(rgba, 2, 0, 0)).toEqual([128, 128, 128, 255]);
    expect(pixel(rgba, 2, 1, 0)).toEqual([255, 255, 255, 255]);
  });
});

describe('overlayPixels', () => {
  it('tints only the selected part of the photo, and leaves the rest clear', () => {
    const rgba = overlayPixels(trace(), 'mask', null);
    expect(pixel(rgba, 4, 0, 0)).toEqual([39, 116, 174, 179]);
    expect(pixel(rgba, 4, 3, 0)[3]).toBe(0);
  });

  it('marks borders between regions only', () => {
    const rgba = overlayPixels(trace(), 'ownership', null);
    expect(pixel(rgba, 4, 1, 0)).toEqual([255, 209, 0, 255]);
    expect(pixel(rgba, 4, 0, 0)[3]).toBe(0);
  });

  it('fills regions with their recorded colour, and leaves unassigned pixels clear', () => {
    const colors = Uint8ClampedArray.from([10, 20, 30, 40, 50, 60]);
    const rgba = overlayPixels(trace(), 'colors', colors);
    expect(pixel(rgba, 4, 0, 0)).toEqual([10, 20, 30, 255]);
    expect(pixel(rgba, 4, 2, 0)).toEqual([40, 50, 60, 255]);
    expect(pixel(rgba, 4, 3, 1)[3]).toBe(0);
  });
});

describe('closer views', () => {
  it('crops the same area at the display scale', () => {
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '#fff' }));
    const read = vi.fn(() => ({ data: new Uint8ClampedArray(4) })), write = vi.fn();
    const scratch = { width: 0, height: 0, getContext: () => ({ getImageData: read, drawImage() {}, canvas: scratch, setTransform() {} }) };
    const canvas = { width: 0, height: 0, getContext: () => ({ putImageData: write }) };
    const t = { final: { width: 100, height: 50 }, source: { width: 50, height: 25 }, parameters: { activeSeedCount: 0 }, sites: { x: [], y: [] } };
    const full = { x: 0, y: 0, width: 100, height: 50 }, focus = { x: 10, y: 5, width: 20, height: 10 };
    drawPresentation(canvas, scratch, t, 'sites', 'luminance', { sharp: { photo: {} } }, { full, focus });
    expect(scratch.width).toBe(200);
    expect(read).toHaveBeenCalledWith(20, 10, 40, 20);
    expect([canvas.width, canvas.height]).toEqual([40, 20]);
  });
});
