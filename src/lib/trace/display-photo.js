// The sharp copy of the visitor's photo, for showing in the Tutorial and nowhere else.
// The calculations keep using the working grid. This is the same picture at display quality.
import { restoreSourceImage } from './restore-workspace.js';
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
