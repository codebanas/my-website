// Fit each responsive arrangement using measured font widths at 100px.
// The top always stays together; the bottom has one or two justified rows.
export function fitStudioHeroTypography(width,height,topAt100,bottomAt100,bottomRows=1){
  const rows=bottomRows===2?2:1;
  const available=Math.max(rows+1,height-16*rows);
  if(!(width>16&&topAt100>0&&bottomAt100>0))return null;
  const bottom=Math.min(width*100/bottomAt100,available*.68/rows);
  const top=Math.min((width-16)*100/topAt100,available-bottom*rows);
  return {top,bottom};
}
