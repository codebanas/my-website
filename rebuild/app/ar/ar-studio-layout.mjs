// Pixel geometry shared by the picker tracks and the studio layout.
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export const PILL_WIDTH=280,PILL_HEIGHT=96;
export const PILL_TRACK_WIDTH=8,PILL_THUMB_SIZE=20,PILL_THUMB_GAP=8;
const left=12,right=268,cy=48,r=36,x0=left+r,x1=right-r;
const arc=Math.PI*r/2,straight=x1-x0,length=2*arc+straight;
export const PILL_TRACKS={hue:"M12 48 A36 36 0 0 1 48 12 H232 A36 36 0 0 1 268 48",light:"M12 48 A36 36 0 0 0 48 84 H232 A36 36 0 0 0 268 48"};
export function pillPoint(ratio,half="hue"){
  const s=clamp(ratio,0,1)*length,sign=half==="hue"?-1:1;
  if(s===0)return {x:left,y:cy};
  if(s===length)return {x:right,y:cy};
  if(s<arc){const t=s/r;return {x:x0-r*Math.cos(t),y:cy+sign*r*Math.sin(t)};}
  if(s<=arc+straight)return {x:x0+s-arc,y:cy+sign*r};
  const t=(s-arc-straight)/r;return {x:x1+r*Math.sin(t),y:cy+sign*r*Math.cos(t)};
}
// Anchor at the outside edge of the scaled track, then add a fixed CSS-pixel
// offset for the clear gap and thumb radius. The gap is independent of scale.
export function pillThumbAnchor(ratio,half="hue"){
  const p=pillPoint(ratio,half);
  const nx=(p.x-clamp(p.x,x0,x1))/r,ny=(p.y-cy)/r;
  return {x:p.x+nx*PILL_TRACK_WIDTH/2,y:p.y+ny*PILL_TRACK_WIDTH/2,nx,ny};
}
export function pillThumbStyle(ratio,half="hue"){
  const {x,y,nx,ny}=pillThumbAnchor(ratio,half);
  const offset=PILL_THUMB_GAP+PILL_THUMB_SIZE/2;
  const axis=(p,n,size)=>`calc(${p/size*100}% ${n<0?"-":"+"} ${Math.abs(n)*offset}px)`;
  return {left:axis(x,nx,PILL_WIDTH),top:axis(y,ny,PILL_HEIGHT)};
}
// Project a pointer onto the nearest point on the chosen half-capsule.
// The track keeps ownership during a drag even if the pointer crosses center.
export function pillRatio(x,y,half="hue"){
  const sign=half==="hue"?-1:1,py=(y-cy)*sign;
  const choices=[
    r*clamp(Math.atan2(py,x0-x),0,Math.PI/2),
    arc+clamp(x-x0,0,straight),
    arc+straight+r*clamp(Math.atan2(x-x1,py),0,Math.PI/2),
  ].map(s=>{const p=pillPoint(s/length,half);return {ratio:s/length,d:(p.x-x)**2+(p.y-y)**2};});
  return choices.reduce((a,b)=>a.d<=b.d?a:b).ratio;
}
// Reserve real space between terms and the *largest* CTA variant, including
// navigation, while preserving the existing character size when it fits.
export function studioContentFrame(height,top,bottom,requested){
  const h=Math.max(1,height);
  const low=clamp(top,0,h),high=clamp(bottom,0,h);
  const room=Math.max(1,high-low);
  const target=Math.max(1,Math.min(requested,room*.86));
  const desired=Math.min(h/2-Math.min(64,h*.08),(low+high)/2);
  const center=high>low?clamp(desired,low+target/2,high-target/2):h/2;
  return {target,center};
}
