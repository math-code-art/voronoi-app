import { describe, it, expect } from 'vitest';
import { fillDensity } from './picture-view.js';

const pixels = (density, mask) => {
  const out = new Uint8ClampedArray(density.length * 4).fill(9);
  fillDensity(out, Float32Array.from(density), mask);
  return density.map((_, i) => [...out.slice(i * 4, i * 4 + 4)]);
};

describe('density colors', () => {
  it('runs from pale blue through UCLA blue to gold, scaled to its own peak', () => {
    expect(pixels([0, 2, 4])).toEqual([[218, 235, 254, 255], [39, 116, 174, 255], [255, 209, 0, 255]]);
  });
  it('leaves everything outside a selection transparent and ignores it when scaling', () => {
    expect(pixels([8, 2, 1], [0, 1, 1])).toEqual([[0, 0, 0, 0], [255, 209, 0, 255], [39, 116, 174, 255]]);
  });
  it('draws nothing for an empty selection', () => {
    expect(pixels([1, 1], [0, 0])).toEqual([[0, 0, 0, 0], [0, 0, 0, 0]]);
  });
  it('copes with a density of zero everywhere', () => {
    expect(pixels([0])).toEqual([[218, 235, 254, 255]]);
  });
});
