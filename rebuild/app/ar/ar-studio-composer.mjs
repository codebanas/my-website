// The heading keeps its existing scramble timing; results visibility is instant.
export const STUDIO_COMPOSER_MS=280;
export const studioResultsVisible=(composerOpen,hasResults)=>!!(composerOpen&&hasResults);
export function studioComposerFont(width,preferred,measure){
  let font=preferred;
  while(font>4&&Math.max(measure("I'M READY",font),measure("TYPING...",font))>width)font-=4;
  return font;
}

// The measured cap rectangle is authoritative, independent of viewport height,
// keyboard geometry or the hidden greeting. Keep the character centered on it.
export function studioComposerAvatarFrame(cap,canvas){
  if(!cap||!(cap.height>0)||!(canvas.height>0))return null;
  return {target:cap.height+32,center:(cap.top+cap.bottom)/2-canvas.top};
}
export const studioComposerBlocked=(open,focused,hasResults)=>!!(open&&(focused||hasResults));
