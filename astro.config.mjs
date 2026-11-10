import { defineConfig } from 'astro/config';
import { featureResolutionIntegration } from './src/experiments/integration.mjs';

export default defineConfig({
  output: 'static',
  integrations: [featureResolutionIntegration()],
  redirects: { '/learn': '/tutorial' },
  vite: {
    // transformers.js (used by the SAM worker) ships large prebuilt bundles;
    // leave it out of dep pre-bundling and build module workers as ES.
    optimizeDeps: { exclude: ['@huggingface/transformers'] },
    worker: { format: 'es' },
  },
});
