// Observation only: no random draws, assignments, colour transforms, or geometry here.
let serial = 0;
export function traceId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${++serial}`}`;
}
export function createExecutionTrace(enabled = true) {
  if (!enabled) return null;
  return {
    sourceId: null, runId: null, realizationId: null, renderRevision: 0,
    densityWeights: null, artifacts: {}, iterations: [], iterationCount: 0,
    pendingIteration: null, animation: { kind: 'idle', progress: 1, paused: false },
    source() { this.sourceId = traceId('image'); this.runId = null; this.lastRender = null; this.artifacts = {}; },
    sample() {
      this.runId = traceId('run'); this.realizationId = traceId('sites');
      this.iterations = []; this.iterationCount = 0; this.pendingIteration = null;
    },
    // weighting: 'density' or 'even', whichever average produced these targets.
    beginRelax(x, y, target, weighting) {
      this.pendingIteration = { beforeX: x.slice(), beforeY: y.slice(), targetX: target.x.slice(), targetY: target.y.slice(), weighting };
    },
    endRelax(x, y) {
      if (!this.pendingIteration) return;
      this.iterationCount++;
      this.iterations.push({ ...this.pendingIteration, afterX: x.slice(), afterY: y.slice(), iteration: this.iterationCount });
      if (this.iterations.length > 8) this.iterations.shift();
      this.pendingIteration = null;
    },
  };
}
const copy = value => value?.slice() ?? null;
export function maskIdentity(mask, sourceId) {
  if (!mask) return null;
  let hash = 2166136261;
  for (const value of mask) hash = Math.imul(hash ^ value, 16777619) >>> 0;
  return `${sourceId}:mask:${hash.toString(16)}`;
}

/** Freeze one coherent, already-rendered frame. The original engine owns all maths. */
export function captureComputation(mosaic, frame, ui) {
  const s = mosaic.s, t = mosaic.trace;
  if (!t?.lastRender || t.lastRender.runId !== t.runId || !s.grid || !frame.final) return null;
  const mask = copy(s.mask), sourceId = t.sourceId;
  const clone = value => value == null ? value : structuredClone(value);
  return {
    version: 1, runId: t.lastRender.runId, frameId: `${t.lastRender.runId}:${t.renderRevision}`,
    realizationId: t.realizationId, capturedAt: Date.now(), mode: ui.mode,
    ...(ui.computationResolution?{computationResolution:clone(ui.computationResolution)}:{}),
    source: { ...ui.source, id: sourceId, width: s.W, height: s.H, rgba: copy(s.rgba) },
    parameters: { brightnessWeight: t.densityWeights.wb, edgeWeight: t.densityWeights.we, seedCount: s.n, activeSeedCount: s.grid.next.length },
    style: { id: ui.styleId, label: ui.styleLabel, effective: clone(t.lastRender.style) },
    features: { luminance: copy(s.lum), edges: copy(s.edge) },
    density: copy(s.dens), cdf: copy(s.cdf),
    sites: { x: copy(s.seedX), y: copy(s.seedY) },
    sampledSites: clone(t.sampledSites),
    geometry: { width: t.artifacts.width, height: t.artifacts.height, labels: copy(t.artifacts.labels), triangles: copy(t.artifacts.triangles), trianglePoints: copy(t.artifacts.trianglePoints) },
    colors: { source: copy(s.colors), styled: copy(t.artifacts.colors) },
    selection: ui.mode === 'sam' ? { ...clone(ui.selection), id: maskIdentity(mask, sourceId), mask } : null,
    relaxation: { count: t.iterationCount, iterations: clone(t.iterations), pending: clone(t.pendingIteration) },
    animation: clone(t.animation), overlays: clone(ui.overlays),
    original: clone(frame.original), region: clone(frame.region), final: clone(frame.final),
  };
}

export function acceptsSamResult(message, sourceId, generation, promptCount) {
  if (message.sourceId !== sourceId) return false;
  return message.type !== 'mask' || (message.gen === generation && message.id != null && message.id >= 0 && message.id < promptCount);
}
