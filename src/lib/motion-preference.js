/** One preference shared by decorative motion and existing Lens animations. */
export function reducedMotion(doc = globalThis.document, media = globalThis.matchMedia) {
  const choice = doc?.documentElement?.getAttribute?.('data-motion-choice');
  if (choice === 'reduced') return true;
  if (choice === 'full') return false;
  return typeof media === 'function' && media('(prefers-reduced-motion: reduce)').matches;
}

let installed = false;
export function installMotionPreference() {
  if (installed) return;
  installed = true;
  const root = document.documentElement;
  let choice = root.dataset.motionChoice || 'system';
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  function apply(doc = document) {
    doc.documentElement.dataset.motionChoice = choice;
    doc.documentElement.dataset.motion = choice === 'reduced' || (choice === 'system' && media.matches) ? 'reduced' : 'full';
    doc.querySelectorAll('[data-motion-select]').forEach(select => { select.value = choice; });
  }
  function changed() {
    apply();
    window.dispatchEvent(new Event('vorolens:motion-change'));
  }
  media.addEventListener('change', changed);
  document.addEventListener('change', event => {
    if (!event.target.matches?.('[data-motion-select]')) return;
    choice = event.target.value;
    try { localStorage.setItem('vorolens-motion', choice); } catch {}
    changed();
  });
  document.addEventListener('astro:before-swap', event => apply(event.newDocument));
  document.addEventListener('astro:page-load', changed);
  changed();
}
