// The upright gradient runs from A at the feet to B at the head.
export const VAYN_GREEN="#99eab2";
const hex=(value,fallback)=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():fallback;
export function studioLaunchColors(appearance,win=globalThis.window){
  const style=win?.document?.documentElement&&win.getComputedStyle(win.document.documentElement);
  return {
    colorA:hex(appearance?.foreground,appearance?.mode==="light"?"#000000":"#fafafa"),
    colorB:hex(style?.getPropertyValue("--color-vayn-accent").trim(),VAYN_GREEN)
  };
}
// Only the original launch gradient follows the theme. Never overwrite a
// chosen pattern, custom direction, or committed custom endpoint.
export function followsLaunchColors(value,launch){
  return !!(launch&&value?.gradientStyle==="linear"&&value.angle===0&&value.midpoint===50&&value.colorA===launch.colorA&&value.colorB===launch.colorB);
}
