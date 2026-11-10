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
