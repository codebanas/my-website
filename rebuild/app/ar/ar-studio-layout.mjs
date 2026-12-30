// Pixel geometry shared by the picker tracks and the studio layout.
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export const PILL_WIDTH=224,PILL_HEIGHT=56;
export const PILL_TRACK_WIDTH=8,PILL_THUMB_SIZE=20,PILL_THUMB_GAP=8;
// The track is inset by its half stroke, so the visible wheel is exactly
// the old GET VAYN button's dimensions, including the colored border.
export function createPillGeometry(width=PILL_WIDTH,height=PILL_HEIGHT){
  const inset=PILL_TRACK_WIDTH/2,left=inset,right=width-inset,cy=height/2,r=cy-inset,x0=left+r,x1=right-r;
  const arc=Math.PI*r/2,straight=x1-x0,length=2*arc+straight;
  const tracks={
    hue:`M${left} ${cy} A${r} ${r} 0 0 1 ${x0} ${inset} H${x1} A${r} ${r} 0 0 1 ${right} ${cy}`,
    light:`M${left} ${cy} A${r} ${r} 0 0 0 ${x0} ${height-inset} H${x1} A${r} ${r} 0 0 0 ${right} ${cy}`,
  };
  function point(ratio,half="hue"){
    const s=clamp(ratio,0,1)*length,sign=half==="hue"?-1:1;
    if(s===0)return {x:left,y:cy};
    if(s===length)return {x:right,y:cy};
    if(s<arc){const t=s/r;return {x:x0-r*Math.cos(t),y:cy+sign*r*Math.sin(t)};}
    if(s<=arc+straight)return {x:x0+s-arc,y:cy+sign*r};
    const t=(s-arc-straight)/r;return {x:x1+r*Math.sin(t),y:cy+sign*r*Math.cos(t)};
  }
  function anchor(ratio,half="hue"){
    const p=point(ratio,half),nx=(p.x-clamp(p.x,x0,x1))/r,ny=(p.y-cy)/r;
    return {x:p.x+nx*inset,y:p.y+ny*inset,nx,ny};
  }
  function thumbStyle(ratio,half="hue"){
    const {x,y,nx,ny}=anchor(ratio,half),offset=PILL_THUMB_GAP+PILL_THUMB_SIZE/2;
    return {left:`${x+nx*offset}px`,top:`${y+ny*offset}px`};
  }
  // Project any pointer (including the detached handles) onto its chosen half.
  function ratio(x,y,half="hue"){
    const sign=half==="hue"?-1:1,py=(y-cy)*sign;
    const choices=[
      r*clamp(Math.atan2(py,x0-x),0,Math.PI/2),
      arc+clamp(x-x0,0,straight),
      arc+straight+r*clamp(Math.atan2(x-x1,py),0,Math.PI/2),
    ].map(s=>{const p=point(s/length,half);return {ratio:s/length,d:(p.x-x)**2+(p.y-y)**2};});
    return choices.reduce((a,b)=>a.d<=b.d?a:b).ratio;
  }
  return {width,height,tracks,point,ratio,anchor,thumbStyle};
}
// Reserve real space between terms and the *largest* CTA variant, including
// navigation, while preserving the existing character size when it fits.
export const LARGE_STUDIO_WIDTH=1024,LARGE_STUDIO_MIN_HEIGHT=481;
export const LARGE_STUDIO_CTA_DROP=12,LARGE_STUDIO_VAYN_SCALE=.88;
export const COMPACT_STUDIO_CTA_GAP=80,COMPACT_STUDIO_CTA_DROP=32;
const CTA_NAV_OFFSET=6,CTA_THUMB_CLEARANCE=28,CTA_HERO_CLEARANCE=24;
export function isCompactStudioFrame(width,height){
  return width<LARGE_STUDIO_WIDTH&&height>=LARGE_STUDIO_MIN_HEIGHT;
}
export function isLargeStudioFrame(width,height){
  return width>=LARGE_STUDIO_WIDTH&&height>=LARGE_STUDIO_MIN_HEIGHT;
}
export function studioContentFrame(height,top,bottom,requested,large=false,compactBalance=false){
  const h=Math.max(1,height);
  const low=clamp(top,0,h),high=clamp(bottom,0,h);
  if(large){
    // Keep the 12% reduced fit anchored to the original raised frame.
    // Net wheel drop is now 12px (36px higher than the preceding layout);
    // the contact reference follows without resizing the group.
    const previous=studioContentFrame(h,low,Math.max(low,high-LARGE_STUDIO_CTA_DROP),requested);
    const target=Math.max(1,previous.target*LARGE_STUDIO_VAYN_SCALE);
    const desired=previous.center+LARGE_STUDIO_CTA_DROP+(previous.target-target)/2;
    const center=high>low?clamp(desired,low+target/2,high-target/2):h/2;
    return {target,center};
  }
  if(compactBalance){
    // The button drops by 32px while the standing size is retained from the
    // previous frame. Equalize the two clearances measured at the wheel rim.
    // The lower clamp still protects the 28px handle envelope + 24px buffer.
    const previous=studioContentFrame(h,low,Math.max(low,high-COMPACT_STUDIO_CTA_DROP),requested);
    const target=previous.target;
    const rimGap=COMPACT_STUDIO_CTA_GAP-CTA_NAV_OFFSET;
    const wheelTop=high+CTA_THUMB_CLEARANCE+CTA_HERO_CLEARANCE;
    const desired=wheelTop-rimGap-target/2;
    const center=high>low?clamp(desired,low+target/2,high-target/2):h/2;
    return {target,center};
  }
  const room=Math.max(1,high-low);
  const target=Math.max(1,Math.min(requested,room*.86));
  const desired=Math.min(h/2-Math.min(64,h*.08),(low+high)/2);
  const center=high>low?clamp(desired,low+target/2,high-target/2):h/2;
  return {target,center};
}

// All inputs are client coordinates, including the visual viewport's offset.
// Convert to the fixed canvas's coordinates before changing its projection.
export function studioComposerZone(canvas,viewport,panel,legal){
  const height=Math.max(1,canvas.height);
  const visibleTop=Math.max(canvas.top,viewport.top);
  const visibleBottom=Math.min(canvas.top+height,viewport.top+viewport.height,panel.top);
  const legalBottom=legal&&legal.bottom>visibleTop&&legal.top<visibleBottom
    ?Math.min(legal.bottom,visibleBottom):visibleTop;
  const bottom=clamp(visibleBottom-canvas.top-16,0,height);
  const top=clamp(Math.max(visibleTop,legalBottom)-canvas.top+8,0,bottom);
  return {top,bottom};
}
export function studioComposerFrame(height,top,bottom,requested){
  const h=Math.max(1,height),low=clamp(top,0,h),high=clamp(bottom,low,h);
  return {target:Math.max(1,Math.min(requested,(high-low)*.8)),center:(low+high)/2};
}
