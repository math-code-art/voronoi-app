import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseReadingAnchor, anchoredScroll } from './reading-anchor.js';
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
const region = { top: 180, bottom: 750, main: [{ selector: '#trace-reading', top: 200, bottom: 470 }] };
describe('reading anchors', () => {
  it('keeps a visible math heading in place', () => {
    expect(chooseReadingAnchor({ ...region, math: { top: 240, bottom: 1200 } })).toEqual({ selector: '#trace-math', y: 240 });
  });
  it('brings the next explanation below sticky navigation when reading deeply', () => {
    expect(chooseReadingAnchor({ ...region, math: { top: -420, bottom: 1100 } })).toEqual({ selector: '#trace-math', y: 180 });
  });
  it('does not jump from the main picture to expanded math further down', () => {
    expect(chooseReadingAnchor({ ...region, math: { top: 710, bottom: 1500 } })).toEqual({ selector: '#trace-reading', y: 200 });
  });
  it('leaves footer readers alone', () => {
    expect(chooseReadingAnchor({ ...region, main: [], math: { top: -900, bottom: 50 } })).toBeNull();
  });
  it('compensates changed content above an anchor and respects document limits', () => {
    expect(anchoredScroll({ scroll: 600, actual: 400, desired: 200, maximum: 2000 })).toBe(800);
    expect(anchoredScroll({ scroll: 600, actual: 400, desired: 200, maximum: 700 })).toBe(700);
    expect(anchoredScroll({ scroll: 0, actual: 100, desired: 300, maximum: 700 })).toBe(0);
  });
});
describe('tab-level math preference', () => {
  it('defaults collapsed and accepts a same-result legacy preference once', async () => {
    vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: vi.fn() });
    const p = await import('./tutorial-preferences.js');
    expect(p.readMathPreference()).toBe(false);
    expect(p.readMathPreference(true)).toBe(true);
    p.saveMathPreference(false);
    expect(p.readMathPreference(true)).toBe(false);
  });
  it('retains the latest explicit choice across results and persists only the preference', async () => {
    const setItem = vi.fn();
    vi.stubGlobal('sessionStorage', { getItem: () => null, setItem });
    const p = await import('./tutorial-preferences.js');
    p.saveMathPreference(true);
    expect(p.readMathPreference(false)).toBe(true);
    expect(JSON.parse(setItem.mock.calls[0][1])).toEqual({ mathExpanded: true });
    p.saveMathPreference(false);
    expect(p.readMathPreference(true)).toBe(false);
  });
  it('reads a tab preference after refresh', async () => {
    vi.stubGlobal('sessionStorage', { getItem: () => '{"mathExpanded":true}' });
    expect((await import('./tutorial-preferences.js')).readMathPreference(false)).toBe(true);
  });
  it('supports restricted storage without losing the explicit choice during navigation', async () => {
    vi.stubGlobal('sessionStorage', { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } });
    const p = await import('./tutorial-preferences.js');
    expect(p.readMathPreference()).toBe(false);
    p.saveMathPreference(true);
    expect(p.readMathPreference()).toBe(true);
  });
  it('hides absent content without modifying the preference', async () => {
    const p = await import('./tutorial-preferences.js');
    p.saveMathPreference(true);
    expect(p.hasMathContent({ what: '', how: [], equations: [], why: [] })).toBe(false);
    expect(p.hasMathContent({ how: ['Actual explanation'] })).toBe(true);
    expect(p.readMathPreference()).toBe(true);
  });
});
