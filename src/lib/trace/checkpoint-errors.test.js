import { afterEach, expect, it, vi } from 'vitest';
import { indexedDBBackend } from './checkpoint-store.js';
afterEach(() => vi.unstubAllGlobals());
it('rejects a synchronous IDB put failure without throwing from the asynchronous request handler', async () => {
  const full = new DOMException('full', 'QuotaExceededError');
  function request(result) {
    const r = { result };
    Object.defineProperty(r, 'onsuccess', { set(fn) { queueMicrotask(fn); } });
    return r;
  }
  const tx = { objectStore: () => ({ get: () => request(undefined), put() { throw full; } }), abort: vi.fn() };
  vi.stubGlobal('indexedDB', { open: () => request({ transaction: () => tx }) });
  await expect(indexedDBBackend().commit({ trace: { capturedAt: 1 } })).rejects.toBe(full);
  expect(tx.abort).toHaveBeenCalledOnce();
});
