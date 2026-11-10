import { fileURLToPath } from 'node:url';
// This route and its client/worker are never emitted into a production build.
export function featureResolutionIntegration(enabled = process.env.VOROLENS_FEATURE_RESOLUTION_EXPERIMENT === '1') {
  return { name: 'vorolens-feature-resolution-experiment', hooks: {
    'astro:config:setup'({ command, injectRoute }) {
      if (enabled && command === 'dev') injectRoute({ pattern: '/dev/feature-resolution', entrypoint: fileURLToPath(new URL('./FeatureResolution.astro', import.meta.url)) });
    },
  } };
}
