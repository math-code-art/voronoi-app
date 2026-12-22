// How visibly adaptive is the Lens on the default photo?
//
// Runs the real engine (src/lib/voronoi) on sam_sample2.jpg at the Lens's 440 px working grid and
// reports how much more crowded the points are on the hummingbird than on the background:
//   ratio = (points per pixel inside the bird) / (points per pixel outside it)
// 1 means no adaptation at all. The bird outline is a real SAM selection (bird-mask.json).
//
// "expected" is exact: the share of density inside the bird, which is what sampling draws from.
// "sampled" is the mean over seeded runs of the actual sampler, as a check.
//
// Usage: node docs/qa/adaptive/measure.mjs [--preset id] [--relaxed [steps]] [--png wb,we wb,we ...]
//   --preset uses that style's point count and look (src/lib/presets.js). A style that breathes
//   is also measured after it settles (30 relaxation steps), since that's what visitors end up seeing.
//   --relaxed [steps] measures each style (or just --preset's) at its own settings, before and after that many
//   relaxation steps (default 60, the most Breathe takes), over 5 seeded runs: with plain cell centers (how
//   every style relaxed before density weighting) and the way the style relaxes now. It also reports when
//   Breathe would stop: the first step whose mean movement is under 0.05 px, or 60 (src/lib/motion.js).
//   About 7 s a style; run one process per --preset to do them side by side.
//   --png writes a side-by-side mosaic with points for each weight pair to the scratch folder given by
//   $ADAPTIVE_OUT (default: docs/qa/adaptive/out, ignored by git).
import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'node:fs';
import { createMosaic, meanShift } from '../../../src/lib/voronoi/index.js';
import { PRESETS, presetById } from '../../../src/lib/presets.js';

const here = new URL('.', import.meta.url);
const maskFile = JSON.parse(readFileSync(new URL('bird-mask.json', here), 'utf8'));
const W = maskFile.width, H = maskFile.height;

function decodeMask({ runs, first }) {
  const mask = new Uint8Array(W * H);
  let i = 0, value = first;
  for (const run of runs) { if (value) mask.fill(1, i, i + run); i += run; value ^= 1; }
  if (i !== W * H) throw new Error(`mask has ${i} pixels, expected ${W * H}`);
  return mask;
}

