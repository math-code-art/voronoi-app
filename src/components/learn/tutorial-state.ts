/** Read-only, same-document integration. Producers are not installed in the demos.
 * See INTEGRATION.md for the small hook required from the demo owner.
 */
import { canvas } from './tutorial-pipeline';

export const STATE_EVENT = 'mca:voronoi-state-updated';
export const STATE_REQUEST = 'mca:voronoi-state-request';
export const MOVEMENT_EVENT = 'mca:tutorial-movement';
type Output = 'image' | 'density' | 'sites' | 'regions' | 'mosaic';
export interface TutorialState {
  version: 1;
  mode: 'adaptive' | 'sam';
  revision: number;
  reason: 'image' | 'parameters' | 'resample' | 'relax' | 'selection' | 'display' | 'replay';
  changed: Output[];
  width: number;
  height: number;
  source: HTMLCanvasElement;
  mosaic: HTMLCanvasElement;
  density: Float32Array;
  sites: { x: Float32Array; y: Float32Array };
  labels: Int32Array;
  settings: { brightnessWeight: number; edgeWeight: number; seedCount: number };
  selection?: { kind: 'sam' | 'placeholder' | 'none'; mask: Uint8Array };
}
export type Palette = { blue: number[]; low: number[]; gold: number[]; ink: string; paper: string; border: string };
export type Movement = { frames: HTMLCanvasElement[]; caption: string };

export function isTutorialState(value: unknown): value is TutorialState {
  if (!value || typeof value !== 'object') return false;
  const s = value as TutorialState;
  const validOutputs = ['image', 'density', 'sites', 'regions', 'mosaic'];
  if (s.version !== 1 || !['adaptive', 'sam'].includes(s.mode) || !Number.isSafeInteger(s.revision) || s.revision < 0 ||
      !['image', 'parameters', 'resample', 'relax', 'selection', 'display', 'replay'].includes(s.reason) ||
      !Array.isArray(s.changed) || !s.changed.every(key => validOutputs.includes(key)) ||
      !Number.isInteger(s.width) || !Number.isInteger(s.height) || s.width < 1 || s.height < 1 || s.width > 1024 || s.height > 1024 ||
      !(s.source instanceof HTMLCanvasElement) || s.source.width !== s.width || s.source.height !== s.height ||
      !(s.mosaic instanceof HTMLCanvasElement) || !s.mosaic.width || !s.mosaic.height ||
      !s.settings || ![s.settings.brightnessWeight, s.settings.edgeWeight].every(n => Number.isFinite(n) && n >= 0) ||
      !Number.isInteger(s.settings.seedCount) || s.settings.seedCount < 1 || s.settings.seedCount > 10000) return false;
  const size = s.width * s.height, count = s.settings.seedCount;
  if (!(s.density instanceof Float32Array) || s.density.length !== size ||
      !(s.labels instanceof Int32Array) || s.labels.length !== size ||
      !(s.sites?.x instanceof Float32Array) || !(s.sites.y instanceof Float32Array) || s.sites.x.length !== count || s.sites.y.length !== count) return false;
  if (s.mode === 'sam' && (!s.selection || !['sam', 'placeholder', 'none'].includes(s.selection.kind) ||
      !(s.selection.mask instanceof Uint8Array) || s.selection.mask.length !== size)) return false;
  for (let i = 0; i < count; i++) if (!Number.isFinite(s.sites.x[i]) || !Number.isFinite(s.sites.y[i]) ||
      s.sites.x[i] < 0 || s.sites.x[i] >= s.width || s.sites.y[i] < 0 || s.sites.y[i] >= s.height) return false;
  for (let i = 0; i < size; i++) {
    if (!Number.isFinite(s.density[i]) || s.density[i] < 0) return false;
    if ((s.mode === 'adaptive' || s.selection!.mask[i]) && (s.labels[i] < 0 || s.labels[i] >= count)) return false;
  }
  return true;
}

