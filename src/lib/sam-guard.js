// Phone guard for the object-selection model (src/lib/sam-models.js).
//
// Loading the model and encoding a photo can use more memory than a phone browser
// tab is allowed. The system then ends the tab and no error reaches our code, so a
// crash can't be caught, only avoided or remembered. This module does both:
//   - it leaves a small note in browser storage while the model works. A note still
//     there on the next visit means the last try probably crashed;
//   - it decides when the model may load.
// Nothing here touches the DOM, so all of it is unit-tested.

// Holds nothing but "started". Rename the key when a lighter model ships, so devices
// that crashed with this one get a fresh try.
export const SAM_NOTE_KEY = 'vorolens-sam-note-3';

function defaultStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/**
 * Remembers whether the model's last try probably crashed. Storage that is missing or
 * throws means nothing is remembered; the tool works the same otherwise.
 * @param {() => Storage | null} getStorage
 */
export function createSamGuard(getStorage = defaultStorage) {
  let crashed = false;   // read once, before this visit can write a note of its own
  let trying = false;
  try { crashed = getStorage()?.getItem(SAM_NOTE_KEY) != null; } catch { /* nothing remembered */ }
  const forget = () => { try { getStorage()?.removeItem(SAM_NOTE_KEY); } catch { /* nothing to clear */ } };

  return {
    /** True until the model works once, if an earlier try probably crashed. After a quick
     *  refresh, or with a second tab open, the note may belong to a page that is still alive
     *  and clears it a moment later. A note that has gone was no crash. */
    crashed() {
      try { if (crashed && !trying && getStorage()?.getItem(SAM_NOTE_KEY) == null) crashed = false; } catch { /* keep what we know */ }
      return crashed;
    },
    /** The model is about to load or encode. */
    begin() {
      if (trying) return;
      trying = true;
      try { getStorage()?.setItem(SAM_NOTE_KEY, 'started'); } catch { /* a crash won't be remembered */ }
    },
    /** A photo was encoded, so this device can run the model. */
    succeed() {
      if (!trying && !crashed) return;
      trying = crashed = false;
      forget();
    },
    /** The try ended without a crash: an ordinary failure, or the visitor left.
     *  It says nothing about an earlier crash, so that stays remembered. */
    stop() {
      if (!trying) return;
      trying = false;
      if (!crashed) forget();
    },
  };
}

/**
 * Phones have a touch-first pointer and a screen under 600 px on its short side. Large
 * touch screens (tablets, exhibit displays) count as computers unless the browser
 * reports 4 GB of memory or less; Safari and Firefox don't report it.
 * @param {{ coarsePointer?: boolean, screenWidth?: number, screenHeight?: number, deviceMemory?: number }} device
 */
export function isPhone({ coarsePointer = false, screenWidth = Infinity, screenHeight = Infinity, deviceMemory } = {}) {
  if (!coarsePointer) return false;
  return Math.min(screenWidth, screenHeight) < 600 || (deviceMemory > 0 && deviceMemory <= 4);
}

/**
 * May the model load now?
 *   'blocked'  the last try probably crashed; wait for "Try anyway"
 *   'wait'     a phone with no selection waiting for the model
 *   'load'     go ahead
 */
export function decideSamLoad({ crashed = false, tryAnyway = false, phone = false, requested = false } = {}) {
  if (crashed && !tryAnyway) return 'blocked';
  if (phone && !requested) return 'wait';
  return 'load';
}
