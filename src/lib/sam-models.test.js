import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SAM_MODELS, chooseSamModel, pickOutline, plainRuntime } from './sam-models.js';

describe('choosing a model', () => {
  it.each([
    ['laptop with WebGPU', { webGpu: true }, 'standard'],
    ['laptop without WebGPU', { webGpu: false }, 'light'],
    ['phone with WebGPU', { webGpu: true, coarsePointer: true }, 'light'],
    ['phone without WebGPU', { coarsePointer: true }, 'light'],
    ['nothing known', undefined, 'light'],
  ])('%s', (_, device, expected) => expect(chooseSamModel(device)).toBe(expected));

  it('never runs the standard model without WebGPU', () => {
    expect(SAM_MODELS.standard.device).toBe('webgpu');
    expect(SAM_MODELS.light.device).toBe('wasm');
  });
});

describe('the runtime for the light model', () => {
  it('is the plain build of the same version', () => {
    const at = 'https://cdn.example/onnxruntime-web@1.2.3/dist/ort-wasm-simd-threaded';
    expect(plainRuntime({ mjs: `${at}.asyncify.mjs`, wasm: `${at}.asyncify.wasm` })).toEqual({ mjs: `${at}.mjs`, wasm: `${at}.wasm` });
    expect(plainRuntime({ mjs: `${at}.mjs`, wasm: `${at}.wasm` })).toEqual({ mjs: `${at}.mjs`, wasm: `${at}.wasm` });
  });
  it('still matches how the library names its default build', () => {
    // If an update renames it, phones would quietly get the heavy build again.
    const library = readFileSync('node_modules/@huggingface/transformers/src/backends/onnx.js', 'utf8');
    expect(library).toContain("wasmPathSuffix = '.asyncify'");
    expect(library).toContain('ort-wasm-simd-threaded${wasmPathSuffix}.wasm');
  });
});

describe('picking an outline', () => {
  it('takes the best score', () => {
    expect(pickOutline([0.59, 0.85, 0.66], [0.02, 0.01, 0.03])).toBe(1);
  });
  it('skips a scrap that outscores the object', () => {
    // Measured: the middle of the hummingbird photo, where the wingtip scored highest.
    expect(pickOutline([0.08, 0.86, 0.77], [0.0249, 0.0018, 0.0017], 0.005)).toBe(0);
  });
  it('keeps one fruit slice among many', () => {
    expect(pickOutline([0.31, 0.92, 0.76], [0.0274, 0.0086, 0.0074], 0.005)).toBe(1);
  });
  it('still answers when every outline is tiny', () => {
    expect(pickOutline([0.2, 0.4, 0.3], [0.001, 0.002, 0.001], 0.005)).toBe(1);
  });
});
