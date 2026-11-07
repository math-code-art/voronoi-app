// Guided tour engine for the Lens page.
//
// The pure helpers (seen flags, step filtering, card placement, scroll offset) are
// exported on their own so they can be tested without a DOM. createTour() wires them
// to the card markup in src/components/tour/GuidedTour.astro.

// ─── "Already seen" flag ─────────────────────────────────────────────
// All storage for the tour goes through createSeenStore(). It uses localStorage today;
// docs/MEETING_TASKS.md ("Tour memory") leaves open whether a cookie would suit better.
// Switching means changing only this function.

export const TOUR_KEY_PREFIX = 'vorolens-tour-';

function defaultStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/**
 * @param {() => Storage | null} getStorage  where flags live (localStorage by default)
 * @returns {{ has(id: string): boolean, mark(id: string): void, clear(id: string): void }}
 */
export function createSeenStore(getStorage = defaultStorage) {
  const key = (id) => `${TOUR_KEY_PREFIX}${id}`;
  return {
    has(id) {
      try { return getStorage()?.getItem(key(id)) === 'seen'; } catch { return false; }
    },
    mark(id) {
      try { getStorage()?.setItem(key(id), 'seen'); } catch { /* storage blocked: tour may show again */ }
    },
    clear(id) {
      try { getStorage()?.removeItem(key(id)); } catch { /* nothing to clear */ }
    },
  };
}

// ─── Steps ───────────────────────────────────────────────────────────

/** True when an element is rendered (not display:none, not inside [hidden]). */
export function isShown(el) {
  if (!el || typeof el.getClientRects !== 'function') return false;
  if (el.closest?.('[hidden]')) return false;
  return el.getClientRects().length > 0;
}

/** Every rendered element in `root` tagged with this data-tour token. */
export function findTargets(root, target) {
  if (!root?.querySelectorAll) return [];
  return Array.from(root.querySelectorAll(`[data-tour~="${target}"]`)).filter(isShown);
}

/**
 * Keep only the steps whose target is currently on screen.
 * @param {Array<{target: string}>} steps
 * @param {(target: string) => unknown[]} resolve  returns the shown elements for a target
 */
export function visibleSteps(steps, resolve) {
  return steps.filter((step) => {
    const found = resolve(step.target);
    return Array.isArray(found) ? found.length > 0 : Boolean(found);
  });
}

/** Smallest rectangle around several DOMRects, plus padding. */
export function unionRect(rects, pad = 0) {
  if (!rects.length) return null;
  let top = Infinity, left = Infinity, right = -Infinity, bottom = -Infinity;
  for (const r of rects) {
    top = Math.min(top, r.top); left = Math.min(left, r.left);
    right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom);
  }
  top -= pad; left -= pad; right += pad; bottom += pad;
  return { top, left, right, bottom, width: right - left, height: bottom - top };
}

// ─── Positioning ─────────────────────────────────────────────────────

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Where to put the card next to a target (viewport coordinates).
 * Prefers below the target; flips above when there's no room below, and clamps to the
 * screen edges horizontally. The arrow points at the target's centre.
 *
 * @param {{top:number,left:number,width:number,height:number}} target
 * @param {{width:number,height:number}} card
 * @param {{width:number,height:number,top?:number}} view   top = height covered by a sticky header
 * @returns {{top:number,left:number,placement:'above'|'below',arrowX:number}}
 */
export function placeCard(target, card, view, { gap = 12, margin = 12, arrowInset = 18 } = {}) {
  const viewTop = (view.top ?? 0) + margin;
  const viewBottom = view.height - margin;
  const tBottom = target.top + target.height;
  const need = card.height + gap;
  const spaceBelow = viewBottom - tBottom;
  const spaceAbove = target.top - viewTop;

  let placement;
  if (spaceBelow >= need) placement = 'below';
  else if (spaceAbove >= need) placement = 'above';
  else placement = spaceBelow >= spaceAbove ? 'below' : 'above';

  let top = placement === 'below' ? tBottom + gap : target.top - gap - card.height;
  top = clamp(top, viewTop, Math.max(viewTop, viewBottom - card.height));

  const centre = target.left + target.width / 2;
  const left = clamp(centre - card.width / 2, margin, Math.max(margin, view.width - margin - card.width));
  const arrowX = clamp(centre - left, arrowInset, Math.max(arrowInset, card.width - arrowInset));
  return { top, left, placement, arrowX };
}

