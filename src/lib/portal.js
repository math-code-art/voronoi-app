// The portal: a full-screen, slowly drifting Voronoi tessellation shown once per arrival.
//
// Cells are computed with d3-delaunay and filled as shapes, so they stay crisp at any screen
// size without a worker or WebGL. The pure helpers are exported on their own for testing.
// The screen itself is src/components/Portal.astro.

import { Delaunay } from 'd3-delaunay';

// ─── The signal the Lens and the tour wait on ────────────────────────
// The head script in Layout.astro sets this attribute before first paint:
//   'open'     the portal is up, waiting for Start
//   'leaving'  Start was pressed and the cells are dissolving
//   (absent)   no portal

export const PORTAL_ATTR = 'data-portal';
export const PORTAL_SEEN_KEY = 'vorolens-portal';

/**
 * Run `fn` once the portal reaches a stage, or straight away if it already has.
 * @param {'start'|'gone'} stage  'start': Start was pressed. 'gone': the page is fully usable.
 * @param {() => void} fn
 * @param {Document} doc
 */
export function afterPortal(stage, fn, doc = document) {
  const state = doc.documentElement.getAttribute(PORTAL_ATTR);
  const waiting = stage === 'start' ? state === 'open' : state === 'open' || state === 'leaving';
  if (!waiting) { fn(); return; }
  doc.addEventListener(`portal:${stage}`, () => fn(), { once: true });
}

export const isPortalUp = (doc = document) => doc.documentElement.hasAttribute(PORTAL_ATTR);

// ─── Points ──────────────────────────────────────────────────────────

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const AREA_PER_CELL = 6000;   // CSS px² per cell
const MIN_CELLS = 110, MAX_CELLS = 700;

/** How many cells suit a screen of this CSS size. */
export function cellCount(width, height) {
  return Math.max(MIN_CELLS, Math.min(MAX_CELLS, Math.round((width * height) / AREA_PER_CELL)));
}

const WANDER = 0.42;          // how far a point strays from home, as a share of the cell spacing
const OVERSCAN = 0.08;        // homes extend this far past the screen, so edges look like the middle
const CANDIDATES = 8;
const TAU = Math.PI * 2;

/**
 * Evenly spread homes, one per cell, each with its own slow wander. Wandering around a fixed
 * home keeps cells from collapsing or clumping however long the screen stays up.
 * Mitchell's best-candidate sampling: each new point is the farthest of a few random tries.
 */
export function createPoints(n, width, height, random = Math.random) {
  const homeU = new Float64Array(n), homeV = new Float64Array(n);
  const span = 1 + 2 * OVERSCAN;
  for (let i = 0; i < n; i++) {
    let bestU = 0, bestV = 0, bestD = -1;
    for (let c = 0; c < CANDIDATES; c++) {
      const u = random() * span - OVERSCAN, v = random() * span - OVERSCAN;
      let nearest = Infinity;
      for (let j = 0; j < i; j++) {
        const dx = (u - homeU[j]) * width, dy = (v - homeV[j]) * height;
        const d = dx * dx + dy * dy;
        if (d < nearest) nearest = d;
      }
      if (nearest > bestD) { bestD = nearest; bestU = u; bestV = v; }
    }
    homeU[i] = bestU; homeV[i] = bestV;
  }
  const speeds = (scale) => Float64Array.from({ length: n }, () => (TAU / (11 + random() * 13)) * scale);
  const phases = () => Float64Array.from({ length: n }, () => random() * TAU);
  return {
    n, homeU, homeV,
    speedA: speeds(1), speedB: speeds(0.618), speedC: speeds(0.87), speedD: speeds(0.51),
    phaseA: phases(), phaseB: phases(), phaseC: phases(), phaseD: phases(),
    shade: Float64Array.from({ length: n }, () => random()),      // each cell's own blue
    warmAt: Float64Array.from({ length: n }, () => 0.22 + random() * 0.5),   // how much glow it takes to turn gold
  };
}