function seeded(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const bird = decodeMask(maskFile);
const birdArea = bird.reduce((a, b) => a + b, 0), restArea = W * H - birdArea;
const { data } = await sharp(new URL('../../../public/samples/sam_sample2.jpg', here).pathname)
  .resize(W, H, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const rgba = new Uint8ClampedArray(data);

const mosaic = createMosaic({ trace: false });
mosaic.setSource(rgba, W, H);

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const preset = arg('--preset') ? presetById(arg('--preset')) : null;
const POINTS = preset?.params.N ?? 500;
const SETTLES = preset?.intro === 'breathe';
if (preset) mosaic.setStyle(preset.style);

function settle(steps = 30) {
  for (let i = 0; i < steps; i++) {
    const t = mosaic.relaxTargets();
    mosaic.s.seedX.set(t.x); mosaic.s.seedY.set(t.y);
    mosaic.partition(); mosaic.assign();
  }
}
const birdShare = (n) => { let pin = 0; for (let k = 0; k < n; k++) if (bird[(mosaic.s.seedY[k] | 0) * W + (mosaic.s.seedX[k] | 0)]) pin++; return (pin / birdArea) / ((n - pin) / restArea); };

function measure(wb, we, N, runs = 12) {
  mosaic.setWeights(wb, we); mosaic.updateDensity();
  const dens = mosaic.s.dens;
  let inside = 0, total = 0;
  for (let i = 0; i < dens.length; i++) { total += dens[i]; if (bird[i]) inside += dens[i]; }
  const expected = (inside / birdArea) / ((total - inside) / restArea);
  let sampled = 0;
  for (let r = 0; r < runs; r++) {
    mosaic.resample(N, seeded(1000 + r));
    let pin = 0;
    for (let k = 0; k < N; k++) if (bird[(mosaic.s.seedY[k] | 0) * W + (mosaic.s.seedX[k] | 0)]) pin++;
    sampled += (pin / birdArea) / ((N - pin) / restArea) / runs;
  }
  let settled = null;
  if (SETTLES) { mosaic.resample(N, seeded(1000)); mosaic.partition(); mosaic.assign(); settle(); settled = birdShare(N); }
  return { expected, sampled, settled, birdPoints: Math.round(N * inside / total) };
}

// One style, relaxed from the same first points both ways.
function measureRelaxed({ params: { wb, we, N }, style }, steps, runs = 5) {
  const result = { start: 0, even: 0, now: 0, stops: [], lastShift: [] };
  mosaic.setWeights(wb, we); mosaic.updateDensity();
  for (let r = 0; r < runs; r++) for (const way of ['even', 'now']) {
    mosaic.setStyle(way === 'even' ? { ...style, relax: 'even' } : style);
    mosaic.resample(N, seeded(1000 + r)); mosaic.partition(); mosaic.assign();
    if (way === 'now') result.start += birdShare(N) / runs;
    let stop = null, shift = 0;
    for (let i = 1; i <= steps; i++) {
      const { s } = mosaic, t = mosaic.relaxTargets();
      shift = meanShift(s.seedX, s.seedY, t.x, t.y, N);
      if (stop === null && shift < 0.05) stop = i;
      s.seedX.set(t.x); s.seedY.set(t.y); mosaic.partition(); mosaic.assign();
    }
    result[way] += birdShare(N) / runs;
    if (way === 'now') { result.stops.push(Math.min(stop ?? 60, 60)); result.lastShift.push(shift); }
  }
  return result;
}

const relaxedArg = process.argv.includes('--relaxed');
const pngArgs = process.argv.includes('--png') ? process.argv.slice(process.argv.indexOf('--png') + 1).filter((a) => /^[\d.]+,[\d.]+$/.test(a)) : null;
if (relaxedArg) {
  const steps = Number(arg('--relaxed')) || 60;
  console.log(`Style         | start | plain centers, ${steps} steps | now, ${steps} steps | Breathe stops at step | movement in the last step (px)`);
  for (const p of preset ? [preset] : PRESETS) {
    const a = measureRelaxed(p, steps);
    console.log(`${p.label.padEnd(13)} | ${a.start.toFixed(2).padStart(5)} | ${a.even.toFixed(2).padStart(23)} | ${a.now.toFixed(2).padStart(13)} | ${a.stops.join(', ').padStart(21)} | ${a.lastShift.map((v) => v.toFixed(3)).join(', ')}`);
  }
} else if (!pngArgs) {
  console.log(`Bird: ${(birdArea / (W * H) * 100).toFixed(2)}% of the picture (${W}x${H})${preset ? `. Style: ${preset.label}, ${POINTS} points` : ''}\n`);
  console.log(`w_b   w_e   | ratio (exact) | ratio (sampled, N=${POINTS}) | bird points of ${POINTS}${SETTLES ? ' | after settling' : ''}`);
  for (let step = 0; step <= 10; step++) {
    const wb = step / 10, we = +(1 - wb).toFixed(1);
    const a = measure(wb, we, POINTS);
    console.log(`${wb.toFixed(1)}   ${we.toFixed(1)}   | ${a.expected.toFixed(2).padStart(13)} | ${a.sampled.toFixed(2).padStart(22)} | ${String(a.birdPoints).padStart(18)}${SETTLES ? ` | ${a.settled.toFixed(2).padStart(15)}` : ''}`);
  }
} else {
  // Mosaic + points for each pair, side by side, from one fixed seed.
  const out = process.env.ADAPTIVE_OUT ?? new URL('out', here).pathname;
  mkdirSync(out, { recursive: true });
  const scale = 2, tiles = [];
  for (const pair of pngArgs) {
    const [wb, we] = pair.split(',').map(Number);
    mosaic.setWeights(wb, we); mosaic.updateDensity(); mosaic.resample(POINTS, seeded(7)); mosaic.partition(); mosaic.assign();
    if (SETTLES) settle();
    const img = { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
    const done = mosaic.render(img) ?? img;
    const px = Buffer.from(done.data);
    for (let k = 0; k < POINTS; k++) {   // dark 3x3 dot per point
      const x = mosaic.s.seedX[k] | 0, y = mosaic.s.seedY[k] | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const o = (yy * W + xx) * 4; px[o] = 20; px[o + 1] = 20; px[o + 2] = 25; px[o + 3] = 255;
      }
    }
    tiles.push(await sharp(px, { raw: { width: W, height: H, channels: 4 } }).resize(W * scale, H * scale, { kernel: 'nearest' }).png().toBuffer());
  }
  const gap = 16;
  await sharp({ create: { width: tiles.length * W * scale + (tiles.length - 1) * gap, height: H * scale, channels: 4, background: '#ffffff' } })
    .composite(tiles.map((input, i) => ({ input, left: i * (W * scale + gap), top: 0 }))).png().toFile(`${out}/compare${preset ? `-${preset.id}` : ''}.png`);
  console.log(`${out}/compare${preset ? `-${preset.id}` : ''}.png  (${pngArgs.join('  |  ')})`);
}
