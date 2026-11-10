// The sharp copy of the visitor's photo, for showing in the Tutorial and nowhere else.
// The calculations keep using the working grid. This is the same picture at display quality.
import { restoreSourceImage } from './restore-workspace.js';
import { nativeLensSource } from './lens-bridge.js';
import { DISPLAY_SCALE } from './sharp-view.js';

/** A canvas holding the real photo at display size, or null if it isn't available or wouldn't be sharper. */
export async function loadDisplayPhoto(t) {
  const { image, fullSource } = await restoreSourceImage(t);
  if (!fullSource || Math.max(image.naturalWidth, image.naturalHeight) <= Math.max(t.final.width, t.final.height)) return null;
  const canvas = document.createElement('canvas');
  canvas.width = t.final.width * DISPLAY_SCALE; canvas.height = t.final.height * DISPLAY_SCALE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);   // the whole picture, as the Lens uses it
  return canvas;
}


/** Decode the recorded original once, without resizing the whole photo first.
 * Verify it reproduces the Lens source grid (including its white alpha matte),
 * so a changed/unavailable source cannot silently replace the recorded image.
 */
export async function loadDisplaySource(t,options={}) {
  const shared=nativeLensSource(t);if(shared)return shared;
  const { image, fullSource } = await restoreSourceImage(t,options);
  if (!fullSource) {image.removeAttribute('src');return null;}
  const probe = document.createElement('canvas');
  probe.width = t.source.width; probe.height = t.source.height;
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, probe.width, probe.height);
  ctx.drawImage(image, 0, 0, probe.width, probe.height);
  const pixels = ctx.getImageData(0, 0, probe.width, probe.height).data;
  const matches = pixels.length === t.source.rgba.length && pixels.every((v, i) => v === t.source.rgba[i]);
  probe.width = probe.height = 0;
  if(!matches)image.removeAttribute('src');return matches ? image : null;
}

export function releaseDisplaySource(image,t){if(image&&image!==nativeLensSource(t))image.removeAttribute('src');}
