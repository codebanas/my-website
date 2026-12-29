// Exact Figma arrowhead is 70x128 with a 12px stroke. Scale all
// dimensions together to the measured stem of the active bold font.
export const HERO_ARROW_HEAD_WIDTH=70/12;
export const HERO_ARROW_HEAD_HEIGHT=128/12;
export function fitStudioHeroTypography(width,height,topAt100,bottomAt100,bottomRows=1,stemRatio=.105){
  const rows=bottomRows===2?2:1;
  if(!(width>16&&topAt100>0&&bottomAt100>0))return null;
  const strokeRatio=Math.max(.06,Math.min(.18,stemRatio));
  const topRatio=Math.max(1,HERO_ARROW_HEAD_HEIGHT*strokeRatio);
  const font=Math.max(0,Math.min(
    (width-16)/(topAt100/100+HERO_ARROW_HEAD_WIDTH*strokeRatio+.12),
    width*100/bottomAt100,
    Math.max(0,height-16*rows)/(rows+topRatio)
  ));
  return {font,stroke:font*strokeRatio};
}
// Rasterize H once at measurement scale. The first contiguous dark stem
// through the upper quarter of the glyph supplies its actual stroke weight.
export function measureHeroStem(title){
  const style=getComputedStyle(title);
  const canvas=document.createElement("canvas");canvas.width=180;canvas.height=160;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)return .105;
  ctx.font=style.fontWeight+" 100px "+style.fontFamily;
  ctx.textBaseline="alphabetic";ctx.fillStyle="#000";ctx.fillText("H",8,120);
  const metrics=ctx.measureText("H"),y=Math.round(120-metrics.actualBoundingBoxAscent*.75);
  const row=ctx.getImageData(0,Math.max(0,y),180,1).data;
  let count=0,started=false;
  for(let x=0;x<180;x++){if(row[x*4+3]>127){started=true;count++;}else if(started)break;}
  return count>0?count/100:.105;
}
