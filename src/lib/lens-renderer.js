// Decides where each Lens frame is painted.
//   Moving frames (Grow, Relax, Breathe, slider drags) go to a worker at 512 px. Only the newest
//   waiting frame is kept, so a slow device drops frames instead of falling behind.
//   Settled frames are painted synchronously at 512 px: that is the frame the Tutorial captures.
//   Once nothing has changed for a moment, the worker paints one sharper copy for display and download.
// Without a working Worker, every frame is painted synchronously and there is no sharp copy.
export const SHARP_LONG = 2048;
const SETTLE_MS = 250;

function spawnWorker() {
  try { return new Worker(new URL('../components/workers/mosaic.worker.js', import.meta.url), { type: 'module' }); }
  catch { return null; }
}

export function createLensRenderer({ mosaic, size, paintNow, present, presentSharp, clearSharp, worker = spawnWorker(), workerFactory = spawnWorker, sharpLong = SHARP_LONG, settleMs = SETTLE_MS }) {
  let suspended = false, requireLatest = false;
  let alive = !!worker, dirty = false, nextId = 0, epoch = 0, version = 0;
  let inFlight = null, pendingLive = null, pendingSharp = null, timer = 0, sharpShown = false;

  function job(kind, MW, MH) {
    const s = mosaic.s, n = s.grid.next.length;
    return {
      id: ++nextId, epoch, version, kind, W: s.W, H: s.H, MW, MH, n,
      seedX: s.seedX.slice(0, n), seedY: s.seedY.slice(0, n), colors: s.colors.slice(0, n * 3),
      mask: s.mask ? s.mask.slice() : null, style: s.style,
    };
  }

  function pump() {
    if (inFlight || !alive || suspended) return;
    const next = pendingLive ?? pendingSharp;
    if (!next) return;
    if (next === pendingLive) pendingLive = null; else pendingSharp = null;
    inFlight = next;
    worker.postMessage(next);
  }

  function paintSync() { epoch++; pendingLive = null; dirty = false; paintNow(); }

  function fail(event) {
    event?.preventDefault?.();
    worker?.terminate?.();worker=null;
    alive = false; inFlight = null; pendingLive = null; pendingSharp = null;
    if (dirty) paintSync();
  }

  function onResult({ data }) {
    try {
      const done = inFlight; inFlight = null;
      if (suspended) return;
      if (data.error || !done || !data.bitmap) { fail(); return; }
      const current = done.kind === 'live'
        ? done.epoch === epoch && (!requireLatest || done.version === version)
        : done.version === version;
      if (current) {
        if (done.kind === 'live') present(data.bitmap, done, data);
        else { presentSharp(data.bitmap, done, data); sharpShown = true; }
      }
    } finally { data.bitmap?.close(); pump(); }
  }

  function attach(currentWorker) {
    if (!currentWorker) return;
    currentWorker.onmessage = event => {
      if (currentWorker === worker) onResult(event);
      else event.data.bitmap?.close();
    };
    currentWorker.onerror = event => {
      if (currentWorker === worker) fail(event);
    };
  }
  attach(worker);

  function sharpen() {
    if (suspended || !alive || !mosaic.s.grid) return;
    const { MW, MH } = size(), scale = sharpLong / Math.max(MW, MH);
    if (scale <= 1) return;
    pendingSharp = job('sharp', Math.round(MW * scale), Math.round(MH * scale));
    pump();
  }

  function settle() { if (dirty) paintSync(); sharpen(); }

  return {
    suspend() {
      this.flush(); suspended = true; epoch++; version++; clearTimeout(timer);
      worker?.terminate?.(); worker = null; alive = false;
      inFlight = pendingLive = pendingSharp = null; sharpShown = false; clearSharp();
    },
    resume() {
      if (!suspended) return; suspended = false; worker = workerFactory(); alive = !!worker;
      attach(worker);
      sharpen();
    },
    invalidateLive() {
      // Input is already newer than any queued bitmap, even before the next animation frame.
      epoch++; version++; clearTimeout(timer);
      pendingLive = pendingSharp = null;
    },
    draw(moving, { latestOnly = false } = {}) {
      requireLatest = latestOnly;
      if (suspended) { dirty = true; return; }
      version++;
      clearTimeout(timer);
      pendingSharp = null;
      if (sharpShown) { sharpShown = false; clearSharp(); }
      if (moving && alive) { dirty = true; pendingLive = job('live', size().MW, size().MH); pump(); }
      else paintSync();
      timer = setTimeout(settle, settleMs);
    },
    // Make the canvas and the trace match the engine's current state, right now.
    flush() { if (dirty) paintSync(); },
    sharpen,
    sharpReady: () => sharpShown,
  };
}
