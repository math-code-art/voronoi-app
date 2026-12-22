import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createHintTimer, HOVER_MS } from './button-hints.js';

describe('button hints', () => {
  let shown, timer;
  beforeEach(() => {
    vi.useFakeTimers(); shown = null;
    timer = createHintTimer({ show: t => { shown = t; }, hide: () => { shown = null; } });
  });
  afterEach(() => vi.useRealTimers());

  it('waits before showing on hover', () => {
    timer.enter('grow'); vi.advanceTimersByTime(HOVER_MS - 1); expect(shown).toBe(null);
    vi.advanceTimersByTime(1); expect(shown).toBe('grow');
  });
  it('never shows if the mouse only passes over', () => {
    timer.enter('grow'); vi.advanceTimersByTime(500); timer.leave(); vi.advanceTimersByTime(5000);
    expect(shown).toBe(null);
  });
  it('shows at once on keyboard focus and closes on Escape', () => {
    timer.focus('relax'); expect(shown).toBe('relax');
    timer.close(); expect(shown).toBe(null);
  });
  it('stays open while the mouse moves onto the text', () => {
    timer.focus('relax'); timer.leave(); vi.advanceTimersByTime(100); timer.stay(); vi.advanceTimersByTime(5000);
    expect(shown).toBe('relax');
    timer.leave(); vi.advanceTimersByTime(200); expect(shown).toBe(null);
  });
  it('shows one hint at a time', () => {
    timer.focus('grow'); timer.enter('relax'); expect(shown).toBe(null);
    vi.advanceTimersByTime(HOVER_MS); expect(shown).toBe('relax');
  });
});
