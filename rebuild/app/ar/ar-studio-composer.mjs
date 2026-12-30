// The heading keeps its existing scramble timing; results visibility is instant.
export const STUDIO_COMPOSER_MS=280;
export const studioResultsVisible=(composerOpen,hasResults)=>!!(composerOpen&&hasResults);
export function studioComposerFont(width,preferred,measure){
  let font=preferred;
  while(font>4&&Math.max(measure("I'M READY",font),measure("TYPING...",font))>width)font-=4;
  return font;
}
