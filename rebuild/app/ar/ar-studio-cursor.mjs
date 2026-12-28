// Keep the visual pointer independent of the character render loop.
const SOLID_TARGETS = '[data-vayn-cursor-solid], [data-typebox], [data-type-box], [data-cta], button, a[href], input, textarea, select, [role="button"], [role="dialog"], [contenteditable]';

// Navigation is the exception to the solid UI mode. Resolve nested SVG/text
// hits to their interactive ancestor, not the navbar wrapper or blank space.
const NAV_CLICKABLE = 'a[href], button, [role="button"], [role="link"]';
const MAIN_NAV = 'nav[aria-label="Main navigation"]';

export function cursorMode(target, canvas, hot) {
  const control = target?.closest?.(NAV_CLICKABLE);
  if (control?.closest?.(MAIN_NAV) && !control.matches?.(':disabled, [aria-disabled="true"]')) return "nav";
  if (target?.closest?.(SOLID_TARGETS)) return "ui";
  return target === canvas && hot ? "vayn" : "environment";
}

export function createStudioCursor({surface, dot, canvas, isReady, isHot}) {
  let target = null;
  function hide() {
    target = null;
    dot.hidden = true;
    delete surface.dataset.studioCursor;
  }
  function refresh() {
    if (!isReady()) { if (target) hide(); return; }
    if (!target) return;
    const mode = cursorMode(target, canvas, isHot());
    if (dot.dataset.mode !== mode) dot.dataset.mode = mode;
    if (dot.hidden) {
      dot.hidden = false;
      surface.dataset.studioCursor = "active";
    }
  }
  function move(event) {
    if (event.pointerType !== "mouse" || !isReady() || !surface.contains(event.target)) {
      hide();
      return;
    }
    target = event.target;
    dot.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
    refresh();
  }
  return {move, refresh, hide};
}
