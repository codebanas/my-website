// The original heading scramble/reveal and the avatar pop share one clock.
export const STUDIO_COMPOSER_MS=280;
export const FUR_POP_AT=.24;
export const FUR_POP_COUNT=96;
const clamp01=n=>Math.max(0,Math.min(1,n));
export function composerPresentation({from,to,start,reduced=false},now){
  const t=reduced?1:clamp01((now-start)/STUDIO_COMPOSER_MS);
  const progress=from+(to-from)*t;
  const visible=progress<FUR_POP_AT;
  // Balloon-like anticipation, followed by a single-frame disappearance,
  // rather than a rotation or a slow shrink. Reverse the same path on close.
  const swell=visible?1+.085*Math.sin(Math.PI*.5*progress/FUR_POP_AT):1;
  const burst=clamp01((progress-FUR_POP_AT)/(1-FUR_POP_AT));
  return {progress,visible,swell,burst,particles:!reduced&&progress>=FUR_POP_AT&&progress<1,done:t===1};
}
export function furPopParticle(burst,seed){
  const t=clamp01(burst);
  const spread=1-(1-t)**2.4;
  // Distinct tuft lifetimes and a fast initial puff, with soft dissipating tips.
  const fadeAt=.47+seed*.26;
  const fade=1-clamp01((t-fadeAt)/(1-fadeAt));
  return {spread,opacity:fade*fade,size:(.78+.4*seed)*(1+.18*Math.sin(Math.PI*t)),fall:t*t};
}
export function studioComposerFont(width,preferred,measure){
  let font=preferred;
  while(font>4&&Math.max(measure("I'M READY",font),measure("TYPING...",font))>width)font-=4;
  return font;
}
