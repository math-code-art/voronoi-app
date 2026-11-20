import { describe, it, expect } from 'vitest';
import { backdropColor, BACKDROP, isOutlined, OUTLINED_SHARE } from './lens-backdrop.js';

const channel = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// Text that sits directly on the background: --text and --muted in the dark theme.
const TEXT = [[231, 239, 247], [163, 182, 200]];

describe('backdrop colours', () => {
  it('keeps text readable on every cell', () => {
    for (let shade = 0; shade <= 1; shade += 0.05) {
      for (const text of TEXT) expect(contrast(text, backdropColor(shade))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('stays very dark, with edges that stand out', () => {
    expect(luminance(BACKDROP.high)).toBeLessThan(0.05);
    expect(luminance(BACKDROP.edge)).toBeGreaterThan(0.5);
  });
});

describe('isOutlined', () => {
  it('outlines some cells, not all, at about the intended share', () => {
    const n = 2000;
    let outlined = 0;
    for (let i = 0; i < n; i++) if (isOutlined(i)) outlined++;
    expect(outlined / n).toBeCloseTo(OUTLINED_SHARE, 1);
  });
});

describe('shared light palette', () => {
  it('keeps body and muted text readable on fills and restrained outlines', async () => {
    const { LIGHT_BACKDROP } = await import('./lens-backdrop.js');
    const colors = [LIGHT_BACKDROP.edge, LIGHT_BACKDROP.warmEdge];
    for (let shade = 0; shade <= 1; shade += .05) colors.push(backdropColor(shade, LIGHT_BACKDROP));
    for (const color of colors) for (const text of [[15, 34, 51], [74, 90, 106]]) {
      expect(contrast(text, color)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('scene resource lifecycle', () => {
  it('caps DPR, keeps static reduced-motion artwork, resumes one loop and releases its canvas', async () => {
    const { vi } = await import('vitest');
    const { createBackdrop } = await import('./lens-backdrop.js');
    const frames = new Map(); let serial = 0;
    vi.stubGlobal('requestAnimationFrame', fn => { frames.set(++serial, fn); return serial; });
    vi.stubGlobal('cancelAnimationFrame', id => frames.delete(id));
    vi.stubGlobal('devicePixelRatio', 4);
    const ctx = Object.fromEntries(['fillRect', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'fill', 'stroke'].map(name => [name, vi.fn()]));
    const canvas = { clientWidth: 390, clientHeight: 844, getContext: () => ctx };
    try {
      const scene = createBackdrop(canvas, { reducedMotion: true, dark: false });
      scene.start(); scene.setRunning(true);
      expect([canvas.width, canvas.height]).toEqual([780, 1688]);
      expect(ctx.fillRect).toHaveBeenCalled();
      expect(frames.size).toBe(0);
      scene.setReducedMotion(false); scene.setRunning(true); scene.setRunning(true);
      expect(frames.size).toBe(1);
      scene.setRunning(false); expect(frames.size).toBe(0);
      scene.setRunning(true); scene.dispose();
      expect(frames.size).toBe(0);
      expect([canvas.width, canvas.height]).toEqual([0, 0]);
      scene.resize(); scene.setRunning(true);
      expect(frames.size).toBe(0);
    } finally { vi.unstubAllGlobals(); }
  });
});
