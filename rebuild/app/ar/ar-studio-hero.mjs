// The bottom line gets first claim on the available width. Leave enough
// vertical space for a separate top line and its 16px gap.
export function fitStudioHeroTypography(width,height,topAt100,bottomAt100){
  const available=Math.max(2,height-16);
  if(!(width>0&&topAt100>0&&bottomAt100>0))return null;
  const bottom=Math.min(width*100/bottomAt100,available*.68);
  const top=Math.min(width*.85*100/topAt100,available-bottom);
  return {top,bottom};
}
