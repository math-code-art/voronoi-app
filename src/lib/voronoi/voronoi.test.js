import { describe, it, expect } from 'vitest';
import {
  createMosaic, buildGrid, nearestSeed, computeDensity, sampleSeeds, assignLabels, centroids,
} from './index.js';
import { presetById, PRESETS } from '../presets.js';

// Small deterministic PRNG so failures reproduce.
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A W x H RGBA image: dark disc on a light background.
function discImage(W, H) {
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = Math.hypot(x - W / 2, y - H / 2) < W / 4 ? 30 : 230, o = (y * W + x) * 4;
    rgba[o] = rgba[o + 1] = rgba[o + 2] = v; rgba[o + 3] = 255;
  }
  return rgba;
}

describe('nearestSeed', () => {
  it('matches brute force', () => {
    const rand = mulberry32(1), W = 120, H = 80, n = 300;
    const sx = new Float32Array(n), sy = new Float32Array(n);
    for (let k = 0; k < n; k++) { sx[k] = rand() * W; sy[k] = rand() * H; }
    const grid = buildGrid(sx, sy, n, W, H);
    for (let q = 0; q < 2000; q++) {
      const x = rand() * W, y = rand() * H;
      let best = Infinity;
      for (let k = 0; k < n; k++) best = Math.min(best, (sx[k] - x) ** 2 + (sy[k] - y) ** 2);
      const k = nearestSeed(grid, x, y);
      expect((sx[k] - x) ** 2 + (sy[k] - y) ** 2).toBeCloseTo(best, 6);
    }
  });

  it('only considers the first n seeds', () => {
    const sx = Float32Array.of(10, 1), sy = Float32Array.of(10, 1);
    expect(nearestSeed(buildGrid(sx, sy, 1, 20, 20), 0, 0)).toBe(0);
  });
});

describe('density', () => {
  it('produces a monotonic CDF ending at 1', () => {
    const npx = 500, rand = mulberry32(2);
    const lum = Float32Array.from({ length: npx }, rand), edge = Float32Array.from({ length: npx }, rand);
    const dens = new Float32Array(npx), cdf = new Float32Array(npx);
    computeDensity(lum, edge, 0.6, 0.4, null, dens, cdf);
    for (let i = 1; i < npx; i++) expect(cdf[i]).toBeGreaterThanOrEqual(cdf[i - 1]);
    expect(cdf[npx - 1]).toBeCloseTo(1, 5);
  });

  it('never samples outside the mask', () => {
    const W = 40, H = 40, npx = W * H;
    const mask = new Uint8Array(npx);
    for (let y = 10; y < 20; y++) for (let x = 5; x < 15; x++) mask[y * W + x] = 1;
    const dens = new Float32Array(npx), cdf = new Float32Array(npx);
    computeDensity(new Float32Array(npx).fill(0.5), new Float32Array(npx), 0.6, 0.4, mask, dens, cdf);
    const { x, y } = sampleSeeds(cdf, W, 1000, mulberry32(3));
    for (let k = 0; k < 1000; k++) expect(mask[(y[k] | 0) * W + (x[k] | 0)]).toBe(1);
  });
});

describe('createMosaic', () => {
  it.each([['density', null], ['even', { relax: 'even' }]])('relaxes seeds to their cell centroids and reduces spread over steps (%s)', (weighting, style) => {
    const W = 60, H = 60, m = createMosaic();
    m.setSource(discImage(W, H), W, H); m.setStyle(style);
    m.updateDensity(); m.resample(80, mulberry32(4)); m.partition(); m.assign();

    const t = m.relaxTargets(), { acc } = m.s;
    expect(acc.weighting).toBe(weighting);
    for (let k = 0; k < 80; k++) if (acc.cnt[k] > 0) {
      expect(t.x[k]).toBeCloseTo(acc.sumX[k] / acc.mass[k], 4);
      expect(t.y[k]).toBeCloseTo(acc.sumY[k] / acc.mass[k], 4);
    }

    // Lloyd's energy (sum of squared distance to own seed, weighted like the centroids) never increases.
    const energy = () => {
      let e = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = m.s.label[y * W + x]; e += (style ? 1 : m.s.dens[y * W + x]) * ((m.s.seedX[k] - x) ** 2 + (m.s.seedY[k] - y) ** 2); }
      return e;
    };
    let prev = energy();
    for (let step = 0; step < 5; step++) {
      const c = m.relaxTargets(); m.s.seedX.set(c.x); m.s.seedY.set(c.y);
      m.partition(); m.assign();
      const e = energy(); expect(e).toBeLessThanOrEqual(prev + 1e-6); prev = e;
    }
  });

  it('renders masked pixels opaque and the rest transparent', () => {
    const W = 30, H = 30, m = createMosaic(), mask = new Uint8Array(W * H);
    for (let i = 0; i < W * 10; i++) mask[i] = 1;   // top third
    m.setSource(discImage(W, H), W, H); m.setMask(mask);
    m.updateDensity(); m.resample(20, mulberry32(5)); m.partition();
    const out = m.render({ width: 30, height: 30, data: new Uint8ClampedArray(30 * 30 * 4) });
    expect(out.data[3]).toBe(255);                    // (0, 0) inside
    expect(out.data[(29 * 30 + 29) * 4 + 3]).toBe(0); // bottom-right outside
  });
});

