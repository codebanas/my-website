import {STUDIO_COLOR_STYLES,skinPlanTier} from "./ar-color-patterns.mjs";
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
// Positive bottom inset lifts the alternate block; negative inset lowers it.
// Use measured cap baselines instead of either title's line-box boundary.
export const heroBaselineInset=(currentInset,alternateBaseline,originalBaseline)=>currentInset+alternateBaseline-originalBaseline;

// All rows share one font; the expanded layout uses vertical space above the
// unchanged title bottom, never changes the character's walking-depth rail.
export const STYLE_HERO_ROWS={
  desktop:["TAP ME","TO SEE DIFFERENT STYLES"],
  compact:["TAP ME","TO SEE","DIFFERENT STYLES"],
  narrow:["TAP ME","TO SEE","DIFFERENT","STYLES"],
};
export function fitStyleHeroTypography(width,baseHeight,availableHeight,measure,compact,cap=.73,stem=.12,firstGap=16,nextGap=16){
  const fit=(rows,maxHeight)=>{
    const greeting=measure[rows[0]]/100;
    const topRatio=compact?greeting+HERO_ARROW_HEAD_ASPECT*cap:greeting*2;
    const n=rows.length-1;
    const gaps=firstGap+(n-1)*nextGap;
    const maxRow=Math.max(...rows.slice(1).map(row=>measure[row]/100));
    const font=Math.max(0,Math.min((width-16)/topRatio,width/maxRow,(maxHeight-gaps)/(1+n*cap)));
    return {rows,font,greeting:font*greeting,arrowHeight:font*cap,stroke:font*stem,height:font*(1+n*cap)+gaps};
  };
  if(!compact)return fit(STYLE_HERO_ROWS.desktop,baseHeight);
  const normal=fit(STYLE_HERO_ROWS.compact,baseHeight);
  const expanded=fit(STYLE_HERO_ROWS.narrow,Math.max(baseHeight,availableHeight));
  return expanded.font>normal.font*1.18?expanded:normal;
}
// Same four scramble frames, deletion, then reveal as the typebox heading.
// Keep the actual line geometry independent of the transient strings.
export function studioHeadingFrames(previous,next,random=Math.random){
  const letters="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const scramble=Array.from({length:4},()=>previous.replace(/[a-z]/gi,()=>letters[Math.floor(random()*letters.length)]));
  const erase=Array.from({length:previous.length},(_,i)=>previous.slice(0,-i-1));
  const reveal=Array.from({length:next.length},(_,i)=>next.slice(0,i+1));
  return [{text:previous,next:false},...scramble.map(text=>({text,next:false})),...erase.map(text=>({text,next:false})),...reveal.map(text=>({text,next:true}))];
}
export const STYLE_TIER_CYCLE=Object.freeze(["free","plus","pro"]);
export function nextStylePattern(current,random=Math.random){
  const currentTier=skinPlanTier(current);
  const nextTier=STYLE_TIER_CYCLE[(STYLE_TIER_CYCLE.indexOf(currentTier)+1)%STYLE_TIER_CYCLE.length];
  const inTier=STUDIO_COLOR_STYLES.map(([style])=>style).filter(style=>skinPlanTier(style)===nextTier);
  const candidates=inTier.filter(style=>style!==current);
  const pool=candidates.length?candidates:inTier;
  return pool[Math.floor(random()*pool.length)];
}

// Same preferred sizes as Pricing. Fit longer phrases below this ceiling.
export const gridHeroFontSize=width=>width<=767
  ? Math.max(36,Math.min(48,width*.105))
  : Math.max(48,Math.min(112,width*.06));
// Keep the minimum word gap on the existing 4px spacing grid.
export const gridHeroWordGap=font=>Math.max(4,4*Math.round(font*.2/4));
export function layoutGridHero(width,font,parts,measure,cap=.73,compact=false,firstGap=16,nextGap=16){
  const gap=gridHeroWordGap(font);
  let position=0;
  const groups=parts.map(part=>part.split(" ").map(text=>{
    const token={text,from:position,length:text.length};position+=text.length+1;return token;
  }));
  const rows=[[]];
  const rowWidth=row=>row.reduce((sum,t)=>sum+measure(t.text,font),0)+Math.max(0,row.length-1)*gap;
  // Use both gutters. Keep a natural phrase break when each phrase fits
  // on one line, otherwise wrap all words across the available space.
  if(width<=0)return null;
  const twoLines=groups.every(group=>rowWidth(group)<=width);
  const queue=groups.flat();
  if(twoLines){
    rows[0]=groups[0];
    rows.push(groups[1]);
    queue.length=0;
  }
  while(queue.length){
    const row=rows.at(-1),token=queue[0];
    if(rowWidth([...row,token])<=width){row.push(queue.shift());continue;}
    if(row.length){rows.push([]);continue;}
    let n=token.text.length-1;
    while(n>0&&measure(token.text.slice(0,n)+"-",font)>width)n--;
    if(!n)return null;
    row.push({text:token.text.slice(0,n)+"-",from:token.from,length:n,hyphen:true});
    queue[0]={text:token.text.slice(n),from:token.from+n,length:token.length-n};
    rows.push([]);
  }
  // Avoid a lonely last word where the preceding row can spare a word.
  // Do not move the first phrase or split-word fragments.
  const last=rows.at(-1),previous=rows.at(-2);
  if(rows.length>2&&last.length===1&&previous.length>2&&!previous.at(-1).hyphen&&rowWidth([previous.at(-1),...last])<=width)last.unshift(previous.pop());
  return {rows,font,wordGap:gap,
    height:rows.length*font*cap+firstGap+Math.max(0,rows.length-2)*nextGap};
}
export function styleHeadingParts(styleTier){
  if(styleTier==="pro")return ["PRO INCLUDES ALL","FREE AND PLUS SKINS"];
  return styleTier==="plus"?["THIS BANAS STYLE","REQUIRES A PURCHASE"]:["TAP ME TO SEE","DIFFERENT STYLES"];
}

export function layoutAppearanceGridHero(width,font,measure,cap=.73,compact=false,firstGap=16,nextGap=16,styleTier="free"){
  return layoutGridHero(width,font,styleHeadingParts(styleTier),measure,cap,compact,firstGap,nextGap);
}

export function fitGridHeroPair(width,viewportWidth,available,measure,cap,comma,firstGap,nextGap,styleTier="free",normalParts=["HELLO, I'M BANAS","NICE TO MEET YOU"]){
  for(let font=gridHeroFontSize(viewportWidth);;font=Math.max(16,font-4)){
    const gap=Math.max(firstGap,heroFirstGap(comma*font));
    const normal=layoutGridHero(width,font,normalParts,measure,cap,viewportWidth<=1024,gap,nextGap);
    const style=layoutAppearanceGridHero(width,font,measure,cap,viewportWidth<=1024,gap,nextGap,styleTier);
    if(normal&&style&&(Math.max(normal.height,style.height)<=available||font===16))return {normal,style,gap,nextGap};
    if(font===16)return null;
  }
}
