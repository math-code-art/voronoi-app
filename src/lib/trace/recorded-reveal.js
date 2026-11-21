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
  const svg = get('recorded-points'), button = get('reveal'), replay = get('reveal-replay');
  let trace = null, key = '', animation = null;
  function hide() { animation?.cancel(); animation = null; svg.setAttribute('hidden', ''); replay.hidden = true; button.setAttribute('aria-pressed', 'false'); button.textContent = 'Reveal initial points'; get('reveal-note').hidden = true; }
  function reveal() {
    if (!trace) return;
    onChange(); animation?.cancel();
    svg.firstElementChild.setAttribute('d', recordedPointPath(trace));
    svg.removeAttribute('hidden'); replay.hidden = false; button.setAttribute('aria-pressed', 'true'); button.textContent = 'Hide initial points'; get('reveal-note').hidden = false;
    if (!reducedMotion() && svg.animate) animation = svg.animate([{opacity:0}, {opacity:1}], {duration:300, easing:'ease-out'});
  }
  button.onclick = () => svg.hasAttribute('hidden') ? reveal() : (onChange(), hide());
  replay.onclick = reveal;
  return {
    update(value, step, frame) {
      const next = `${value.runId}:${value.frameId}:${step}`;
      if (next !== key) { hide(); key = next; }
      trace = value;
      get('reveal-controls').hidden = step !== 'probability' || !value.sampledSites || value.sampledSites.x.length > 1200;
      svg.setAttribute('viewBox', `${frame.x} ${frame.y} ${frame.width} ${frame.height}`);
      get('reveal-note').textContent = `Outlined dots: all ${value.sampledSites?.x.length ?? 0} recorded initial choices, over the same chances map. They are not later Relax positions; Grow may use only a prefix. Dots outside this view are clipped.`;
    },
    dispose: hide,
  };
}
