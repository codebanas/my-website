"use client";

function getNextSegment(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.disabled || input.readOnly) return null;
  const group = event.currentTarget;
  const fields = [...group.querySelectorAll("input")]
    .filter(field => field.closest("[data-segmented-fields]") === group);
  const index = fields.indexOf(input);
  if (index === -1) return null;
  const next = fields.slice(index + 1).find(field =>
    !field.disabled && !field.readOnly && field.type !== "hidden" && field.getClientRects().length
  );
  return next ?? null;
}

function advanceOnLimit(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.maxLength < 1 ||
      event.nativeEvent.isComposing || event.nativeEvent.inputType?.startsWith("delete") ||
      input.value.length < input.maxLength || document.activeElement !== input) return;
  getNextSegment(event)?.focus();
}

function advanceOnEnter(event) {
  if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return;
  const next = getNextSegment(event);
  if (!next) return;
  event.preventDefault();
  next.focus();
}

export default function SegmentedFields({ children, ...props }) {
  return (
    <span {...props} data-segmented-fields="" onInput={advanceOnLimit} onKeyDown={advanceOnEnter}>
      {children}
    </span>
  );
}
