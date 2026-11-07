import { describe, it, expect } from 'vitest';
import { createSeenStore, visibleSteps, placeCard, scrollOffset, unionRect, TOUR_KEY_PREFIX } from './tour.js';
import { ADAPTIVE_STEPS, SAM_STEPS, TOURS } from './steps.js';

function memoryStorage() {
  const map = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

describe('seen flag', () => {
  it('uses the vorolens-tour-<id> keys', () => {
    const s = memoryStorage();
    const store = createSeenStore(() => s);
    expect(store.has('adaptive')).toBe(false);
    store.mark('adaptive');
    expect(store.has('adaptive')).toBe(true);
    expect(store.has('sam')).toBe(false);
    expect([...s.map.keys()]).toEqual(['vorolens-tour-adaptive']);
    store.mark('sam');
    expect(s.map.has(`${TOUR_KEY_PREFIX}sam`)).toBe(true);
    store.clear('adaptive');
    expect(store.has('adaptive')).toBe(false);
  });

  it('treats blocked or missing storage as "not seen" without throwing', () => {
    const throwing = {
      getItem() { throw new Error('SecurityError'); },
      setItem() { throw new Error('QuotaExceeded'); },
      removeItem() { throw new Error('SecurityError'); },
    };
    for (const get of [() => throwing, () => null, () => { throw new Error('denied'); }]) {
      const store = createSeenStore(get);
      expect(() => store.mark('adaptive')).not.toThrow();
      expect(() => store.clear('adaptive')).not.toThrow();
      expect(store.has('adaptive')).toBe(false);
    }
  });

  it('ignores unrelated values under the key', () => {
    const s = memoryStorage();
    s.setItem('vorolens-tour-sam', 'nope');
    expect(createSeenStore(() => s).has('sam')).toBe(false);
  });
});

describe('step filtering', () => {
  it('drops steps whose target is hidden, keeping order', () => {
    const shown = new Set(['upload', 'mosaic', 'download']);
    const out = visibleSteps(ADAPTIVE_STEPS, (t) => (shown.has(t) ? [{}] : []));
    expect(out.map((s) => s.target)).toEqual(['upload', 'mosaic', 'download']);
  });

  it('accepts a single element or null from the resolver', () => {
    const out = visibleSteps(SAM_STEPS, (t) => (t === 'multi' ? {} : null));
    expect(out.map((s) => s.target)).toEqual(['multi']);
  });

  it('returns nothing when no target is on screen', () => {
    expect(visibleSteps(ADAPTIVE_STEPS, () => [])).toEqual([]);
  });

  it('has six Adaptive cards and the SAM cards from the plan, each with copy', () => {
    expect(ADAPTIVE_STEPS.map((s) => s.target)).toEqual(['upload', 'style', 'mosaic', 'motion', 'advanced', 'download']);
    expect(SAM_STEPS.map((s) => s.target)).toEqual(['upload', 'mosaic', 'multi', 'clear', 'download']);
    for (const step of [...TOURS.adaptive, ...TOURS.sam]) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.body.length).toBeGreaterThan(0);
    }
  });
});

describe('card placement', () => {
  const view = { width: 1000, height: 800, top: 0 };
  const card = { width: 300, height: 150 };
  const rect = (top, left, width = 100, height = 40) => ({ top, left, width, height });

  it('goes below the target when there is room', () => {
    const p = placeCard(rect(100, 400), card, view);
    expect(p.placement).toBe('below');
    expect(p.top).toBe(100 + 40 + 12);
    expect(p.left).toBe(450 - 150);
    expect(p.arrowX).toBe(150);
  });

  it('flips above near the bottom edge', () => {
    const p = placeCard(rect(700, 400), card, view);
    expect(p.placement).toBe('above');
    expect(p.top).toBe(700 - 12 - 150);
  });

  it('keeps clear of a sticky header when flipping', () => {
    // Without the header the card would fit above (top 38); with it, it must not go under it.
    expect(placeCard(rect(200, 400, 100, 470), card, view).top).toBe(38);
    const p = placeCard(rect(200, 400, 100, 470), card, { ...view, top: 60 });
    expect(p.top).toBeGreaterThanOrEqual(60 + 12);
  });

  it('picks the roomier side and stays on screen when neither fits', () => {
    const p = placeCard(rect(150, 400, 100, 560), card, view);
    expect(p.placement).toBe('above');
    expect(p.top).toBe(12);
    const q = placeCard(rect(50, 400, 100, 560), card, view);
    expect(q.placement).toBe('below');
    expect(q.top + card.height).toBeLessThanOrEqual(800 - 12);
  });

  it('clamps at the left and right edges and keeps the arrow on the target', () => {
    const l = placeCard(rect(100, 0, 40), card, view);
    expect(l.left).toBe(12);
    expect(l.arrowX).toBe(18);   // target centre is 8px in; arrow stays off the rounded corner
    const r = placeCard(rect(100, 940, 40), card, view);
    expect(r.left).toBe(1000 - 12 - 300);
    expect(r.arrowX).toBe(960 - r.left);
  });

  it('handles a screen narrower than the card', () => {
    const p = placeCard(rect(100, 50), card, { width: 280, height: 600 });
    expect(p.left).toBe(12);
  });
});

describe('scroll offset', () => {
  const view = { height: 800, top: 60 };

  it('does not scroll when target and card fit', () => {
    expect(scrollOffset({ top: 200, height: 40 }, 150, view)).toBe(0);
  });

  it('scrolls a target below the fold into view', () => {
    const dy = scrollOffset({ top: 1200, height: 40 }, 150, view);
    expect(dy).toBeGreaterThan(0);
    const top = 1200 - dy;
    expect(top).toBeGreaterThanOrEqual(72);
    expect(top + 40 + 12 + 150).toBeLessThanOrEqual(788);
  });

  it('keeps a docked target above the card', () => {
    const dy = scrollOffset({ top: 700, height: 100 }, 200, { height: 800, top: 60 }, { docked: true });
    const top = 700 - dy;
    expect(top + 100).toBeLessThanOrEqual(800 - 12 - 200 - 12);
    expect(top).toBeGreaterThanOrEqual(72);
  });

  it('lines a too-tall target up with the top', () => {
    expect(scrollOffset({ top: 500, height: 900 }, 150, view)).toBe(500 - 72);
  });
});

describe('unionRect', () => {
  it('covers every rect plus padding', () => {
    const u = unionRect([{ top: 10, left: 10, right: 50, bottom: 30 }, { top: 12, left: 60, right: 90, bottom: 40 }], 5);
    expect(u).toEqual({ top: 5, left: 5, right: 95, bottom: 45, width: 90, height: 40 });
    expect(unionRect([])).toBeNull();
  });
});
