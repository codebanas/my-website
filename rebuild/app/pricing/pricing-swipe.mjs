// Distance is measured in slide widths including the gap, independent of scale.
export function planProgress(left, step, count) {
  const position = Math.max(0, Math.min(count - 1, left / step));
  return {
    active: Math.round(position),
    scales: Array.from({ length: count }, (_, i) =>
      1 - 0.05 * Math.min(1, Math.abs(position - i))
    ),
  };
}