const inside = (s: TutorialState, i: number) => s.mode === 'adaptive' || !!s.selection!.mask[i];
const emptyFrame = (s: TutorialState) => canvas(s.width * 3, s.height * 3);
function copyImage(image: HTMLCanvasElement) {
  const result = canvas(image.width, image.height);
  result.getContext('2d')!.drawImage(image, 0, 0);
  return result;
}
function drawSites(c: CanvasRenderingContext2D, s: TutorialState, palette: Palette) {
  for (let i = 0; i < s.sites.x.length; i++) {
    const x = s.sites.x[i], y = s.sites.y[i];
    if (!inside(s, Math.floor(y) * s.width + Math.floor(x))) continue;
    c.beginPath(); c.arc(x * 3, y * 3, 2.6, 0, Math.PI * 2);
    c.fillStyle = palette.ink; c.fill(); c.strokeStyle = palette.paper; c.lineWidth = 1; c.stroke();
  }
}
function densityFrame(s: TutorialState, palette: Palette) {
  const small = canvas(s.width, s.height), c = small.getContext('2d')!;
  const pixels = c.createImageData(s.width, s.height);
  let maximum = 1e-6;
  for (let i = 0; i < s.density.length; i++) if (inside(s, i)) maximum = Math.max(maximum, s.density[i]);
  for (let i = 0; i < s.density.length; i++) {
    const v = inside(s, i) ? s.density[i] / maximum : 0;
    const from = v < .5 ? palette.low : palette.blue, to = v < .5 ? palette.blue : palette.gold;
    const t = v < .5 ? v * 2 : (v - .5) * 2;
    for (let k = 0; k < 3; k++) pixels.data[i * 4 + k] = Math.round(from[k] + t * (to[k] - from[k]));
    pixels.data[i * 4 + 3] = 255;
  }
  c.putImageData(pixels, 0, 0);
  const result = emptyFrame(s); result.getContext('2d')!.drawImage(small, 0, 0, result.width, result.height);
  return result;
}
function seedFrame(s: TutorialState, palette: Palette) {
  const result = emptyFrame(s), c = result.getContext('2d')!;
  c.drawImage(s.source, 0, 0, result.width, result.height);
  c.fillStyle = palette.paper; c.globalAlpha = .45; c.fillRect(0, 0, result.width, result.height); c.globalAlpha = 1;
  drawSites(c, s, palette);
  return result;
}
function cellsFrame(s: TutorialState, palette: Palette, seeds = true) {
  const result = emptyFrame(s), c = result.getContext('2d')!;
  c.fillStyle = palette.paper; c.fillRect(0, 0, result.width, result.height);
  c.strokeStyle = palette.border; c.lineWidth = .8; c.beginPath();
  // Trace already-computed ownership; never perform nearest-site assignment here.
  for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) {
    const i = y * s.width + x;
    if (!inside(s, i)) continue;
    if (x === 0 || !inside(s, i - 1) || s.labels[i] !== s.labels[i - 1]) { c.moveTo(x * 3, y * 3); c.lineTo(x * 3, (y + 1) * 3); }
    if (y === 0 || !inside(s, i - s.width) || s.labels[i] !== s.labels[i - s.width]) { c.moveTo(x * 3, y * 3); c.lineTo((x + 1) * 3, y * 3); }
    if (x === s.width - 1 || !inside(s, i + 1)) { c.moveTo((x + 1) * 3, y * 3); c.lineTo((x + 1) * 3, (y + 1) * 3); }
    if (y === s.height - 1 || !inside(s, i + s.width)) { c.moveTo(x * 3, (y + 1) * 3); c.lineTo((x + 1) * 3, (y + 1) * 3); }
  }
  c.stroke();
  if (seeds) drawSites(c, s, palette);
  return result;
}

type History = { mode: TutorialState['mode']; width: number; height: number; x: Float32Array; y: Float32Array; labels: Int32Array; selection?: TutorialState['selection']; settings: TutorialState['settings'] };
/** One cache per mounted explorer; changed flags avoid repainting unaffected previews. */
export class LiveProcessCache {
  frames: HTMLCanvasElement[] = [];
  private history?: History;
  private revisions = new Map<string, number>();
  constructor(private palette: Palette) {}

