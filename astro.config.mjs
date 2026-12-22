import { defineConfig } from 'astro/config';
import { normalizeBase } from './scripts/site-base.mjs';
import { featureResolutionIntegration } from './src/experiments/integration.mjs';

// Where the site is served from. `/` unless SITE_BASE says otherwise, for example
// SITE_BASE=/voronoi-app/ for GitHub Pages.
const base = normalizeBase(process.env.SITE_BASE);

export default defineConfig({
  output: 'static',
  base,
  integrations: [featureResolutionIntegration()],
  // Astro doesn't add `base` to a redirect's target, so it is added here.
  redirects: { '/learn': `${base}tutorial` },
  vite: {
    // transformers.js (used by the SAM worker) ships large prebuilt bundles;
    // leave it out of dep pre-bundling and build module workers as ES.
    optimizeDeps: { exclude: ['@huggingface/transformers'] },
    worker: { format: 'es' },
  },
});
