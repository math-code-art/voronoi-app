// Object-selection worker: SlimSAM on computers, EdgeTAM on phones (src/lib/sam-models.js).
// Loads the model once, encodes an image once (the expensive step), then decodes
// a point prompt into a mask on each click. Runs off the main thread so the UI
// never freezes. Weights are fetched from the Hugging Face CDN at runtime.
import { env, SamModel, EdgeTamModel, AutoProcessor, RawImage, Tensor } from '@huggingface/transformers';
import { SAM_MODELS, pickOutline, plainRuntime } from '../../lib/sam-models.js';

env.allowLocalModels = false;   // always fetch from the HF CDN, don't probe a local /models path

let spec = null;
let model = null, processor = null, imageInputs = null, imageEmbeddings = null, encodedSourceId = null;

async function load(name) {
  spec = SAM_MODELS[name];
  if (spec.device === 'wasm') {
    const { wasm } = env.backends.onnx;
    wasm.wasmPaths = plainRuntime(wasm.wasmPaths);
  }
  const from = { revision: spec.revision ?? 'main' };
  processor = await AutoProcessor.from_pretrained(spec.id, from);
  // A model comes in several files, some found only partway through. Measure them against the
  // known total, so the percentage only goes up.
  const files = new Map();
  let shown = -1;
  const progress_callback = (p) => {
    if (p?.status !== 'progress' || !p.loaded) return;
    files.set(p.file, p.loaded);
    let loaded = 0;
    for (const n of files.values()) loaded += n;
    const percent = Math.min(100, Math.round(loaded / spec.bytes * 100));
    if (percent <= shown) return;
    shown = percent;
    self.postMessage({ type: 'progress', percent });
  };
  const Model = name === 'light' ? EdgeTamModel : SamModel;
  model = await Model.from_pretrained(spec.id, { ...from, progress_callback, device: spec.device, dtype: spec.dtype });
  self.postMessage({ type: 'ready' });
}

async function encode(data, width, height, sourceId) {
  const image = new RawImage(new Uint8ClampedArray(data), width, height, 4).rgb();
  imageInputs = await processor(image);
  imageEmbeddings = await model.get_image_embeddings(imageInputs);
  encodedSourceId = sourceId;
  self.postMessage({ type: 'encoded', sourceId });
}

async function decode(nx, ny, label, id, gen, sourceId) {
  if (sourceId != null && sourceId !== encodedSourceId) return;
  // Points are given in the reshaped (model input) space: normalized * reshaped size.
  const reshaped = imageInputs.reshaped_input_sizes[0]; // [h, w]
  const input_points = new Tensor('float32', new Float32Array([nx * reshaped[1], ny * reshaped[0]]), [1, 1, 1, 2]);
  const input_labels = new Tensor('int64', new BigInt64Array([BigInt(label == null ? 1 : label)]), [1, 1, 1]);

  const outputs = await model({ ...imageEmbeddings, input_points, input_labels });
  const masks = await processor.post_process_masks(outputs.pred_masks, imageInputs.original_sizes, imageInputs.reshaped_input_sizes);

  const m = masks[0];                       // Tensor, dims [..., nmasks, H, W]
  const dims = m.dims;
  const Wd = dims[dims.length - 1], H = dims[dims.length - 2], nmasks = dims[dims.length - 3];
  const scores = outputs.iou_scores.data;   // one score per candidate mask
  const md = m.data, size = H * Wd;
  const areas = Array.from({ length: nmasks }, (_, c) => {
    let n = 0;
    for (let i = c * size, end = i + size; i < end; i++) if (md[i]) n++;
    return n / size;
  });
  const best = pickOutline(scores, areas, spec.minArea);
  const out = new Uint8Array(H * Wd);
  const off = best * H * Wd;
  for (let i = 0; i < H * Wd; i++) out[i] = md[off + i] ? 1 : 0;
  self.postMessage({ type: 'mask', data: out.buffer, width: Wd, height: H, score: scores[best], id, gen, sourceId: encodedSourceId }, [out.buffer]);
}

// Serialize all ops so model() is never called concurrently (several decodes can queue up).
let chain = Promise.resolve();
self.onmessage = (e) => {
  const msg = e.data;
  chain = chain.then(async () => {
    if (msg.type === 'load') {
      // WebGPU can be listed and still not start. Ask first: after one failed start the
      // runtime can't start any other way.
      const gpu = msg.model === 'standard' && await navigator.gpu?.requestAdapter().catch(() => null);
      await load(gpu ? 'standard' : 'light');
    }
    else if (msg.type === 'encode') await encode(msg.data, msg.width, msg.height, msg.sourceId);
    else if (msg.type === 'decode') await decode(msg.nx, msg.ny, msg.label, msg.id, msg.gen, msg.sourceId);
  }).catch((err) => self.postMessage({ type: 'error', sourceId: msg.sourceId, message: String((err && err.message) || err) }));
};
