// Tutorial display reconstruction only. Every coordinate stays in the recorded
// full output frame; crops never affect measurements, CDFs, sites or geometry.
import { chanceColor, chanceMaximum } from './chance-map.js';

export function displaySize(frame, cssWidth, pixelRatio = 1, maxPixels = 2 * 1024 * 1024) {
  const ratio = Math.max(1, Math.min(2, pixelRatio || 1));
  const scale = Math.min(2048 / Math.max(frame.width, frame.height), Math.sqrt(maxPixels / (frame.width * frame.height)), Math.max(1, cssWidth) * ratio / frame.width);
  return { width: Math.max(1, Math.round(frame.width * scale)), height: Math.max(1, Math.round(frame.height * scale)), pixelRatio: ratio };
}
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
function axis(start, span, full, cells, length) {
  const indices = new Int32Array(length * 4), weights = new Float32Array(length * 4);
  for (let p = 0; p < length; p++) {
    const location = (start + (p + .5) * span / length) * cells / full - .5;
    const i = Math.floor(location), u = location - i, u2 = u * u, u3 = u2 * u;
    const a = p * 4;
    for (let j = 0; j < 4; j++) indices[a + j] = clamp(i + j - 1, 0, cells - 1);
    weights[a] = -.5 * u + u2 - .5 * u3;
    weights[a + 1] = 1 - 2.5 * u2 + 1.5 * u3;
    weights[a + 2] = .5 * u + 2 * u2 - 1.5 * u3;
    weights[a + 3] = -.5 * u2 + .5 * u3;
  }
  return { indices, weights };
}
// Bounded cubic interpolation of continuous recorded measurements. Unlike
// enlarging an already colorized bitmap, quantization happens only at output.
// Clamping to the four adjacent measurements prevents overshoot/ringing.
export function measurementPixels(values, grid, full, crop, width, height) {
  const xs = axis(crop.x, crop.width, full.width, grid.width, width), ys = axis(crop.y, crop.height, full.height, grid.height, height);
  const out = new Uint8ClampedArray(width * height * 4), W = grid.width;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const a = x * 4, b = y * 4;
    let value = 0;
    for (let j = 0; j < 4; j++) {
      const row = ys.indices[b + j] * W;
      let sum = 0;
      for (let i = 0; i < 4; i++) sum += values[row + xs.indices[a + i]] * xs.weights[a + i];
      value += sum * ys.weights[b + j];
    }
    const v00 = values[ys.indices[b + 1] * W + xs.indices[a + 1]], v10 = values[ys.indices[b + 1] * W + xs.indices[a + 2]],
      v01 = values[ys.indices[b + 2] * W + xs.indices[a + 1]], v11 = values[ys.indices[b + 2] * W + xs.indices[a + 2]];
    const gray = 255 * clamp(value, Math.min(v00, v10, v01, v11), Math.max(v00, v10, v01, v11)), o = (y * width + x) * 4;
    out[o] = out[o + 1] = out[o + 2] = gray; out[o + 3] = 255;
  }
  return out;
}
export function cellIndices(grid, full, crop, width, height) {
  const xs = new Int32Array(width), rows = new Int32Array(height);
  for (let x = 0; x < width; x++) xs[x] = clamp(Math.floor((crop.x + (x + .5) * crop.width / width) * grid.width / full.width), 0, grid.width - 1);
  for (let y = 0; y < height; y++) rows[y] = clamp(Math.floor((crop.y + (y + .5) * crop.height / height) * grid.height / full.height), 0, grid.height - 1) * grid.width;
  return { xs, rows };
}
// Chances are piecewise constant over the recorded search intervals. Zero
// intervals stay gray: never interpolate probability across a mask boundary.
export function chancePixels(values, grid, full, crop, width, height) {
  const maximum = chanceMaximum(values), palette = new Uint8ClampedArray(values.length * 3);
  for (let i = 0; i < values.length; i++) palette.set(chanceColor(values[i], maximum), i * 3);
  const { xs, rows } = cellIndices(grid, full, crop, width, height), out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const c = (rows[y] + xs[x]) * 3, o = (y * width + x) * 4;
    out[o] = palette[c]; out[o + 1] = palette[c + 1]; out[o + 2] = palette[c + 2]; out[o + 3] = 255;
  }
  return out;
}
// A bounded LRU for decoded display assets. Values provide byte counts and a
// release method so eviction actually releases their canvas backing stores.
export function assetCache(maxBytes = 32 * 1024 * 1024) {
  const entries = new Map(); let bytes = 0, hits = 0, misses = 0, evictions = 0;
  return {
    get(key) { const value = entries.get(key); if (!value) { misses++; return null; } hits++; entries.delete(key); entries.set(key, value); return value; },
    put(key, value) {
      const old = entries.get(key); if (old) { entries.delete(key); bytes -= old.bytes; old.release?.(); }
      while (entries.size && bytes + value.bytes > maxBytes) { const [first, entry] = entries.entries().next().value; entries.delete(first); bytes -= entry.bytes; entry.release?.(); evictions++; }
      if (value.bytes > maxBytes) return false;
      entries.set(key, value); bytes += value.bytes; return true;
    },
    deleteWhere(predicate){for(const [key,entry]of entries)if(predicate(entry)){entries.delete(key);bytes-=entry.bytes;entry.release?.();}},
    resize(budget){maxBytes=budget;while(entries.size&&bytes>maxBytes){const [key,entry]=entries.entries().next().value;entries.delete(key);bytes-=entry.bytes;entry.release?.();evictions++;}},
    clear() { for (const entry of entries.values()) entry.release?.(); entries.clear(); bytes = 0; },
    stats: () => ({ bytes, maxBytes, entries: entries.size, hits, misses, evictions }),
  };
}
