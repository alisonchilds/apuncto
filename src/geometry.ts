/**
 * `origin` is the visual-viewport position of an element with `position:fixed; top:0; left:0`.
 * Returns the `top`/`left` to assign so the fixed element lands on the requested visual point.
 * This keeps the sheet above the iOS keyboard whether or not the browser anchors fixed boxes
 * to the layout viewport.
 */
export function fixedCoordinates(
  visualTop: number,
  visualLeft: number,
  originTop: number,
  originLeft: number,
): { top: number; left: number } {
  return {
    top: visualTop - originTop,
    left: visualLeft - originLeft,
  };
}

/**
 * How far to scroll so `rect` sits in the band above a bottom sheet.
 * Positive scrolls the document down (the element moves up).
 */
export function revealScrollDelta(
  rect: { top: number; bottom: number },
  visibleTop: number,
  visibleBottom: number,
): number {
  if (!Number.isFinite(visibleTop) || !Number.isFinite(visibleBottom) || visibleBottom - visibleTop < 80) return 0;
  if (rect.top >= visibleTop && rect.bottom <= visibleBottom) return 0;
  const height = Math.max(0, rect.bottom - rect.top);
  const room = visibleBottom - visibleTop;
  const targetTop = height >= room ? visibleTop : Math.min(visibleTop + 48, visibleBottom - height - 8);
  return rect.top - targetTop;
}

/** True when the visual viewport has shrunk enough that a software keyboard is the likely cause. */
export function isKeyboardOpen(layoutHeight: number, visualHeight: number): boolean {
  if (!Number.isFinite(layoutHeight) || !Number.isFinite(visualHeight) || layoutHeight <= 0) return false;
  return layoutHeight - visualHeight > 140;
}

export function measureFixedOrigin(): { top: number; left: number } {
  const probe = document.createElement('div');
  probe.setAttribute('data-pinpoint-ignore', '');
  probe.style.setProperty('position', 'fixed', 'important');
  probe.style.setProperty('top', '0', 'important');
  probe.style.setProperty('left', '0', 'important');
  probe.style.setProperty('width', '0', 'important');
  probe.style.setProperty('height', '0', 'important');
  probe.style.setProperty('margin', '0', 'important');
  probe.style.setProperty('padding', '0', 'important');
  probe.style.setProperty('border', '0', 'important');
  probe.style.setProperty('visibility', 'hidden', 'important');
  probe.style.setProperty('pointer-events', 'none', 'important');
  document.body.appendChild(probe);
  const rect = probe.getBoundingClientRect();
  probe.remove();
  return { top: rect.top, left: rect.left };
}
