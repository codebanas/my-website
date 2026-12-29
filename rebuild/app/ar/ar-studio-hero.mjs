// The original Figma curve is preserved. Its wider viewBox accommodates
// a font-weight stroke without clipping the left ends of the curve.
export const HERO_ARROW_HEAD_ASPECT=82/128;
export function fitStudioHeroTypography(width,height,topAt100,bottomAt100,bottomRows=1,capRatio=.73,stemRatio=.12){
  const rows=bottomRows===2?2:1;
  if(!(width>16&&topAt100>0&&bottomAt100>0))return null;
  const cap=Math.max(.5,Math.min(1,capRatio));
  const greetingRatio=topAt100/100;
  const topWidthRatio=rows===1?2*greetingRatio:greetingRatio+HERO_ARROW_HEAD_ASPECT*cap+.12;
  const font=Math.max(0,Math.min(
    (width-16)/topWidthRatio,
    width*100/bottomAt100,
    Math.max(0,height-16*rows)/(rows+1)
  ));
  const greeting=font*greetingRatio,arrowHeight=font*cap;
  const stroke=font*stemRatio;
  return {font,greeting,arrowHeight,stroke,
    arrowWidth:rows===1?greeting:width-greeting-16};
}
// Measure the real H stem away from its crossbar, and comma descent.
// The high-resolution sample avoids guessing the weight from cap height.
export function measureHeroFont(title){
  const style=getComputedStyle(title),canvas=document.createElement("canvas");
  canvas.width=500;canvas.height=500;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)return {stem:.12,comma:.15};
  ctx.font=style.fontWeight+" 400px "+style.fontFamily;
  ctx.textBaseline="alphabetic";ctx.fillStyle="#000";
  ctx.fillText("H",8,400);
  const metrics=ctx.measureText("H");
  const y=Math.max(0,Math.round(400-metrics.actualBoundingBoxAscent*.75));
  const row=ctx.getImageData(0,y,500,1).data;
  let count=0,started=false;
  for(let x=0;x<500;x++){
    if(row[x*4+3]>127){started=true;count++;}
    else if(started)break;
  }
  return {stem:count>0?count/400:.12,comma:Math.max(0,ctx.measureText(",").actualBoundingBoxDescent/400)};
}
export const heroRowOffset=(naturalGap,previousOffset,targetGap)=>targetGap-naturalGap+previousOffset;
export const heroFirstGap=(commaDescent)=>Math.max(16,commaDescent+4);
