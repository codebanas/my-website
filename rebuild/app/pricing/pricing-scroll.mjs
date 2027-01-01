export const SCROLL_THRESHOLD = 24;

// All coordinates except scrollY come from layout, never the animated transform.
export function pricingPosition({ top, height, viewport, back }, scrollY) {
  const y = Math.max(0, scrollY);
  const available = viewport - back;
  const fits = height <= available;
  const target = back + (fits ? (available - height) / 2 : 40);
  const travel = top - target;
  const active = y > SCROLL_THRESHOLD;
  return {
    lift: active ? travel : 0,
    // If the whole group won't fit, release it once the hero has scrolled away.
    compensation: fits ? y : Math.min(y, Math.max(0, travel)),
    centered: active && fits,
  };
}