describe('density-weighted relaxation', () => {
  // One Lloyd step's plain cell averages, written out the way the engine did it before weighting.
  function plainTargets(s) {
    const n = s.n, sumX = new Float64Array(n), sumY = new Float64Array(n), cnt = new Int32Array(n);
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) { const k = nearestSeed(s.grid, x, y); sumX[k] += x; sumY[k] += y; cnt[k]++; }
    const t = { x: s.seedX.slice(), y: s.seedY.slice() };
    for (let k = 0; k < n; k++) if (cnt[k] > 0) { t.x[k] = sumX[k] / cnt[k]; t.y[k] = sumY[k] / cnt[k]; }
    return t;
  }
  function relaxed(style, steps = 1) {
    const W = 60, H = 45, m = createMosaic(), pairs = [];
    m.setSource(discImage(W, H), W, H); m.setStyle(style); m.updateDensity();
    m.resample(60, mulberry32(8)); m.partition(); m.assign();
    for (let i = 0; i < steps; i++) {
      const t = m.relaxTargets(); pairs.push([t, plainTargets(m.s)]);
      m.s.seedX.set(t.x); m.s.seedY.set(t.y); m.partition(); m.assign();
    }
    return pairs;
  }

  it('moves a hand-worked cell three-quarters of the way toward a pixel weighing 3 to 1', () => {
    const grid = buildGrid(Float32Array.of(0.5), Float32Array.of(0), 1, 2, 1), label = new Int32Array(2);
    const seed = [Float32Array.of(0.5), Float32Array.of(0)];
    const weighted = assignLabels(grid, 2, 1, null, label, Float32Array.of(1, 3));
    expect([...weighted.mass]).toEqual([4]); expect([...weighted.cnt]).toEqual([2]);
    expect(centroids(...seed, weighted).x[0]).toBe(0.75);
    expect(centroids(...seed, assignLabels(grid, 2, 1, null, label)).x[0]).toBe(0.5);
  });

  it('gives the plain averages when the density is constant', () => {
    const W = 40, H = 30, n = 25, rand = mulberry32(6);
    const sx = Float32Array.from({ length: n }, () => rand() * W), sy = Float32Array.from({ length: n }, () => rand() * H);
    const grid = buildGrid(sx, sy, n, W, H), label = new Int32Array(W * H);
    const plain = centroids(sx, sy, assignLabels(grid, W, H, null, label));
    // Powers of two scale exactly, so those match to the last bit.
    for (const c of [1, 0.25]) expect(centroids(sx, sy, assignLabels(grid, W, H, null, label, new Float32Array(W * H).fill(c)))).toEqual(plain);
    const other = centroids(sx, sy, assignLabels(grid, W, H, null, label, new Float32Array(W * H).fill(0.37)));
    for (let k = 0; k < n; k++) { expect(other.x[k]).toBeCloseTo(plain.x[k], 4); expect(other.y[k]).toBeCloseTo(plain.y[k], 4); }
  });

  it('leaves a seed in place when its cell weighs nothing', () => {
    const grid = buildGrid(Float32Array.of(0.3), Float32Array.of(0), 1, 2, 1);
    const acc = assignLabels(grid, 2, 1, null, new Int32Array(2), new Float32Array(2));
    expect(centroids(Float32Array.of(0.3), Float32Array.of(0), acc).x[0]).toBe(Math.fround(0.3));
  });

  it('keeps every Honeycomb target bit-identical to the plain average', () => {
    for (const [target, plain] of relaxed(presetById('honeycomb').style, 5)) expect(target).toEqual(plain);
  });

  it.each(PRESETS.filter((p) => p.id !== 'honeycomb').map((p) => [p.id, p.style]))('follows the density in %s', (_, style) => {
    const [[target, plain]] = relaxed(style);
    expect(target).not.toEqual(plain);
  });

  it('keeps relaxed seeds inside a selection, even a hollow one', () => {
    const W = 60, H = 60, m = createMosaic();
    const mask = Uint8Array.from({ length: W * H }, (_, i) => { const r = Math.hypot(i % W - 30, Math.floor(i / W) - 30); return +(r > 14 && r < 26); });
    m.setSource(discImage(W, H), W, H); m.setMask(mask); m.updateDensity(); m.resample(12, mulberry32(9)); m.partition(); m.assign();
    for (let step = 0; step < 20; step++) {
      const t = m.relaxTargets(); m.s.seedX.set(t.x); m.s.seedY.set(t.y); m.partition(); m.assign();
      for (let k = 0; k < 12; k++) expect(mask[(t.y[k] | 0) * W + (t.x[k] | 0)]).toBe(1);
    }
  });
});
