// The adaptive-sampling Voronoi mosaic pipeline, shared by every view of it:
//   source image -> density field -> weighted seeds -> nearest-seed partition -> Lloyd
// No DOM access here, so it runs the same on the main thread, in a Worker, or in tests.
import { computeLuminance, computeEdges, computeDensity } from './field.js';
import { sampleSeeds, sampleSeedColors } from './sampling.js';
import { buildGrid } from './partition.js';
import { assignLabels, centroids, snapIntoMask } from './lloyd.js';
import { renderMosaic } from './render.js';
import { createExecutionTrace } from '../trace/engine.js';

export * from './field.js';
export * from './sampling.js';
export * from './partition.js';
export * from './lloyd.js';
export * from './render.js';
export * from './styles.js';

export function createMosaic({ trace: observe = true } = {}) {
  const trace = createExecutionTrace(observe);
  const s = {
    W: 0, H: 0, npx: 0, rgba: null,
    lum: null, edge: null, dens: null, cdf: null, label: null,
    mask: null, wb: 0.6, we: 0.4, style: null,
    seedX: new Float32Array(0), seedY: new Float32Array(0), n: 0,
    colors: null, grid: null, acc: null,
  };

  return {
    s, trace,

    // New source pixels (RGBA, W x H working resolution): reallocate and recompute L and E.
    setSource(rgba, W, H) {
      trace?.source();
      s.W = W; s.H = H; s.npx = W * H; s.rgba = rgba;
      s.lum = new Float32Array(s.npx); s.edge = new Float32Array(s.npx);
      s.dens = new Float32Array(s.npx); s.cdf = new Float32Array(s.npx); s.label = new Int32Array(s.npx);
      computeLuminance(rgba, s.npx, s.lum);
      computeEdges(s.lum, W, H, s.edge);
    },

    // Restrict sampling, labels and rendering to mask[i] = 1 (null = whole image).
    setMask(mask) { s.mask = mask; },
    setWeights(wb, we) { s.wb = wb; s.we = we; },
    setStyle(style) { s.style = style; },
    updateDensity() { computeDensity(s.lum, s.edge, s.wb, s.we, s.mask, s.dens, s.cdf); if (trace) trace.densityWeights = { wb: s.wb, we: s.we }; },

    resample(N, rand) {
      const { x, y } = sampleSeeds(s.cdf, s.W, N, rand);
      s.seedX = x; s.seedY = y; s.n = N;
      trace?.sample();
      if (trace) trace.sampledSites = { x: x.slice(), y: y.slice() };
    },

    // Spatial index + colours for the first n seeds (n < s.n while the mosaic is growing).
    partition(n = s.n) {
      s.grid = buildGrid(s.seedX, s.seedY, n, s.W, s.H);
      s.colors = sampleSeedColors(s.rgba, s.W, s.H, s.seedX, s.seedY, n);
    },

    // Per-pixel labels + centroid sums for the current partition (needed before relaxTargets).
    // Relaxing follows the density, so detailed areas keep their smaller cells, unless the style
    // asks for even cells (Honeycomb).
    assign() {
      const even = s.style?.relax === 'even';
      s.acc = assignLabels(s.grid, s.W, s.H, s.mask, s.label, even ? null : s.dens);
      s.acc.weighting = even ? 'even' : 'density';
    },

    relaxTargets() {
      const t = centroids(s.seedX, s.seedY, s.acc);
      if (s.mask) snapIntoMask(t.x, t.y, s.mask, s.W, s.H);
      return t;
    },

    render(out) {
      const result = renderMosaic(s.grid, s.colors, s.W, s.H, out, s.mask, s.style, trace?.artifacts);
      if (trace) { trace.renderRevision++; trace.lastRender = { runId: trace.runId, style: s.style ? structuredClone(s.style) : null }; }
      return result;
    },
  };
}
