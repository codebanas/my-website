// Keep the visual pointer independent of the character render loop.
const NATIVE_CONTROLS = 'a[href], button, summary, label[for], input, textarea, select, [contenteditable], [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [data-clickable], [aria-disabled="true"], [inert]';
const SOLID_TARGETS = '[data-vayn-cursor-solid], [data-typebox], [data-type-box], [data-cta], [role="dialog"]';

export function cursorMode(target, canvas, hot) {
  // Native CSS handles the shared hand, text selection and disabled states,
  // including nested SVG hits. Never hide the native cursor on these controls.
  if (target?.closest?.(NATIVE_CONTROLS)) return "native";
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
    if (mode === "native" || mode === "vayn") {
      dot.hidden = true;
      surface.dataset.studioCursor = mode;
      return;
    }
    dot.hidden = false;
    surface.dataset.studioCursor = "active";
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