/**
 * How far to scroll (px, positive = down) so the target, and the card when it sits next
 * to it, are on screen. 0 when they already are.
 *
 * @param {{top:number,height:number}} target   viewport rect
 * @param {number} cardHeight
 * @param {{height:number,top?:number}} view
 * @param {{docked?:boolean,gap?:number,margin?:number}} opts
 *   docked: the card sits at the bottom of the screen, so the target must fit above it.
 */
export function scrollOffset(target, cardHeight, view, { docked = false, gap = 12, margin = 12 } = {}) {
  const areaTop = (view.top ?? 0) + margin;
  const areaBottom = view.height - margin - (docked ? cardHeight + margin : 0);
  const tTop = target.top, tBottom = target.top + target.height;

  const fits = tTop >= areaTop && tBottom <= areaBottom;
  if (docked) {
    if (fits) return 0;
  } else if (fits && (tBottom + gap + cardHeight <= areaBottom || tTop - gap - cardHeight >= areaTop)) {
    return 0;
  }

  const blockBottom = docked ? tBottom : tBottom + gap + cardHeight;
  const areaH = areaBottom - areaTop;
  if (blockBottom - tTop <= areaH) {
    return Math.round((tTop + blockBottom) / 2 - (areaTop + areaBottom) / 2);
  }
  return Math.round(tTop - areaTop);   // too tall: line the target's top up with the area's top
}

// ─── Controller ──────────────────────────────────────────────────────

const DOCK_BELOW = 600;   // px; narrower screens dock the card to the bottom

/**
 * @param {{
 *   ui: { root: HTMLElement, spot: HTMLElement, card: HTMLElement, arrow: HTMLElement,
 *         title: HTMLElement, body: HTMLElement, count: HTMLElement,
 *         back: HTMLButtonElement, next: HTMLButtonElement, skip: HTMLButtonElement,
 *         close: HTMLButtonElement },
 *   store?: ReturnType<typeof createSeenStore>,
 *   headerInset?: () => number,
 * }} options
 */
