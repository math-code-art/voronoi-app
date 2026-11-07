import { samplingDistribution, siteMovement } from './sampling-inspection.js';
import { chanceMaximum } from './chance-map.js';

const cache = new WeakMap();
const fingerprint = array => {
  if (!array) return null;
  let hash = 2166136261;
  for (const byte of new Uint8Array(array.buffer, array.byteOffset, array.byteLength)) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  return hash.toString(16);
};

// Read-only evidence, not another placement algorithm. Rank ALL positive-density
// locations before looking at observed points. This avoids handpicked patches and
// avoids measuring the mask's excluded area as an apparent adaptive advantage.
export function placementEvidence(t, distribution = samplingDistribution(t)) {
  if (cache.has(t)) return cache.get(t);
  const p = distribution.probabilities, maximum = chanceMaximum(p), points = t.sampledSites;
  const eligible = Array.from(p.keys()).filter(i => t.density[i] > 0).sort((a, b) => p[b] - p[a] || a - b);
  const rank = new Int32Array(p.length).fill(-1);
  eligible.forEach((i, k) => { rank[i] = k; });
  const half = eligible.length / 2, group = () => ({ area: half, mass: 0, expected: 0, observed: points ? 0 : null });
  const higher = group(), lower = group(), blue = { area: 0, mass: 0, observed: points ? 0 : null };
  let zeroCenters = 0, outsideEligible = 0, outsideEligibleMass = 0, outsideImage = 0, darkness = 0, edges = 0, floor = 0;
  for (let i = 0; i < p.length; i++) {
    if (rank[i] >= 0) {
      // With an odd number of pixels, divide the median pixel vertically:
      // its left half belongs to higher, right half to lower. Jitter is uniform.
      const share = Math.max(0, Math.min(1, half - rank[i]));
      higher.mass += p[i] * share; lower.mass += p[i] * (1 - share);
      const d = t.parameters.brightnessWeight * (1 - t.features.luminance[i]), e = t.parameters.edgeWeight * t.features.edges[i];
      darkness += d; edges += e; floor += Math.max(0, 1e-6 - d - e);
    } else outsideEligibleMass += p[i];
    if (p[i] > 0 && p[i] < maximum * .5) { blue.area++; blue.mass += p[i]; }
  }
  if (points) for (let k = 0; k < points.x.length; k++) {
    const x = points.x[k], y = points.y[k];
    if (x < 0 || y < 0 || x >= t.source.width || y >= t.source.height) { outsideImage++; continue; }
    const i = Math.floor(y) * t.source.width + Math.floor(x);
    if (p[i] === 0) zeroCenters++;
    if (p[i] > 0 && p[i] < maximum * .5) blue.observed++;
    if (rank[i] < 0) { outsideEligible++; continue; }
    const share = Math.max(0, Math.min(1, half - rank[i]));
    if (share === 1 || (share > 0 && x - Math.floor(x) < share)) higher.observed++;
    else lower.observed++;
  }
  const n = points?.x.length ?? t.parameters.seedCount;
  higher.expected = n * higher.mass; lower.expected = n * lower.mass;
  const evidence = {
    runId: t.runId, frameId: t.frameId, realizationId: t.realizationId, n, hasOriginal: !!points, moved: siteMovement(t).moved,
    eligiblePixels: eligible.length, higher, lower, blue, zeroCenters, outsideEligible, outsideEligibleMass, outsideImage,
    expectedDensityRatio: lower.mass ? higher.mass / lower.mass : null,
    observedDensityRatio: lower.observed ? higher.observed / lower.observed : null,
    // Raw density contributions describe weighting, not fractions of point count.
    contributions: t.selection && !t.selection.mask.some(Boolean) ? null : { darkness, edges, floor },
    fingerprints: Object.fromEntries(Object.entries({ source: t.source.rgba, mask: t.selection?.mask, density: t.density, cdf: t.cdf, sampledX: points?.x, sampledY: points?.y, currentX: t.sites.x, currentY: t.sites.y, labels: t.geometry.labels, final: t.final.rgba }).map(([key, array]) => [key, fingerprint(array)])),
  };
  cache.set(t, evidence); return evidence;
}

export function placementCopy(evidence) {
  const { higher, lower, blue, n } = evidence;
  const percent = value => `${Math.round(value * 100)}%`;
  return {
    blue: blue.mass > 0
      ? `A lower chance at each place can add up over a large area. Here blue holds ${percent(blue.mass)} of the total chance${evidence.hasOriginal ? ` and received ${blue.observed} of the ${n} points${evidence.moved ? ' when they were first placed' : ''}` : ''}.`
      : 'The colors compare the chance at one location with another. They do not count points across a whole area.',
    comparison: 'Each row covers half of the space available for points, grouped by its chances. These groups can include blue places too. The guide is the average count over many possible placements.',
    outcome: higher.mass === lower.mass
      ? 'The guide gives both halves the same share. It does not set a fixed arrangement.'
      : `The higher-chance half holds ${percent(higher.mass / (higher.mass + lower.mass))} of the chance across these locations. ${evidence.hasOriginal && higher.observed <= lower.observed ? 'This picture does not have more points in that half.' : 'The counts above show what this picture actually received.'}`,
    exception: evidence.zeroCenters || evidence.outsideImage || evidence.outsideEligible
      ? `${evidence.zeroCenters} point center${evidence.zeroCenters===1?' falls':'s fall'} on zero-chance locations; ${evidence.outsideImage} lie on or beyond the image boundary; ${evidence.outsideEligible} fall outside the positive-weight area. These recorded coordinates are kept unchanged. Explore the math explains the sampler’s boundary limitations.`
      : '',
  };
}
