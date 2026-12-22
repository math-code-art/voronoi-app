// Reference check against the paper behind density-weighted relaxation (VoroPlex, arXiv 2611.33829):
// its two-peak density on the unit square, with 400 points. In 2D the points should settle to a crowding
// near the square root of the density, not the density itself. In its own file so it runs in parallel.
import { it, expect } from 'vitest';
import { createMosaic } from './index.js';

const W = 400, N = 400;
const PEAKS = [{ x: 0.30, y: 0.72, sigma: 0.10, height: 4.8 }, { x: 0.74, y: 0.32, sigma: 0.13, height: 3.6 }];
const density = (x, y) => PEAKS.reduce((sum, p) => sum + p.height * Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (2 * p.sigma ** 2)), 0.12);
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

it('settles near the square root of the paper’s two-peak density', () => {
  const m = createMosaic({ trace: false }), { s } = m;
  m.setSource(new Uint8ClampedArray(W * W * 4).fill(255), W, W);
  let total = 0, acc = 0;
  const at = (i) => [(i % W + 0.5) / W, (Math.floor(i / W) + 0.5) / W];
  for (let i = 0; i < W * W; i++) { s.dens[i] = density(...at(i)); total += s.dens[i]; }
  for (let i = 0; i < W * W; i++) { acc += s.dens[i] / total; s.cdf[i] = acc; }

  // Points expected within 1, 1.5 and 2 sigma of each peak if crowding followed density^power.
  const discs = PEAKS.flatMap((p) => [1, 1.5, 2].map((k) => ({ ...p, r: k * p.sigma })));
  const expected = (power) => discs.map((d) => {
    let inside = 0, all = 0;
    for (let i = 0; i < W * W; i++) { const [x, y] = at(i), v = s.dens[i] ** power; all += v; if (Math.hypot(x - d.x, y - d.y) < d.r) inside += v; }
    return N * inside / all;
  });
  const count = () => discs.map((d) => { let c = 0; for (let k = 0; k < N; k++) if (Math.hypot((s.seedX[k] + 0.5) / W - d.x, (s.seedY[k] + 0.5) / W - d.y) < d.r) c++; return c; });
  const relax = (steps) => { for (let i = 0; i < steps; i++) { const t = m.relaxTargets(); s.seedX.set(t.x); s.seedY.set(t.y); m.partition(); m.assign(); } };

  const root = expected(0.5), full = expected(1);
  m.resample(N, rng(100)); m.partition(); m.assign();
  // 60 steps, where Breathe stops: past the first sampling, not yet all the way to the square root.
  relax(60);
  count().forEach((c, i) => { expect(c).toBeLessThan(full[i]); expect(c).toBeGreaterThan(root[i]); });
  relax(140);
  count().forEach((c, i) => expect(Math.abs(c / root[i] - 1)).toBeLessThan(0.15));
}, 60000);
