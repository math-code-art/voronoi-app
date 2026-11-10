import { describe, it, expect, vi } from 'vitest';
import { afterPortal, cellColor, cellCount, createPoints, glowAt, leaveProgress, LEAVE_MS, placePoint, PORTAL_ATTR } from './portal.js';

function seeded(seed = 7) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fakeDoc(state) {
  const target = new EventTarget();
  return {
    documentElement: { getAttribute: (name) => (name === PORTAL_ATTR ? state : null) },
    addEventListener: target.addEventListener.bind(target),
    fire: (type) => target.dispatchEvent(new Event(type)),
  };
}

describe('afterPortal', () => {
  it('runs straight away when there is no portal', () => {
    const fn = vi.fn();
    afterPortal('start', fn, fakeDoc(null));
    afterPortal('gone', fn, fakeDoc(null));
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('holds the first Grow until Start is pressed', () => {
    const fn = vi.fn(), doc = fakeDoc('open');
    afterPortal('start', fn, doc);
    expect(fn).not.toHaveBeenCalled();
    doc.fire('portal:start');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('holds the tour until the portal has gone, even while it is leaving', () => {
    const fn = vi.fn(), doc = fakeDoc('leaving');
    afterPortal('gone', fn, doc);
    doc.fire('portal:start');
    expect(fn).not.toHaveBeenCalled();
    doc.fire('portal:gone');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does not hold a new image once Start has been pressed', () => {
    const fn = vi.fn();
    afterPortal('start', fn, fakeDoc('leaving'));
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('cellCount', () => {
  it('scales with the screen and stays within limits', () => {
    expect(cellCount(390, 844)).toBe(110);
    expect(cellCount(1920, 1080)).toBe(346);
    expect(cellCount(3840, 2160)).toBe(700);
  });
});

describe('points', () => {
  const positions = (points, t, W, H, spacing) => {
    const out = new Float64Array(points.n * 2);
    for (let i = 0; i < points.n; i++) placePoint(points, i, t, W, H, spacing, out);
    return out;
  };

  it.each([[1170, 2532, 110], [1920, 1080, 346]])('stay near the screen and apart over a long run (%i x %i)', (W, H, n) => {
    const points = createPoints(n, W, H, seeded());
    const spacing = Math.sqrt((W * H) / n);
    for (let t = 0; t < 7200; t += 97.3) {
      const out = positions(points, t, W, H, spacing);
      let closest = Infinity;
      for (let i = 0; i < n; i++) {
        expect(out[2 * i]).toBeGreaterThan(-0.08 * W - spacing);
        expect(out[2 * i]).toBeLessThan(1.08 * W + spacing);
        expect(out[2 * i + 1]).toBeGreaterThan(-0.08 * H - spacing);
        expect(out[2 * i + 1]).toBeLessThan(1.08 * H + spacing);
        for (let j = 0; j < i; j++) closest = Math.min(closest, Math.hypot(out[2 * i] - out[2 * j], out[2 * i + 1] - out[2 * j + 1]));
      }
      expect(closest).toBeGreaterThan(0);
    }
  });

  it('cover the whole screen', () => {
    const W = 1920, H = 1080, points = createPoints(346, W, H, seeded());
    const quadrants = new Set();
    for (let i = 0; i < points.n; i++) quadrants.add(`${points.homeU[i] < 0.5}${points.homeV[i] < 0.5}`);
    expect(quadrants.size).toBe(4);
  });

  it('move slowly', () => {
    const W = 1920, H = 1080, n = 346, spacing = Math.sqrt((W * H) / n);
    const points = createPoints(n, W, H, seeded());
    const a = positions(points, 100, W, H, spacing), b = positions(points, 100 + 1 / 60, W, H, spacing);
    for (let i = 0; i < 2 * n; i++) expect(Math.abs(a[i] - b[i])).toBeLessThan(0.5);
  });
});

describe('colour', () => {
  it('keeps glow between 0 and 1', () => {
    for (let t = 0; t < 500; t += 13) {
      const g = glowAt(100, 200, t, 1920, 1080);
      expect(g).toBeGreaterThanOrEqual(0);
      expect(g).toBeLessThanOrEqual(1);
    }
  });

  it('never goes past the palette', () => {
    for (let t = 0; t < 300; t += 7) {
      const [r, g, b] = cellColor(1, 0.22, t * 3, t * 2, t, 1920, 1080);
      for (const channel of [r, g, b]) { expect(channel).toBeGreaterThanOrEqual(0); expect(channel).toBeLessThanOrEqual(255); }
    }
  });
});

describe('leaveProgress', () => {
  it('starts at Start and reaches the far corner last', () => {
    expect(leaveProgress(0, 0)).toBe(0);
    expect(leaveProgress(0, LEAVE_MS * 0.5)).toBeGreaterThan(leaveProgress(1, LEAVE_MS * 0.5));
    expect(leaveProgress(1, LEAVE_MS * 0.5)).toBe(0);
  });

  it('has fully dissolved every cell by the end', () => {
    for (const d of [0, 0.3, 0.7, 1]) expect(leaveProgress(d, LEAVE_MS)).toBe(1);
  });
});
