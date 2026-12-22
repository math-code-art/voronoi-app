// What each Lens button does, in one place: the hover text on computers and the written list in
// More controls on touch screens both come from here. Screen readers get the list through aria-describedby.
export const BUTTON_HINTS = {
  grow: ['Grow', 'Build the mosaic again, from a few cells to many.'],
  relax: ['Relax ×1', 'Move each point toward the center of its cell once. Detailed areas pull harder, except in Honeycomb.'],
  breathe: ['Breathe', 'Keep relaxing until the cells settle.'],
  resample: ['Resample', 'Drop a fresh set of points using the same density.'],
  points: ['Show points', 'Show the point behind each cell.'],
};

export const HOVER_MS = 1000;
const LEAVE_MS = 150;   // time to move from the button onto the text

/** Decides when a hint is showing. Knows nothing about the page, so it can be tested. */
export function createHintTimer({ show, hide, hoverMs = HOVER_MS, leaveMs = LEAVE_MS }) {
  let current = null, timer = 0;
  const close = () => { clearTimeout(timer); if (current) { current = null; hide(); } };
  const open = target => { clearTimeout(timer); if (current !== target) { current = target; show(target); } };
  return {
    enter(target) {
      clearTimeout(timer);
      if (current === target) return;
      close();
      timer = setTimeout(() => open(target), hoverMs);
    },
    stay() { clearTimeout(timer); },
    leave() { clearTimeout(timer); if (current) timer = setTimeout(close, leaveMs); },
    focus: open,
    close,
  };
}

/** One hint box for the page, for anything with a data-hint attribute. */
export function installButtonHints() {
  const box = document.createElement('div');
  box.className = 'button-hint'; box.hidden = true;
  box.setAttribute('role', 'tooltip'); box.setAttribute('aria-hidden', 'true');   // the text is already the button's description

  const timer = createHintTimer({
    show(target) {
      if (!target.isConnected) return;
      if (!box.isConnected) document.body.append(box);
      box.textContent = target.dataset.hint; box.hidden = false;
      const at = target.getBoundingClientRect(), size = box.getBoundingClientRect(), gap = 8;
      const left = Math.max(gap, Math.min(innerWidth - size.width - gap, at.left + (at.width - size.width) / 2));
      const above = at.top - size.height - gap;
      box.style.left = `${left}px`;
      box.style.top = `${above > (document.querySelector('.nav-wrap')?.getBoundingClientRect().bottom ?? 0) ? above : at.bottom + gap}px`;
    },
    hide() { box.hidden = true; },
  });

  const canHover = matchMedia('(hover: hover)');
  const hinted = event => event.target instanceof Element ? event.target.closest('[data-hint]') : null;
  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse' || !canHover.matches) return;
    if (box.contains(event.target)) { timer.stay(); return; }
    const target = hinted(event);
    if (target && !target.contains(event.relatedTarget)) timer.enter(target);
  });
  document.addEventListener('pointerout', event => {
    const from = box.contains(event.target) ? box : hinted(event);
    if (from && !from.contains(event.relatedTarget)) timer.leave();
  });
  // Radios show their hint in the line under the styles as soon as they're focused.
  document.addEventListener('focusin', event => {
    const target = hinted(event);
    if (target && target === event.target && target.matches(':focus-visible')) timer.focus(target); else timer.close();
  });
  document.addEventListener('focusout', timer.close);
  document.addEventListener('pointerdown', event => { if (!box.contains(event.target)) timer.close(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') timer.close(); });
  document.addEventListener('scroll', timer.close, { capture: true, passive: true });
  document.addEventListener('astro:before-swap', timer.close);
}
