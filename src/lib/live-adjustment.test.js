import { afterEach, expect, it, vi } from 'vitest';
import { createLiveAdjustment } from './live-adjustment.js';

afterEach(() => vi.unstubAllGlobals());

function setup() {
  let callback;
  vi.stubGlobal('requestAnimationFrame', vi.fn(handler => { callback = handler; return 1; }));
  vi.stubGlobal('cancelAnimationFrame', vi.fn(() => { callback = null; }));
  const renderer = { invalidateLive: vi.fn(), flush: vi.fn() };
  const status = { textContent: 'Live preview' };
  const update = vi.fn();
  const adjustment = createLiveAdjustment({ renderer, status, update, available: () => true });
  return { renderer, status, update, adjustment, runFrame: () => callback?.() };
}

it('coalesces rapid slider input and clears the pending label only after presentation', () => {
  const { renderer, status, update, adjustment, runFrame } = setup();
  adjustment.schedule();
  adjustment.schedule();
  adjustment.presented();
  expect(status.textContent).toBe('Updating preview…');
  expect(renderer.invalidateLive).toHaveBeenCalledOnce();
  runFrame();
  expect(update).toHaveBeenCalledOnce();
  expect(update).toHaveBeenCalledWith(true);
  adjustment.presented();
  expect(status.textContent).toBe('Live preview');
});

it('commits an adjustment before capture and cancels its deferred callback', () => {
  const { renderer, update, adjustment, runFrame } = setup();
  adjustment.schedule();
  adjustment.flush();
  runFrame();
  expect(update).toHaveBeenCalledOnce();
  expect(update.mock.calls[0]).toEqual([]);
  expect(renderer.flush).toHaveBeenCalledOnce();
  expect(update.mock.invocationCallOrder[0]).toBeLessThan(renderer.flush.mock.invocationCallOrder[0]);
});
