import { expect, it, vi } from 'vitest';
import { updateTutorialProgress } from './tutorial-progress.js';

function indicator() {
  const attributes = new Map();
  return {
    style: { setProperty: vi.fn() },
    setAttribute: (key, value) => attributes.set(key, value),
    hasAttribute: key => attributes.has(key),
    getBoundingClientRect: vi.fn(),
    attributes,
  };
}

it('keeps dynamic progress, text and accessible values synchronized in both directions', () => {
  const bar = indicator(), label = {};
  for (const count of [7, 8, 9, 10, 11]) {
    for (const index of [0, 1, count - 1, count - 2, 2]) {
      updateTutorialProgress(bar, label, index, count);
      expect(bar.style.setProperty).toHaveBeenLastCalledWith('--step-progress', String((index + 1) / count));
      expect(bar.attributes.get('aria-valuenow')).toBe(String(index + 1));
      expect(bar.attributes.get('aria-valuemax')).toBe(String(count));
      expect(bar.attributes.get('aria-valuetext')).toBe(`Step ${index + 1} of ${count}`);
      expect(label.textContent).toBe(`Step ${index + 1} of ${count}`);
    }
  }
  // Only the initial/restored position forces a layout read to establish its start.
  expect(bar.getBoundingClientRect).toHaveBeenCalledOnce();
});

it('starts at a restored step and reaches exactly 100% for final and single-step lists', () => {
  const bar = indicator(), label = {};
  updateTutorialProgress(bar, label, 5, 9);
  expect(bar.style.setProperty).toHaveBeenLastCalledWith('--step-progress', String(6 / 9));
  updateTutorialProgress(bar, label, 8, 9);
  expect(bar.style.setProperty).toHaveBeenLastCalledWith('--step-progress', '1');
  updateTutorialProgress(bar, label, 0, 1);
  expect(bar.style.setProperty).toHaveBeenLastCalledWith('--step-progress', '1');
});