/** Writes point `i`'s position at time `t` (seconds) to out[2i], out[2i + 1]. */
export function placePoint(points, i, t, width, height, spacing, out) {
  const { homeU, homeV, speedA, speedB, speedC, speedD, phaseA, phaseB, phaseC, phaseD } = points;
  const amp = spacing * WANDER;
  out[2 * i] = homeU[i] * width + amp * (0.6 * Math.sin(speedA[i] * t + phaseA[i]) + 0.4 * Math.sin(speedB[i] * t + phaseB[i]));
  out[2 * i + 1] = homeV[i] * height + amp * (0.6 * Math.sin(speedC[i] * t + phaseC[i]) + 0.4 * Math.sin(speedD[i] * t + phaseD[i]));
}

// ─── Colour ──────────────────────────────────────────────────────────
// Canvas needs numbers, so these repeat the UCLA tokens in global.css (as presets.js does).

const DARKEST = [0, 59, 92], DARKER = [0, 85, 135], BLUE = [39, 116, 174];
const AMBER = [150, 104, 12], GOLD = [255, 209, 0];   // amber keeps blue → gold from passing through olive
const MEMBRANE = 'rgba(139, 184, 232, 0.2)';

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Glow from two gold lights crossing the screen on slow, never-repeating paths. 0 to 1. */
export function glowAt(x, y, t, width, height) {
  const reach = Math.hypot(width, height) * 0.2;
  const lights = [
    [0.5 + 0.46 * Math.sin(t * 0.13 + 0.7), 0.5 + 0.46 * Math.sin(t * 0.091 + 2.1)],
    [0.5 + 0.46 * Math.sin(t * 0.073 + 3.9), 0.5 + 0.46 * Math.sin(t * 0.117 + 5.2)],
  ];
  let glow = 0;
  for (const [u, v] of lights) {
    const dx = x - u * width, dy = y - v * height;
    glow = Math.max(glow, Math.exp(-(dx * dx + dy * dy) / (reach * reach)));
  }
  return glow;
}

/** A cell's colour: its own shade of blue, turning amber then gold as a light passes over it. */
export function cellColor(shade, warmAt, x, y, t, width, height) {
  const swell = 0.5 + 0.5 * Math.sin(x / width * 5 + y / height * 3.4 + t * 0.21);
  const tone = clamp01(shade * 0.72 + swell * 0.28);
  const base = tone < 0.6 ? mix(DARKEST, DARKER, tone / 0.6) : mix(DARKER, BLUE, (tone - 0.6) / 0.4);
  const warmth = smoothstep(warmAt - 0.1, warmAt + 0.1, glowAt(x, y, t, width, height)) * (0.55 + shade * 0.4);
  return warmTo(base, warmth);
}

/** Blue to gold by way of amber. */
function warmTo(base, warmth) {
  return warmth < 0.5 ? mix(base, AMBER, warmth * 2) : mix(AMBER, GOLD, (warmth - 0.5) * 2);
}

const css = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

// ─── Leaving ─────────────────────────────────────────────────────────

export const LEAVE_MS = 1200;
const WAVE_SPREAD = 0.62;     // share of the time the wave takes to cross the screen

/** How far a cell has dissolved (0 to 1), given its distance from Start as a share of the farthest. */
export function leaveProgress(distance, elapsed) {
  return clamp01((elapsed / LEAVE_MS - distance * WAVE_SPREAD) / (1 - WAVE_SPREAD));
}

// ─── Scene ───────────────────────────────────────────────────────────

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ reducedMotion?: boolean }} options
 */
