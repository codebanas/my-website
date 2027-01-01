const key = "banas:pricing-style";
let latest = null;

// Only carry material settings across routes. No photo or account data.
export function savePricingStyle({colorA,colorB,gradientStyle,angle,midpoint},storage) {
  latest = {colorA,colorB,gradientStyle,angle,midpoint};
  try { (storage ?? window.sessionStorage).setItem(key, JSON.stringify(latest)); } catch {}
}

export function readPricingStyle(storage) {
  try {
    const saved = JSON.parse((storage ?? window.sessionStorage).getItem(key));
    return saved && typeof saved === "object" ? saved : null;
  } catch { return storage ? null : latest; }
}
