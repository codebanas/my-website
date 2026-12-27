// Palette from Codebanas Figma change-color, node 6292:117.
export const VAYN_PALETTE=Object.freeze(["#f2f2f2","#e1a66b","#dbe16b","#9ae16b","#6be17c","#6be1bd","#6bc3e1","#6b83e1","#946be1","#d56be1","#e16b6b"]);
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export function hexToHsl(hex){
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
  let h=0,s=0;
  if(d){s=d/(1-Math.abs(2*l-1));h=max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4;h=((h*60)%360+360)%360;}
  return {h,s:s*100,l:l*100};
}
export function hslToHex({h,s,l}){
  const saturation=clamp(s,0,100)/100,light=clamp(l,0,100)/100;
  const a=saturation*Math.min(light,1-light);
  const channel=n=>{const k=(n+h/30)%12;const v=light-a*Math.max(-1,Math.min(k-3,9-k,1));return Math.round(v*255).toString(16).padStart(2,"0");};
  return "#"+channel(0)+channel(8)+channel(4);
}
// The neutral endpoints need a one-sided usable range, not a clipped HSL track.
export function shadeRange(hex){
  switch(hex.toLowerCase()){
    case "#000000": return {min:-30,max:0,thumb:"white"};
    case "#fafafa": case "#ffffff": return {min:0,max:30,thumb:"black"};
    default: return {min:-15,max:15,thumb:"theme"};
  }
}
export function shadeColor(hex,offset=0){
  const {min,max,thumb}=shadeRange(hex);
  const delta=clamp(offset,min,max);
  if(!delta)return hex.toLowerCase();
  const hsl=hexToHsl(hex);
  // Neutral slider positions run from lighter on the left to darker on the right.
  return hslToHex({...hsl,l:clamp(hsl.l+(thumb==="theme"?delta:-delta),0,100)});
}
export function shadeTrack(hex){
  const {min,max}=shadeRange(hex);
  return `linear-gradient(to right, ${shadeColor(hex,min)} 0%, ${shadeColor(hex,(min+max)/2)} 50%, ${shadeColor(hex,max)} 100%)`;
}
export function swapVaynColors(value){return {...value,colorA:value.colorB,colorB:value.colorA};}
export function setVaynColor(value,key,base,offset){return {...value,[key]:shadeColor(base,offset)};}

// The first swatch represents the active neutral token, not a fixed hex.
// Its draft resets to the appropriate endpoint on an appearance change.
export const SYSTEM_NEUTRAL="system-neutral";
export function resolveColorDraft(choice,neutral,adjustment){
  const base=(choice===SYSTEM_NEUTRAL?neutral:choice).toLowerCase();
  return {base,offset:adjustment?.base===base?adjustment.value:0};
}