export function createPortalScene(canvas, { reducedMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, spacing = 1, points = null, coords = null, delaunay = null, voronoi = null;
  let raf = 0, last = 0, clock = Math.random() * 400, leaving = null;

  function build() {
    const cssW = canvas.clientWidth || 1, cssH = canvas.clientHeight || 1;
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    const nextW = Math.round(cssW * dpr), nextH = Math.round(cssH * dpr);
    if (nextW === W && nextH === H) return;
    const turned = points && (nextW > nextH) !== (W > H);
    W = canvas.width = nextW; H = canvas.height = nextH;
    // A browser bar sliding away only stretches the cells; turning the phone re-spreads them.
    if (!points || turned) points = createPoints(points?.n ?? cellCount(cssW, cssH), W, H);
    spacing = Math.sqrt((W * H) / points.n);
    coords = new Float64Array(points.n * 2);
    place();
    delaunay = new Delaunay(coords);
    voronoi = delaunay.voronoi([0, 0, W, H]);
  }

  function place() {
    for (let i = 0; i < points.n; i++) placePoint(points, i, clock, W, H, spacing, coords);
  }

  function retriangulate() {
    place();
    delaunay.update();
    voronoi.update();
  }

  function paintDrift() {
    ctx.fillStyle = css(DARKEST);
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < points.n; i++) {
      ctx.beginPath();
      voronoi.renderCell(i, ctx);
      ctx.fillStyle = css(cellColor(points.shade[i], points.warmAt[i], coords[2 * i], coords[2 * i + 1], clock, W, H));
      ctx.fill();
    }
    ctx.beginPath();
    voronoi.render(ctx);
    ctx.strokeStyle = MEMBRANE;
    ctx.lineWidth = Math.max(1, W > 1400 ? 1.5 : 1);
    ctx.stroke();
  }

  // Each cell shrinks to nothing as a wave passes outward from Start, flaring gold on its way.
  function paintLeaving(elapsed) {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = MEMBRANE;
    for (let i = 0; i < points.n; i++) {
      const polygon = voronoi.cellPolygon(i);
      if (!polygon) continue;
      let cx = 0, cy = 0;
      const corners = polygon.length - 1;
      for (let c = 0; c < corners; c++) { cx += polygon[c][0]; cy += polygon[c][1]; }
      cx /= corners; cy /= corners;

      const progress = leaveProgress(Math.hypot(cx - leaving.x, cy - leaving.y) / leaving.far, elapsed);
      if (progress >= 1) continue;
      const scale = 1 - progress * progress * progress;
      ctx.beginPath();
      for (let c = 0; c < corners; c++) {
        const px = cx + (polygon[c][0] - cx) * scale, py = cy + (polygon[c][1] - cy) * scale;
        if (c) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
      const base = cellColor(points.shade[i], points.warmAt[i], coords[2 * i], coords[2 * i + 1], clock, W, H);
      ctx.fillStyle = css(warmTo(base, Math.min(1, progress * 3)));
      ctx.fill();
      ctx.stroke();
    }
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (leaving) {
      const elapsed = now - leaving.t0;
      if (elapsed >= LEAVE_MS) { finishLeaving(); return; }
      clock += dt * Math.max(0, 1 - elapsed / 350);   // the drift calms as the wave sets off
      retriangulate();
      paintLeaving(elapsed);
    } else {
      clock += dt;
      retriangulate();
      paintDrift();
    }
    raf = requestAnimationFrame(frame);
  }

  function finishLeaving() {
    if (!leaving) return;
    const { done, safety } = leaving;
    clearTimeout(safety);
    leaving = null;
    stop();
    ctx.clearRect(0, 0, W, H);
    done();
  }

  function play() {
    if (raf || reducedMotion) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  return {
    /** Draws the first frame right away and, unless motion is reduced, starts drifting. */
    start() { build(); paintDrift(); play(); },
    pause: stop,
    play,
    resize() {
      build();
      if (!leaving) paintDrift();
    },
    /**
     * Dissolve outward from a point in CSS pixels, then call done. A hidden tab gets no animation
     * frames, so a timer guarantees the page is released regardless.
     */
    leave(from, done) {
      if (reducedMotion) { stop(); done(); return; }
      const k = W / (canvas.clientWidth || 1), x = from.x * k, y = from.y * k;
      const far = Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y));
      leaving = { x, y, far, t0: performance.now(), done, safety: setTimeout(finishLeaving, LEAVE_MS + 300) };
      play();
    },
  };
}