export function createTour({ ui, store = createSeenStore(), headerInset = () => 0 }) {
  let active = null;   // { id, steps, index, scope, returnFocus }
  let frame = 0;
  let settleUntil = 0;   // late layout shifts (lazy images) re-scroll until then
  const SETTLE_MS = 1500;
  const resizes = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => {
        if (!active) return;
        schedule();
        if (performance.now() < settleUntil) scrollIntoView();
      })
    : null;
  const reduceMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const docked = () => window.innerWidth < DOCK_BELOW;

  function targetRect(step) {
    const els = findTargets(active.scope, step.target);
    return unionRect(els.map((el) => el.getBoundingClientRect()), 6);
  }

  function layout() {
    frame = 0;
    if (!active) return;
    const rect = targetRect(active.steps[active.index]);
    if (!rect) return;
    const isDocked = docked();
    ui.root.classList.toggle('is-docked', isDocked);

    Object.assign(ui.spot.style, {
      top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`, height: `${rect.height}px`,
    });

    const view = { width: window.innerWidth, height: window.innerHeight, top: headerInset() };
    const card = { width: ui.card.offsetWidth, height: ui.card.offsetHeight };
    if (isDocked) {
      ui.card.style.top = ''; ui.card.style.left = '';
      const cardLeft = ui.card.getBoundingClientRect().left;
      const centre = rect.left + rect.width / 2 - cardLeft;
      ui.card.dataset.placement = 'docked';
      ui.arrow.style.left = `${Math.max(18, Math.min(card.width - 18, centre))}px`;
      // The arrow points up from a docked card only if the target sits just above it.
      const gapAbove = ui.card.getBoundingClientRect().top - rect.bottom;
      ui.arrow.hidden = gapAbove < 0 || gapAbove > 48;
    } else {
      const pos = placeCard(rect, card, view);
      ui.card.style.top = `${pos.top}px`;
      ui.card.style.left = `${pos.left}px`;
      ui.card.dataset.placement = pos.placement;
      ui.arrow.style.left = `${pos.arrowX}px`;
      // Hide the arrow if clamping pushed the card over the target.
      ui.arrow.hidden = pos.placement === 'below' ? pos.top < rect.bottom : pos.top + card.height > rect.top;
    }
  }

  const schedule = () => { if (!frame) frame = requestAnimationFrame(layout); };

  function scrollIntoView() {
    const rect = targetRect(active.steps[active.index]);
    if (!rect) return;
    const view = { height: window.innerHeight, top: headerInset() };
    const dy = scrollOffset(rect, ui.card.offsetHeight, view, { docked: docked() });
    // Absolute, so a second call (or the browser restoring scroll on reload) can't stack.
    if (dy) window.scrollTo({ top: window.scrollY + dy, behavior: reduceMotion() ? 'instant' : 'smooth' });
  }

  function render(focusTarget) {
    const { steps, index } = active;
    const step = steps[index];
    ui.title.textContent = step.title;
    ui.body.textContent = step.body;
    ui.count.textContent = `${index + 1} of ${steps.length}`;
    ui.back.disabled = index === 0;
    ui.next.textContent = index === steps.length - 1 ? 'Done' : 'Next';
    ui.card.classList.remove('is-entering');
    void ui.card.offsetWidth;            // restart the entry animation
    ui.card.classList.add('is-entering');
    layout();
    settleUntil = performance.now() + SETTLE_MS;
    scrollIntoView();
    schedule();
    (focusTarget ?? ui.card).focus({ preventScroll: true });
  }

  function go(delta, focusTarget) {
    if (!active) return;
    let i = active.index + delta;
    // Skip a step whose target disappeared since the tour started.
    while (i >= 0 && i < active.steps.length && !findTargets(active.scope, active.steps[i].target).length) i += delta;
    if (i >= active.steps.length) return end();
    if (i < 0) return;
    active.index = i;
    render(focusTarget);
  }

  function onKey(e) {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); end(); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && ui.card.contains(document.activeElement)) {
      // Arrow keys move between the card's buttons (Skip, Back, Next).
      const buttons = [ui.skip, ui.back, ui.next].filter((b) => !b.disabled);
      const at = buttons.indexOf(document.activeElement);
      const step = e.key === 'ArrowRight' ? 1 : -1;
      const nextIndex = at < 0 ? (step > 0 ? 0 : buttons.length - 1) : (at + step + buttons.length) % buttons.length;
      buttons[nextIndex]?.focus();
      e.preventDefault();
    }
  }

  ui.next.addEventListener('click', () => go(1, ui.next));
  ui.back.addEventListener('click', () => go(-1, ui.back.disabled ? ui.next : ui.back));
  ui.skip.addEventListener('click', () => end());
  ui.close.addEventListener('click', () => end());

  /**
   * Start a tour. Returns false (and does nothing) when no step has a visible target.
   * @param {string} id   'adaptive' | 'sam'; also the seen-flag name
   * @param {Array<{target:string,title:string,body:string}>} allSteps
   * @param {ParentNode} scope   where to look for data-tour targets (the active panel)
   */
  function start(id, allSteps, scope) {
    if (active) end({ restoreFocus: false });
    const steps = visibleSteps(allSteps, (t) => findTargets(scope, t));
    if (!steps.length) return false;
    active = { id, steps, index: 0, scope, returnFocus: document.activeElement };
    ui.root.hidden = false;
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    resizes?.observe(document.body);
    render(ui.card);
    return true;
  }

  /** Close the tour and remember it as seen (finished, skipped or dismissed). */
  function end({ restoreFocus = true } = {}) {
    if (!active) return;
    const { id, returnFocus } = active;
    active = null;
    store.mark(id);
    ui.root.hidden = true;
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    resizes?.disconnect();
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    if (restoreFocus && returnFocus?.isConnected && typeof returnFocus.focus === 'function') {
      returnFocus.focus({ preventScroll: true });
    }
  }

  return {
    start,
    end,
    /** Start only if this visitor hasn't seen (finished or dismissed) this tour. */
    startIfNew(id, steps, scope) { return !store.has(id) && start(id, steps, scope); },
    get activeId() { return active?.id ?? null; },
  };
}
