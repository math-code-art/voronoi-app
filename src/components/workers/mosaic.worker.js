// Paints mosaic frames off the page's main thread, so taps and sliders stay responsive.
// The engine state stays on the page; each message is one complete frame (see render-job.js).
import { renderJob } from '../../lib/voronoi/render-job.js';

self.onmessage = async ({ data: job }) => {
  try {
    const t0 = performance.now();
    const out = renderJob(job);
    const renderMs = performance.now() - t0;
    const bitmap = await createImageBitmap(new ImageData(out.data, out.width, out.height));
    self.postMessage({ id: job.id, bitmap, renderMs, totalMs: performance.now() - t0 }, [bitmap]);
  } catch (error) {
    self.postMessage({ id: job.id, error: String(error) });
  }
};