  update(s: TutorialState): { frames: HTMLCanvasElement[]; movement?: Movement; context: string } | null {
    if ((this.revisions.get(s.mode) ?? -1) >= s.revision) return null;
    const before = this.history;
    const fresh = !before || before.mode !== s.mode || before.width !== s.width || before.height !== s.height;
    const changed = new Set(s.changed);
    if (fresh || changed.has('image')) ['image', 'density', 'sites', 'regions', 'mosaic'].forEach(key => changed.add(key as Output));
    if (changed.has('sites')) { changed.add('regions'); changed.add('mosaic'); }
    if (changed.has('image')) this.frames[0] = copyImage(s.source);
    if (changed.has('density')) this.frames[1] = densityFrame(s, this.palette);
    if (changed.has('image') || changed.has('sites') || changed.has('regions')) this.frames[2] = seedFrame(s, this.palette);
    if (changed.has('regions')) this.frames[3] = cellsFrame(s, this.palette);
    if (changed.has('mosaic')) this.frames[4] = copyImage(s.mosaic);
    let movement: Movement | undefined;
    if (s.reason === 'relax' && before && !fresh && before.x.length === s.sites.x.length) {
      const old = { ...s, sites: { x: before.x, y: before.y }, labels: before.labels, selection: before.selection };
      const views = [cellsFrame(old, this.palette, false), cellsFrame(s, this.palette, false)];
      views.forEach((frame, index) => {
        const c = frame.getContext('2d')!;
        for (let i = 0; i < s.sites.x.length; i++) {
          const x = before.x[i] * 3, y = before.y[i] * 3, nx = s.sites.x[i] * 3, ny = s.sites.y[i] * 3;
          if (!inside(old, Math.floor(before.y[i]) * s.width + Math.floor(before.x[i]))) continue;
          if (!index) {
            c.strokeStyle = this.palette.ink; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
            const angle = Math.atan2(ny - y, nx - x);
            if (Math.hypot(nx - x, ny - y) > 5) { c.beginPath(); c.moveTo(nx - 5 * Math.cos(angle - .4), ny - 5 * Math.sin(angle - .4)); c.lineTo(nx, ny); c.lineTo(nx - 5 * Math.cos(angle + .4), ny - 5 * Math.sin(angle + .4)); c.stroke(); }
          }
          c.strokeStyle = this.palette.ink; c.beginPath(); c.arc(x, y, 2.8, 0, Math.PI * 2); c.stroke();
          c.fillStyle = this.palette.paper; c.beginPath(); c.arc(nx, ny, 2.5, 0, Math.PI * 2); c.fill(); c.strokeStyle = this.palette.ink; c.stroke(); c.fillStyle = `rgb(${this.palette.blue.join(',')})`; c.fill();
        }
      });
      movement = { frames: views, caption: s.mode === 'sam' ? 'Actual seed movement · SAM keeps moved sites inside the mask.' : 'Actual seed movement · one Lloyd step toward cell centroids.' };
    }
    let context = 'The same image and seeds connect all five views.';
    if (s.reason === 'relax') context = 'Seeds moved toward their cell centers, making the layout more regular.';
    else if (before && !fresh && s.settings.seedCount > before.settings.seedCount) context = 'More seeds create smaller regions and can preserve finer detail.';
    else if (s.mode === 'sam') context = s.selection!.kind === 'none' ? 'No region is selected; the original image is preserved.' : s.selection!.kind === 'placeholder' ? 'A temporary circular selection is shown while SAM is unavailable or loading.' : 'The mosaic is restricted to the selected mask; the rest of the image is preserved.';
    else if (s.settings.edgeWeight > s.settings.brightnessWeight) context = 'More attention to boundaries.';
    else if (s.settings.brightnessWeight > s.settings.edgeWeight) context = 'More points are likely to appear in darker areas.';
    else if (s.settings.edgeWeight === 0) context = 'Both weights are zero; the small density floor makes sampling uniform.';
    this.history = { mode: s.mode, width: s.width, height: s.height, x: s.sites.x.slice(), y: s.sites.y.slice(), labels: s.labels.slice(), selection: s.selection ? { kind: s.selection.kind, mask: s.selection.mask.slice() } : undefined, settings: { ...s.settings } };
    this.revisions.set(s.mode, s.revision);
    return { frames: this.frames, movement, context };
  }
}
