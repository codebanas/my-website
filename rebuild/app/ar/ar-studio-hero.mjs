// Keep the original Figma 70x128 arrowhead and 12px stroke proportional.
// Its height follows the capital letters, rather than the letter stem.
export const HERO_ARROW_HEAD_ASPECT=70/128;
export const HERO_ARROW_STROKE_RATIO=12/128;
export function fitStudioHeroTypography(width,height,topAt100,bottomAt100,bottomRows=1,capRatio=.73){
  const rows=bottomRows===2?2:1;
  if(!(width>16&&topAt100>0&&bottomAt100>0))return null;
  const cap=Math.max(.5,Math.min(1,capRatio));
  const greetingRatio=topAt100/100;
  // Wide screens reserve a second greeting-width block for the arrow.
  // Narrow screens reserve the head plus a short shaft and fill the rest.
  const topWidthRatio=rows===1?2*greetingRatio:greetingRatio+HERO_ARROW_HEAD_ASPECT*cap+.12;
  const font=Math.max(0,Math.min(
    (width-16)/topWidthRatio,
    width*100/bottomAt100,
    Math.max(0,height-16*rows)/(rows+1)
  ));
  const greeting=font*greetingRatio,arrowHeight=font*cap;
  return {font,greeting,arrowHeight,stroke:arrowHeight*HERO_ARROW_STROKE_RATIO,
    arrowWidth:rows===1?greeting:width-greeting-16};
}
