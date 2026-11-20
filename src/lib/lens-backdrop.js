// Shared Lens/Tutorial tessellation. The original dark palette, geometry and speed
// stay together here. Light mode uses the same cells with quiet blue/cyan fills.

import { Delaunay } from 'd3-delaunay';
import { cellCount, createPoints, placePoint } from './portal.js';

// Canvas needs numbers, so the edge colour repeats --ucla-gold in global.css.
export const BACKDROP = { low: [6, 16, 26], high: [15, 36, 54], edge: [255, 209, 0] };
export const LIGHT_BACKDROP = {
  low: [250, 252, 254], high: [229, 242, 246], edge: [188, 214, 228], warmEdge: [224, 211, 168],
};

export const OUTLINED_SHARE = 0.2;
const GOLDEN = 0.618033988749895;
const FRAME_MS = 33;

/** Whether a cell has a visible outline. Golden-ratio steps spread the outlined cells evenly. */
export const isOutlined = (index) => (index * GOLDEN) % 1 < OUTLINED_SHARE;

/** A cell's fill: its own place between the two colours. */
export function backdropColor(shade, { low, high } = BACKDROP) {
  return [low[0] + (high[0] - low[0]) * shade, low[1] + (high[1] - low[1]) * shade, low[2] + (high[2] - low[2]) * shade];
}

/** Whether the page is currently in the dark theme, however it got there. */
export const isDarkTheme = (doc = document) => getComputedStyle(doc.documentElement).colorScheme.includes('dark');

const css = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ reducedMotion?: boolean, dark?: boolean }} options
 */
export function createBackdrop(canvas, { reducedMotion = false, dark = true } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let W = 0, H = 0, dpr = 1, spacing = 1, points = null, coords = null, delaunay = null, voronoi = null, outlined = null;
  let palette = dark ? BACKDROP : LIGHT_BACKDROP, disposed = false;
  let raf = 0, last = 0, lastPaint = 0, clock = Math.random() * 400, wanted = false;

  function build() {
    const cssW = canvas.clientWidth, cssH = canvas.clientHeight;
    if (!cssW || !cssH || disposed || !ctx) return;
    dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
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
    if (!outlined) outlined = Array.from({ length: points.n }, (_, i) => i).filter(isOutlined);
  }

  function place() {
    for (let i = 0; i < points.n; i++) placePoint(points, i, clock, W, H, spacing, coords);
  }

  function paint() {
    if (!points || !ctx || disposed) return;
    ctx.fillStyle = css(backdropColor(0.5, palette));   // hides the hairlines where filled cells meet
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < points.n; i++) {
      ctx.beginPath();
      voronoi.renderCell(i, ctx);
      ctx.fillStyle = css(backdropColor(points.shade[i], palette));
      ctx.fill();
    }
    ctx.beginPath();
    for (const i of outlined) {
      if (!palette.warmEdge || i % 7 !== 0) voronoi.renderCell(i, ctx);
    }
    ctx.strokeStyle = css(palette.edge);
    ctx.lineWidth = dpr;
    ctx.lineJoin = 'round';
    ctx.stroke();
    if (palette.warmEdge) {
      ctx.beginPath();
      for (const i of outlined) if (i % 7 === 0) voronoi.renderCell(i, ctx);
      ctx.strokeStyle = css(palette.warmEdge);
      ctx.stroke();
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - lastPaint < FRAME_MS) return;
    clock += Math.min(0.1, (now - last) / 1000);
    last = lastPaint = now;
    place();
    delaunay.update();
    voronoi.update();
    paint();
  }

  function halt() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function run() {
    if (raf || !wanted || reducedMotion || disposed || !points) return;
    last = lastPaint = performance.now() - FRAME_MS;
    raf = requestAnimationFrame(frame);
  }

  return {
    /** Draws one frame now, so the portal has something to reveal. */
    start() { build(); paint(); },
    /** @param {boolean} on  whether the background should currently be moving */
    setRunning(on) { wanted = on; if (on) run(); else halt(); },
    resize() { build(); paint(); run(); },
    setDark(on) {
      const next = on ? BACKDROP : LIGHT_BACKDROP;
      if (next === palette) return;
      palette = next;
      paint();
    },
    setReducedMotion(on) {
      reducedMotion = on;
      if (on) halt(); else run();
    },
    dispose() {
      disposed = true;
      halt();
      points = coords = delaunay = voronoi = outlined = null;
      canvas.width = canvas.height = 0;
    },
  };
}
