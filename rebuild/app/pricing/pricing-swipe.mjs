// Distance is measured in slide widths including the gap, independent of scale.
export function planProgress(left, step, count) {
  const raw = Math.max(0, Math.min(count - 1, left / step));
  const nearest = Math.round(raw);
  // scrollLeft can settle half a pixel away from a fractional slide width.
  const position = Math.abs(raw - nearest) * step <= 0.5 ? nearest : raw;
  return {
    active: Math.round(position),
    scales: Array.from({ length: count }, (_, i) =>
      1 - 0.05 * Math.min(1, Math.abs(position - i))
    ),
  };
}
