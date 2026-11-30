import { reducedMotion } from '../motion-preference.js';

/** Exact initial choices in output coordinates. No random sampling or interpolation. */
export function recordedPointPath(trace) {
  const points = trace.sampledSites;
  if (!points || points.x.length > 1200) return '';
  const sx = trace.final.width / trace.source.width, sy = trace.final.height / trace.source.height;
  const radius = Math.min(sx, sy) * 1.3;
  return Array.from(points.x, (x, i) => {
    const px = x * sx, py = points.y[i] * sy;
    return `M${px - radius},${py}a${radius},${radius} 0 1,0 ${2 * radius},0a${radius},${radius} 0 1,0 ${-2 * radius},0`;
  }).join('');
}
export function recordedReveal(root, onChange = () => {}) {
  const get = name => root.querySelector(`#trace-${name}`);
  const svg = get('recorded-points');
  const zoomSvg = get('zoom-recorded-points');
  const zoomCanvas = get('zoom-canvas');
  const button = get('reveal');
  const note = get('reveal-note');
  let trace = null, key = '', animation = null;

  function hideZoom() {
    zoomSvg.setAttribute('hidden', '');
  }

  function syncZoom() {
    // Project the same recorded geometry over the corresponding enlarged frame.
    if (!trace || svg.hasAttribute('hidden') || zoomCanvas.dataset.renderStep !== 'probability'
      || zoomCanvas.dataset.renderRun !== trace.runId || zoomCanvas.dataset.renderFrame !== trace.frameId) {
      hideZoom();
      return;
    }
    zoomSvg.setAttribute('viewBox', svg.getAttribute('viewBox'));
    zoomSvg.firstElementChild.setAttribute('d', svg.firstElementChild.getAttribute('d'));
    zoomSvg.removeAttribute('hidden');
  }

  function hide() {
    animation?.cancel();
    animation = null;
    svg.setAttribute('hidden', '');
    hideZoom();
    button.setAttribute('aria-pressed', 'false');
    button.textContent = 'Reveal initial points';
    note.hidden = true;
  }

  function reveal() {
    if (!trace) return;
    animation?.cancel();
    svg.firstElementChild.setAttribute('d', recordedPointPath(trace));
    svg.removeAttribute('hidden');
    button.setAttribute('aria-pressed', 'true');
    button.textContent = 'Hide initial points';
    note.hidden = false;
    if (!reducedMotion() && svg.animate) {
      animation = svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    }
  }

  button.onclick = () => {
    onChange();
    if (svg.hasAttribute('hidden')) reveal();
    else hide();
  };

  return {
    update(value, step, frame) {
      const next = `${value.runId}:${value.frameId}:${step}`;
      if (next !== key) {
        hide();
        key = next;
      }
      trace = value;
      get('reveal-controls').hidden = step !== 'probability' || !value.sampledSites || value.sampledSites.x.length > 1200;
      svg.setAttribute('viewBox', `${frame.x} ${frame.y} ${frame.width} ${frame.height}`);
      note.textContent = `Outlined dots: all ${value.sampledSites?.x.length ?? 0} recorded initial choices, over the same chances map. They are not later Relax positions; Grow may use only a prefix. Dots outside this view are clipped.`;
    },
    syncZoom,
    hideZoom,
    dispose: hide,
  };
}
