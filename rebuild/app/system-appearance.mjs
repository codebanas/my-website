// CSS controls all DOM colors before hydration; this bridge is for non-CSS consumers.
export const SYSTEM_APPEARANCE_QUERY = "(prefers-color-scheme: light)";
export function readSystemAppearance(win=globalThis.window, media=win?.matchMedia?.(SYSTEM_APPEARANCE_QUERY)) {
  const mode=media?.matches?"light":"dark";
  const style=win?.document?.documentElement && win.getComputedStyle(win.document.documentElement);
  const black=style?.getPropertyValue("--neutral-black").trim() || "#000000";
  const white=style?.getPropertyValue("--neutral-white").trim() || "#FAFAFA";
  return {mode,background:mode==="light"?white:black,foreground:mode==="light"?black:white};
}
export function watchSystemAppearance(callback,win=globalThis.window){
  const media=win?.matchMedia?.(SYSTEM_APPEARANCE_QUERY);
  const update=()=>callback(readSystemAppearance(win,media));
  update();
  if(media?.addEventListener){media.addEventListener("change",update);return()=>media.removeEventListener("change",update);}
  if(media?.addListener){media.addListener(update);return()=>media.removeListener(update);}
  return()=>{};
}
