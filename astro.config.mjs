import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  vite: {
    // transformers.js (used by the SAM worker) ships large prebuilt bundles;
    // leave it out of dep pre-bundling and build module workers as ES.
    optimizeDeps: { exclude: ['@huggingface/transformers'] },
    worker: { format: 'es' },
  },
});
