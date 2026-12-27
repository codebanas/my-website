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
// Chromatic swatches keep the original HSL lightness range.
export function shadeColor(hex,offset=0){
  const delta=clamp(offset,-15,15);
  if(!delta)return hex.toLowerCase();
  const hsl=hexToHsl(hex);
  return hslToHex({...hsl,l:clamp(hsl.l+delta,0,100)});
}
export function shadeTrack(hex){
  return `linear-gradient(to right, ${shadeColor(hex,-15)} 0%, ${hex} 50%, ${shadeColor(hex,15)} 100%)`;
}
export function swapVaynColors(value){return {...value,colorA:value.colorB,colorB:value.colorA};}
export function setVaynColor(value,key,base,offset){return {...value,[key]:shadeColor(base,offset)};}

export function isNeutralColor(hex){
  return typeof hex==="string"&&/^#([0-9a-f]{2})\1\1$/i.test(hex);
}
const channel=hex=>parseInt(hex.slice(1,3),16);
function neutralBounds({mode,foreground,background}){
  const light=mode==="light";
  const white=channel(light?background:foreground),black=channel(light?foreground:background);
  return {light,white,black,max:white-black};
}
// The selected grayscale is independent of the UI direction. Light mode
// renders white -> black as in Figma; dark mode renders black -> white.
export function neutralSlider(hex,appearance){
  const {light,white,black,max}=neutralBounds(appearance);
  const color=clamp(channel(hex),black,white);
  // Use resolved physical token values, not theme-relative aliases or
  // inherited custom properties that can be lost in a compositing layer.
  const grayHex=n=>"#"+n.toString(16).padStart(2,"0").repeat(3);
  const start=grayHex(light?white:black),end=grayHex(light?black:white);
  return {min:0,max,value:light?white-color:color-black,
    track:`linear-gradient(to right, ${start} 12px, ${end} calc(100% - 12px))`};
}
export function neutralColorAt(position,appearance){
  const {light,white,black,max}=neutralBounds(appearance);
  const v=Math.round(clamp(position,0,max));
  const hex=(light?white-v:black+v).toString(16).padStart(2,"0");
  return "#"+hex.repeat(3);
}
