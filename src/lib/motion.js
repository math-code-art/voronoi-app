// Animated views of the mosaic: Grow (seeds appear coarse-to-fine), Relax (seeds glide to
// their cells' centroids, weighted by the density unless the style relaxes evenly) and Breathe
// (relax repeatedly until the mosaic settles).
// `draw(moving)` is the caller's render; `moving` is true on in-between frames so the
// caller can render cheaply, and false on the final frame.
import { reducedMotion } from './motion-preference.js';
import { meanShift } from './voronoi/index.js';

const GROW_MS = 2500, RELAX_MS = 450, GROW_START = 6;
const SETTLED_PX = 0.05, MAX_BREATHS = 60;

export const prefersReducedMotion = () => reducedMotion();
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export function createMotion(mosaic, draw, { onBreatheChange } = {}) {
  let raf = 0, token = 0, timer = 0, breathing = false, breaths = 0;
  let suspended = false, resumeFrame = null, clock = null, resumeTimer = null, timerDue = 0, remainingDelay = 0;
  const describe = (kind, progress) => { if (mosaic.trace) mosaic.trace.animation = { kind, progress, paused: suspended }; };

  // Run one animation; starting another (or cancel()) abandons this one.
  function run(duration, onFrame, onDone, kind) {
    cancelFrames();
    const my = token;
    clock = { t0: performance.now(), pausedAt: suspended ? performance.now() : null };
    const complete = () => {
      resumeFrame = null; clock = null;
      onDone(); describe(breathing ? 'breathe' : 'idle', 1);
    };
    const step = (now) => {
      if (my !== token || suspended) return;
      const t = prefersReducedMotion() ? 1 : Math.min(1, (now - clock.t0) / duration);
      describe(kind, t);
      onFrame(easeOut(t), t);
      if (t < 1) raf = requestAnimationFrame(step); else complete();
    };
    resumeFrame = () => {
      if (prefersReducedMotion()) step(performance.now());
      else raf = requestAnimationFrame(step);
    };
    if (!suspended) resumeFrame();
  }
  function cancelFrames() {
    token++; cancelAnimationFrame(raf); clearTimeout(timer);
    resumeFrame = null; resumeTimer = null; clock = null;
  }
  function queueBreath() {
    remainingDelay = prefersReducedMotion() ? 400 : 0;
    resumeTimer = () => {
      timerDue = performance.now() + remainingDelay;
      timer = setTimeout(() => { resumeTimer = null; breatheStep(); }, remainingDelay);
    };
    if (!suspended) resumeTimer();
  }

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
    }, () => { mosaic.partition(N); mosaic.assign(); draw(false); }, 'grow');
  }

  function relax(done) {
    const s = mosaic.s, n = s.n;
    mosaic.partition();   // full seed set, in case a Grow was interrupted part-way
    mosaic.assign();
    const fromX = s.seedX.slice(0, n), fromY = s.seedY.slice(0, n);
    const to = mosaic.relaxTargets();
    const shift = meanShift(fromX, fromY, to.x, to.y, n);
    mosaic.trace?.beginRelax(fromX, fromY, to, s.acc.weighting);
    run(RELAX_MS, (e) => {
      for (let k = 0; k < n; k++) {
        s.seedX[k] = fromX[k] + (to.x[k] - fromX[k]) * e;
        s.seedY[k] = fromY[k] + (to.y[k] - fromY[k]) * e;
      }
      mosaic.partition();
      draw(e < 1);
    }, () => { mosaic.assign(); mosaic.trace?.endRelax(s.seedX, s.seedY); if (done) done(shift); }, breathing ? 'breathe' : 'relax');
  }

  function breatheStep() {
    relax((shift) => {
      breaths++;
      if (!breathing) return;
      if (shift < SETTLED_PX || breaths >= MAX_BREATHS) { setBreathing(false); return; }
      queueBreath();
    });
  }

  return {
    grow,
    relaxOnce() { setBreathing(false); relax(); },
    toggleBreathe() {
      if (breathing) { setBreathing(false); cancelFrames(); mosaic.assign(); draw(false); describe('idle', 1); return; }
      setBreathing(true); breaths = 0; breatheStep();
    },
    // Stop whatever is animating (call before any change that resamples or reloads).
    stop() { setBreathing(false); cancelFrames(); describe('idle', 1); },
    // Navigation pauses the existing animation clock, never resamples or restarts a run.
    suspend() {
      if (suspended) return;
      suspended = true; cancelAnimationFrame(raf); clearTimeout(timer);
      if (clock) clock.pausedAt = performance.now();
      if (resumeTimer) remainingDelay = Math.max(0, timerDue - performance.now());
      if (mosaic.trace) mosaic.trace.animation.paused = true;
    },
    resume() {
      if (!suspended) return;
      suspended = false;
      if (clock?.pausedAt != null) { clock.t0 += performance.now() - clock.pausedAt; clock.pausedAt = null; }
      if (mosaic.trace) mosaic.trace.animation.paused = false;
      if (resumeFrame) resumeFrame(); else if (resumeTimer) resumeTimer();
    },
  };
}
