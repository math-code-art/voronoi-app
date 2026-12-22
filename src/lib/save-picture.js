// Saves the picture a visitor made. On a phone the share sheet opens, because that is where
// "Save Image" puts it in Photos; everywhere else the browser downloads the file.
import { isPhone } from './sam-guard.js';

function thisDevice() {
  return isPhone({
    coarsePointer: matchMedia('(pointer: coarse)').matches,
    screenWidth: screen.width, screenHeight: screen.height, deviceMemory: navigator.deviceMemory,
  });
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);   // Safari reads the file after the click returns
}

/** @returns {Promise<'shared' | 'canceled' | 'downloaded' | 'failed'>} */
export async function savePicture(canvas, name, { phone = thisDevice(), nav = navigator, download = downloadBlob } = {}) {
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return 'failed';
  if (phone && nav.share && nav.canShare) {
    const files = [new File([blob], name, { type: 'image/png' })];
    if (nav.canShare({ files })) {
      try { await nav.share({ files }); return 'shared'; }
      catch (error) { if (error?.name === 'AbortError') return 'canceled'; /* otherwise download it */ }
    }
  }
  download(blob, name);
  return 'downloaded';
}
