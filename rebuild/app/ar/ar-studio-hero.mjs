// Fit each responsive arrangement using measured font widths at 100px.
// The top always stays together; the bottom has one or two justified rows.
const TOP_TO_BOTTOM=1.25;

export function fitStudioHeroTypography(width,height,topAt100,bottomAt100,bottomRows=1){
  const rows=bottomRows===2?2:1;
  const available=Math.max(rows+1,height-16*rows);
  if(!(width>16&&topAt100>0&&bottomAt100>0))return null;
  const topWidthLimit=(width-16)*100/topAt100;
  // Keep the existing full-width lower line whenever it fits, but cap it
  // against both width and vertical budget so the top never loses hierarchy.
  const bottom=Math.min(width*100/bottomAt100,available*.68/rows,
    topWidthLimit/TOP_TO_BOTTOM,available/(rows+TOP_TO_BOTTOM));
  const top=Math.min(topWidthLimit,available-bottom*rows);
  return {top,bottom};
}


// The signature is a cap-height graphic, not a letter. Its swept diameter
// is slightly larger than its SVG viewport; reserve that plus 16px per gap.
export function fitHeroGapStars(words,capSize,capY,gap=16){
  if(!(capSize>0))return [];
  const diameter=capSize*1.06,result=[];
  for(let i=0;i<words.length-1;i++){
    const left=words[i].right,right=words[i+1].left,space=right-left;
    const n=Math.floor((space-gap)/(diameter+gap));
    if(n<=0)continue;
    const free=(space-n*diameter)/(n+1);
    for(let j=0;j<n;j++)result.push({x:left+free*(j+1)+diameter*(j+.5),y:capY,size:capSize,key:i+"-"+j});
  }
  return result;
}
