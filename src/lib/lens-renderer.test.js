import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createLensRenderer } from './lens-renderer.js';

function setup(overrides = {}) {
  const worker = { sent: [], postMessage(j) { this.sent.push(j); } };
  const bitmap = () => ({ close: vi.fn() });
  const mosaic = { s: { W: 10, H: 10, n: 2, seedX: Float32Array.of(1, 2), seedY: Float32Array.of(3, 4), colors: new Uint8Array(6), mask: null, style: null, grid: { next: new Int32Array(2) } } };
  const cb = { paintNow: vi.fn(), present: vi.fn(), presentSharp: vi.fn(), clearSharp: vi.fn() };
  const renderer = createLensRenderer({ mosaic, size: () => ({ MW: 512, MH: 256 }), worker, ...cb, ...overrides });
  const reply = (extra = {}) => worker.onmessage({ data: { bitmap: bitmap(), ...extra } });
  return { worker, mosaic, renderer, reply, ...cb };
}

describe('createLensRenderer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('paints settled frames synchronously and moving frames in the worker', () => {
    const t = setup();
    t.renderer.draw(false);
    expect(t.paintNow).toHaveBeenCalledTimes(1);
    expect(t.worker.sent).toHaveLength(0);
    t.renderer.draw(true);
    expect(t.paintNow).toHaveBeenCalledTimes(1);
    expect(t.worker.sent[0]).toMatchObject({ kind: 'live', MW: 512, MH: 256, n: 2 });
  });

  it('snapshots the seeds, so later motion cannot change a queued frame', () => {
    const t = setup();
    t.renderer.draw(true);
    t.mosaic.s.seedX[0] = 99;
    expect(t.worker.sent[0].seedX[0]).toBe(1);
  });

  it('keeps one frame in flight and only the newest waiting frame', () => {
    const t = setup();
    t.renderer.draw(true);
    t.mosaic.s.seedX[0] = 5; t.renderer.draw(true);
    t.mosaic.s.seedX[0] = 6; t.renderer.draw(true);
    expect(t.worker.sent).toHaveLength(1);
    t.reply();
    expect(t.worker.sent).toHaveLength(2);
    expect(t.worker.sent[1].seedX[0]).toBe(6);
  });

  it('drops a worker frame that arrives after a synchronous paint', () => {
    const t = setup();
    t.renderer.draw(true);
    t.renderer.draw(false);
    t.reply();
    expect(t.present).not.toHaveBeenCalled();
  });

  it('flush paints only when a worker frame is the latest thing drawn', () => {
    const t = setup();
    t.renderer.draw(true);
    t.renderer.flush(); t.renderer.flush();
    expect(t.paintNow).toHaveBeenCalledTimes(1);
  });

  it('settles a moving frame, then paints one sharp copy scaled from the long side', () => {
    const t = setup();
    t.renderer.draw(true);
    t.reply();
    vi.advanceTimersByTime(300);
    expect(t.paintNow).toHaveBeenCalledTimes(1);
    expect(t.worker.sent[1]).toMatchObject({ kind: 'sharp', MW: 2048, MH: 1024 });
    t.reply();
    expect(t.presentSharp).toHaveBeenCalledTimes(1);
    expect(t.renderer.sharpReady()).toBe(true);
  });

  it('hides the sharp copy on the next frame and ignores one that is out of date', () => {
    const t = setup();
    t.renderer.draw(false);
    vi.advanceTimersByTime(300);
    t.renderer.draw(true);
    t.reply();
    expect(t.presentSharp).not.toHaveBeenCalled();
    t.renderer.draw(false);
    vi.advanceTimersByTime(300);
    t.reply(); // the older moving frame, dropped
    t.reply(); // the sharp copy
    expect(t.renderer.sharpReady()).toBe(true);
    t.renderer.draw(false);
    expect(t.clearSharp).toHaveBeenCalledTimes(1);
    expect(t.renderer.sharpReady()).toBe(false);
  });

  it('falls back to synchronous painting when the worker fails or is missing', () => {
    const t = setup();
    t.renderer.draw(true);
    t.worker.onerror();
    expect(t.paintNow).toHaveBeenCalledTimes(1);
    t.renderer.draw(true);
    expect(t.paintNow).toHaveBeenCalledTimes(2);
    expect(t.worker.sent).toHaveLength(1);

    const none = setup({ worker: null });
    none.renderer.draw(true);
    expect(none.paintNow).toHaveBeenCalledTimes(1);
  });
});

it('closes bitmaps on failed presentation and cancels hidden sharp work',()=>{
 const close=vi.fn(),terminate=vi.fn(),t=setup({present:()=>{throw Error('paint-failed');}});t.worker.terminate=terminate;
 t.renderer.draw(true);expect(()=>t.worker.onmessage({data:{bitmap:{close}}})).toThrow('paint-failed');expect(close).toHaveBeenCalledOnce();
 t.renderer.suspend();expect(terminate).toHaveBeenCalledOnce();expect(t.clearSharp).toHaveBeenCalled();expect(t.renderer.sharpReady()).toBe(false);
 // A reply already queued when navigation suspended the worker must still close.
 const staleClose=vi.fn();t.worker.onmessage({data:{bitmap:{close:staleClose}}});expect(staleClose).toHaveBeenCalledOnce();
});

it('shows the in-flight live frame during a drag, then the newest one', () => {
  const t = setup();
  t.renderer.draw(true);
  t.renderer.draw(true);
  t.reply();
  expect(t.present).toHaveBeenCalledOnce();
  t.reply();
  expect(t.present).toHaveBeenCalledTimes(2);
  expect(t.present.mock.calls[1][1].id).toBe(2);
});

it('keeps the in-flight live frame when input arrives, but drops queued work', () => {
  vi.useFakeTimers();
  const t = setup();
  t.renderer.draw(true);
  t.renderer.draw(true);
  t.renderer.invalidateLive();
  t.reply();
  expect(t.present).toHaveBeenCalledOnce();
  vi.runAllTimers();
  vi.useRealTimers();
  expect(t.worker.sent).toHaveLength(1);
});

it('never shows a live frame painted before a synchronous paint', () => {
  const t = setup();
  t.renderer.draw(true);
  t.renderer.draw(false);
  t.reply();
  expect(t.present).not.toHaveBeenCalled();
});

it('closes a terminated worker reply without consuming the active worker job', () => {
  const replacement = { postMessage: vi.fn() };
  const t = setup({ workerFactory: () => replacement });
  t.renderer.draw(true);
  t.renderer.suspend();
  t.renderer.resume();
  const stale = { close: vi.fn() };
  t.worker.onmessage({ data: { bitmap: stale } });
  expect(stale.close).toHaveBeenCalledOnce();
  replacement.onmessage({ data: { bitmap: { close: vi.fn() } } });
  expect(t.presentSharp).toHaveBeenCalledOnce();
});
