// Which object-selection model a device gets, and which of its outlines to use.
// Shared by the SAM tab and its worker. Nothing here touches the DOM.

// `standard` needs WebGPU. Without it, its image encoder grew to about 1.6 GB of
// memory, more than a phone tab may use. `light` is EdgeTAM, a SAM 2 model made for
// phones: about 0.2 GB for the same photo, plus the runtime (see plainRuntime). It
// runs on the processor everywhere, so every phone runs the version we measured.
export const SAM_MODELS = {
  standard: { id: 'Xenova/slimsam-77-uniform', device: 'webgpu', dtype: 'fp32', download: 'about 40\u00a0MB', bytes: 39.84e6 },
  light: {
    id: 'onnx-community/EdgeTAM-ONNX', revision: '9c77c7bff7fd0f3079585fa17af7f730ddc531ed',
    device: 'wasm', dtype: 'fp16', download: 'about 21\u00a0MB', bytes: 20.6e6, minArea: 0.005,
  },
};

/** Phones, tablets and other touch-first screens get the light model, and so does any browser without WebGPU. */
export function chooseSamModel({ webGpu = false, coarsePointer = false } = {}) {
  return webGpu && !coarsePointer ? 'standard' : 'light';
}

/**
 * The library loads a runtime built for WebGPU even when the model runs on the processor.
 * Safari needed over 2 GB just to compile and run that build, which crashed an iPhone 13 Pro.
 * The plain build is half the size and does the same work in about 0.4 GB.
 */
export function plainRuntime(paths) {
  return Object.fromEntries(Object.entries(paths).map(([kind, url]) => [kind, url.replace('.asyncify.', '.')]));
}

/**
 * The model offers a few outlines for one tap, each with a score. Take the best score,
 * but skip outlines smaller than `minArea` (a share of the photo) while a larger one
 * exists: a wingtip can outscore the bird, and nobody can aim at a wingtip with a finger.
 * @param {ArrayLike<number>} scores
 * @param {ArrayLike<number>} areas share of the photo each outline covers, 0 to 1
 */
export function pickOutline(scores, areas, minArea = 0) {
  let best = -1, bestLarge = -1;
  for (let i = 0; i < scores.length; i++) {
    if (best < 0 || scores[i] > scores[best]) best = i;
    if (areas[i] >= minArea && (bestLarge < 0 || scores[i] > scores[bestLarge])) bestLarge = i;
  }
  return bestLarge >= 0 ? bestLarge : best;
}
