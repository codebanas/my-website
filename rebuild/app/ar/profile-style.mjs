import { readPricingStyle } from "./pricing-style.mjs";
import { studioLaunchColors } from "./ar-launch-colors.mjs";

const key = code => "banas:profile-style:" + code;
const memory = new Map();

// Local preview until the checkout has an authenticated profile store.
export function saveProfileStyle(code, plan, style = readPricingStyle() ?? studioLaunchColors(), storage) {
  const { colorA, colorB, gradientStyle = "linear", angle = 0, midpoint = 50 } = style;
  const profile = { plan, colorA, colorB, gradientStyle, angle, midpoint };
  memory.set(code, profile);
  try {
    (storage ?? window.localStorage).setItem(key(code), JSON.stringify(profile));
  } catch { /* Keep the in-memory copy if storage is disabled. */ }
}

export function readProfileStyle(code, storage) {
  if (!code) return null;
  try {
    const saved = JSON.parse((storage ?? window.localStorage).getItem(key(code)));
    if (saved && ["free", "plus", "pro"].includes(saved.plan)) return saved;
  } catch { /* Ignore unreadable drafts. */ }
  return memory.get(code) ?? null;
}

const faces = Array.from("😀😃😄😁😆😅😂🤣😊😇🙂🙃😉😌😍🥰😘😗😙😚😋😛😝😜🤪🤨🧐🤓😎🥳😏😒😞😔😟😕🙁😣😖😫😩🥺😢😭😤😠😡🤯😳🥵🥶😱😨😰😥🤗🤔🤭🤫🤥😶😐😑😬🙄😯😦😧😮😲🥱😴🤤😪😵🤐🥴🤠");

export function pickFaces(random = Math.random, storage) {
  const last = "banas:last-emotions";
  let prior = [];
  try { prior = Array.from((storage ?? window.sessionStorage).getItem(last) || "").slice(0,3); } catch {}
  const pool = faces.filter(face => !prior.includes(face));
  const chosen = Array.from({ length: 3 }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
  try { (storage ?? window.sessionStorage).setItem(last, chosen.join("")); } catch {}
  return chosen;
}
