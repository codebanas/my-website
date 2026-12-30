// Synchronize the existing scramble/reveal with the 3D presentation.
export const STUDIO_COMPOSER_MS=280;
export function composerPresentation({from,to,start,reduced=false},now){
  const t=reduced?1:Math.max(0,Math.min(1,(now-start)/STUDIO_COMPOSER_MS));
  const eased=t*t*(3-2*t);
  const progress=from+(to-from)*eased;
  return {progress,scale:1-progress,rotation:Math.PI*4*progress,done:t===1};
}
export function studioComposerFont(width,preferred,measure){
  let font=preferred;
  while(font>4&&Math.max(measure("I'M READY",font),measure("TYPING...",font))>width)font-=4;
  return font;
}
