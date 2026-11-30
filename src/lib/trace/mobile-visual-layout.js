// Move the existing controls with their listeners and state. Comment markers restore
// their exact desktop positions when a resize crosses the layout breakpoint.
export const MOBILE_VISUAL_QUERY = '(max-width: 899px)';
export const SHORT_LANDSCAPE_QUERY = '(min-width: 520px) and (max-width: 899px) and (orientation: landscape) and (max-height: 480px)';
export const IMAGE_CONTROLS = ['feature-controls', 'site-controls', 'seed-background', 'color-controls', 'reveal-controls', 'zoom-open'];

export function mobileVisualLayout(root) {
  const find = id => root.querySelector(`#trace-${id}`);
  const toolbar = find('mobile-view-controls');
  const visualZone = root.querySelector('.visual-zone');
  const content = root.querySelector('.step-content');
  const revealGroup = find('reveal-controls');
  const zoomButton = find('zoom-open');
  const zoomMarker = root.ownerDocument.createComment('desktop zoom position');
  zoomButton.before(zoomMarker);
  const moves = [
    [root.querySelector('.step-title'), visualZone.parentElement, visualZone],
    ...IMAGE_CONTROLS.filter(id => id !== 'zoom-open').map(id => [find(id), toolbar]),
    [root.querySelector('.speech-player'), content],
  ].map(([node, destination, before]) => {
    const marker = root.ownerDocument.createComment('desktop position');
    node.before(marker);
    return { node, destination, before, marker };
  });
  let active = false;
  function place(mobile, withReveal = false) {
    const layoutChanged = active !== mobile;
    const zoomDestination = withReveal ? revealGroup : mobile ? toolbar : zoomMarker.parentElement;
    const moveZoom = zoomButton.parentElement !== zoomDestination;
    if (!layoutChanged && !moveZoom) return;

    const focused = root.ownerDocument.activeElement;
    const restoreFocus = (layoutChanged && moves.some(({ node }) => node.contains(focused)))
      || (moveZoom && focused === zoomButton);
    if (layoutChanged) {
      active = mobile;
      toolbar.hidden = !active;
      for (const { node, destination, before, marker } of moves) {
        if (active) destination.insertBefore(node, before ?? null);
        else marker.after(node);
      }
    }
    if (moveZoom) {
      if (withReveal || mobile) zoomDestination.insertBefore(zoomButton, null);
      else zoomMarker.after(zoomButton);
    }
    if (restoreFocus && focused !== root.ownerDocument.activeElement) {
      focused.focus({ preventScroll: true });
    }
  }
  return { toolbar, place, get active() { return active; } };
}
