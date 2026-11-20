// Read progress from the currently available stage list, including restored runs.
export function updateTutorialProgress(bar, label, index, count) {
  const step = index + 1;
  const text = `Step ${step} of ${count}`;
  label.textContent = text;
  bar.setAttribute('aria-valuemax', String(count));
  bar.setAttribute('aria-valuenow', String(step));
  bar.setAttribute('aria-valuetext', text);
  bar.style.setProperty('--step-progress', String(step / count));
  // Establish the restored/initial position without an entrance from zero.
  // Later updates transition from the currently rendered position.
  if (!bar.hasAttribute('data-ready')) {
    bar.getBoundingClientRect();
    bar.setAttribute('data-ready', '');
  }
}
