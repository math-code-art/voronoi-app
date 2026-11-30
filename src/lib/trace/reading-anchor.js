// Preserve an element's viewport position, rather than the document's scrollY.
export function chooseReadingAnchor({ top, bottom, math, main }) {
  if (math && math.bottom > top && math.top < top + (bottom - top) * .6) {
    return { selector: '#trace-math', y: Math.max(top, math.top) };
  }
  const visible = main.find(item => item.bottom > top && item.top < bottom);
  return visible ? { selector: visible.selector, y: visible.top } : null;
}
export function anchoredScroll({ scroll, actual, desired, maximum }) {
  return Math.max(0, Math.min(maximum, scroll + actual - desired));
}
export function readingAnchor(root, { preferVisual = () => false } = {}) {
  let pending = null, frame = 0;
  const rect = element => element.getBoundingClientRect();
  const capture = () => {
    const header = document.querySelector('.nav-wrap');
    let top = header ? rect(header).bottom : 0;
    const journey = root.querySelector('.journey-navigation');
    if (journey && rect(journey).top <= top + 1) top = rect(journey).bottom;
    const controls = root.querySelector('.step-navigation');
    const bottom = Math.min(innerHeight, controls ? rect(controls).top : innerHeight) - 8;
    const math = root.querySelector('#trace-math');
    const targets = preferVisual()
      ? ['#trace-visual-frame', '#trace-reading', '.step-title']
      : ['#trace-reading', '#trace-visual-frame', '.step-title'];
    return chooseReadingAnchor({ top: top + 12, bottom,
      math: math?.open && !math.hidden ? rect(math) : null,
      main: targets.map(selector => ({ selector, ...rectangle(root.querySelector(selector)) })) });
  };
  // DOMRect properties are not enumerable in every browser.
  function rectangle(element) { const { top, bottom } = rect(element); return { top, bottom }; }
  function cancel() { cancelAnimationFrame(frame); frame = 0; pending = null; }
  function before() { if (!frame) pending = capture(); }
  function after() {
    cancelAnimationFrame(frame);
    if (!pending) return;
    frame = requestAnimationFrame(() => {
      const anchor = pending; pending = null; frame = 0;
      const element = root.querySelector(anchor.selector);
      if (!element || element.hidden) return;
      const y = anchoredScroll({ scroll: scrollY, actual: rect(element).top, desired: anchor.y,
        maximum: Math.max(0, document.documentElement.scrollHeight - innerHeight) });
      window.scrollTo({ top: y, behavior: 'instant' });
    });
  }
  // A deliberate gesture takes priority over a queued step adjustment.
  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchmove', cancel, { passive: true });
  return { before, after, dispose() { cancel(); window.removeEventListener('wheel', cancel); window.removeEventListener('touchmove', cancel); } };
}
