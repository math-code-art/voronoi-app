// Animated views of the mosaic: Grow (seeds appear coarse-to-fine), Relax (seeds glide to
// their centroids) and Breathe (relax repeatedly until the mosaic settles).
// `draw(moving)` is the caller's render; `moving` is true on in-between frames so the
// caller can render cheaply, and false on the final frame.
import { meanShift } from './voronoi/index.js';

const GROW_MS = 2500, RELAX_MS = 450, GROW_START = 6;
const SETTLED_PX = 0.05, MAX_BREATHS = 60;

export const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export function createMotion(mosaic, draw, { onBreatheChange } = {}) {
  let raf = 0, token = 0, timer = 0, breathing = false, breaths = 0;

  // Run one animation; starting another (or cancel()) abandons this one.
  function run(duration, onFrame, onDone) {
    cancelFrames();
    const my = token;
    if (prefersReducedMotion()) { onFrame(1, 1); onDone(); return; }
    const t0 = performance.now();
    const step = (now) => {
      if (my !== token) return;
      const t = Math.min(1, (now - t0) / duration);
      onFrame(easeOut(t), t);
      if (t < 1) raf = requestAnimationFrame(step); else onDone();
    };
    raf = requestAnimationFrame(step);
  }
  function cancelFrames() { token++; cancelAnimationFrame(raf); clearTimeout(timer); }

  function setBreathing(on) {
    if (breathing === on) return;
    breathing = on;
    if (onBreatheChange) onBreatheChange(on);
  }

  // Exponential growth in seed count reads as the mosaic sharpening at a steady pace.
  function grow() {
    setBreathing(false);
    const s = mosaic.s, N = s.n;
    run(GROW_MS, (_, t) => {
      const n = Math.min(N, Math.max(1, Math.round(GROW_START * Math.pow(N / GROW_START, t))));
      mosaic.partition(n);
      draw(t < 1);
    }, () => { mosaic.partition(N); mosaic.assign(); draw(false); });
  }

  function relax(done) {
    const s = mosaic.s, n = s.n;
    mosaic.partition();   // full seed set, in case a Grow was interrupted part-way
    mosaic.assign();
    const fromX = s.seedX.slice(0, n), fromY = s.seedY.slice(0, n);
    const to = mosaic.relaxTargets();
    const shift = meanShift(fromX, fromY, to.x, to.y, n);
    run(RELAX_MS, (e) => {
      for (let k = 0; k < n; k++) {
        s.seedX[k] = fromX[k] + (to.x[k] - fromX[k]) * e;
        s.seedY[k] = fromY[k] + (to.y[k] - fromY[k]) * e;
      }
      mosaic.partition();
      draw(e < 1);
    }, () => { mosaic.assign(); if (done) done(shift); });
  }

  function breatheStep() {
    relax((shift) => {
      breaths++;
      if (!breathing) return;
      if (shift < SETTLED_PX || breaths >= MAX_BREATHS) { setBreathing(false); return; }
      timer = setTimeout(breatheStep, prefersReducedMotion() ? 400 : 0);
    });
  }

  return {
    grow,
    relaxOnce() { setBreathing(false); relax(); },
    toggleBreathe() {
      if (breathing) { setBreathing(false); cancelFrames(); mosaic.assign(); draw(false); return; }
      setBreathing(true); breaths = 0; breatheStep();
    },
    // Stop whatever is animating (call before any change that resamples or reloads).
    stop() { setBreathing(false); cancelFrames(); },
  };
}
