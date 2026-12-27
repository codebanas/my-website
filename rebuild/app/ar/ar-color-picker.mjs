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
export function shadeColor(hex,offset=0){
  if(!offset)return hex.toLowerCase();
  const hsl=hexToHsl(hex);
  return hslToHex({...hsl,l:clamp(hsl.l+clamp(offset,-15,15),0,100)});
}
export function shadeTrack(hex){
  return `linear-gradient(to right, ${shadeColor(hex,-15)} 0%, ${hex} 50%, ${shadeColor(hex,15)} 100%)`;
}
export function swapVaynColors(value){return {...value,colorA:value.colorB,colorB:value.colorA};}
export function setVaynColor(value,key,base,offset){return {...value,[key]:shadeColor(base,offset)};}
