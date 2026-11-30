/** Coalesce native slider input and commit any queued adjustment before capture or suspension. */
export function createLiveAdjustment({ renderer, available, update, status, stopMotion = () => {} }) {
  let frame = null;
  function cancelQueued() {
    if (frame === null) return;
    cancelAnimationFrame(frame);
    frame = null;
  }
  function schedule() {
    if (!available() || frame !== null) return;
    if (status && status.textContent !== 'Updating preview…') {
      status.textContent = 'Updating preview…';
    }
    stopMotion();
    renderer.invalidateLive();
    frame = requestAnimationFrame(() => {
      frame = null;
      update(true);
    });
  }
  function flush() {
    if (frame !== null) {
      cancelQueued();
      update();
    }
    renderer.flush();
  }
  function presented() {
    if (frame === null && status && status.textContent !== 'Live preview') {
      status.textContent = 'Live preview';
    }
  }
  return { schedule, cancelQueued, flush, presented };
}
