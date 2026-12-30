// Palette from Codebanas Figma change-color, node 6292:117.
export const VAYN_SATURATION=75;
export const VAYN_LIGHTNESS_MIN=20;
export const VAYN_LIGHTNESS_MAX=80;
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
export function lockSaturation(hex,saturation=VAYN_SATURATION){
  const hsl=hexToHsl(hex);
  return hslToHex({h:hsl.h,s:saturation,l:clamp(hsl.l,0,100)});
}
export function hueColor(hue,lightness=50){
  return hslToHex({h:((hue%360)+360)%360,s:VAYN_SATURATION,l:clamp(lightness,0,100)});
}
export function hueTrack(lightness=50){
  const l=clamp(lightness,0,100);
  const stops=[0,60,120,180,240,300,360].map(h=>`${hslToHex({h,s:VAYN_SATURATION,l})} ${Math.round(h/3.6)}%`);
  return `linear-gradient(to right, ${stops.join(", ")})`;
}
export function lightnessTrack(hue,min=VAYN_LIGHTNESS_MIN,max=VAYN_LIGHTNESS_MAX){
  const mid=(min+max)/2;
  return `linear-gradient(to right, ${hueColor(hue,min)} 0%, ${hueColor(hue,mid)} 50%, ${hueColor(hue,max)} 100%)`;
}
// Lock all chromatic picker colors to 75% saturation.
export function shadeColor(hex,offset=0){
  const delta=clamp(offset,-15,15);
  const hsl=hexToHsl(hex);
  return hslToHex({h:hsl.h,s:VAYN_SATURATION,l:clamp(hsl.l+delta,0,100)});
}
export function shadeTrack(hex){
  return `linear-gradient(to right, ${shadeColor(hex,-15)} 0%, ${shadeColor(hex,0)} 50%, ${shadeColor(hex,15)} 100%)`;
}
export function swapVaynColors(value){return {...value,colorA:value.colorB,colorB:value.colorA};}
export function setVaynColor(value,key,base,offset){return {...value,[key]:shadeColor(base,offset)};}

export function isNeutralColor(hex){
  return typeof hex==="string"&&/^#([0-9a-f]{2})\1\1$/i.test(hex);
}
const channel=hex=>parseInt(hex.slice(1,3),16);
// Physical grayscale endpoints, independent of the semantic theme foreground.
// Keep the Figma white-left / black-right orientation in every appearance.
const NEUTRAL_WHITE=250,NEUTRAL_BLACK=0;
const NEUTRAL_MAX=NEUTRAL_WHITE-NEUTRAL_BLACK;
const grayHex=n=>"#"+n.toString(16).padStart(2,"0").repeat(3);
const NEUTRAL_TRACK=`linear-gradient(to right, ${grayHex(NEUTRAL_WHITE)} 12px, ${grayHex(NEUTRAL_BLACK)} calc(100% - 12px))`;
export function neutralSlider(hex){
  const color=clamp(channel(hex),NEUTRAL_BLACK,NEUTRAL_WHITE);
  return {min:0,max:NEUTRAL_MAX,value:NEUTRAL_WHITE-color,track:NEUTRAL_TRACK};
}
export function neutralColorAt(position){
  return grayHex(NEUTRAL_WHITE-Math.round(clamp(position,0,NEUTRAL_MAX)));
}

// Inactivity is measured after the most recent completed interaction. An
// ongoing pointer drag always owns the picker, even across the idle threshold.
export const PICKER_IDLE_MS=5000;
export function createPickerIdleTimer(onIdle,{setTimer=setTimeout,clearTimer=clearTimeout,delay=PICKER_IDLE_MS}={}){
  let timer=null,active=false,held=false;
  function clear(){if(timer!==null){clearTimer(timer);timer=null;}}
  function arm(){
    clear();
    if(!active||held)return;
    timer=setTimer(()=>{timer=null;if(active&&!held){active=false;onIdle();}},delay);
  }
  return {
    open(){active=true;arm();},
    close(){active=false;held=false;clear();},
    activity:arm,
    hold(){held=true;clear();},
    release(){held=false;arm();},
  };
}

// Keep the exact incoming colors (including brand and theme tokens) until
// their own handle is moved. Chromatic edits continue using the 75% wheel.
export function createPickerColorDraft(hex){
  const {h,l}=hexToHsl(hex);
  return {h:Math.round(h),l:Math.round(l),exact:hex,neutral:isNeutralColor(hex)};
}
export function pickerDraftColor(draft){
  return draft.exact??hslToHex({h:draft.h,s:draft.neutral?0:VAYN_SATURATION,l:draft.l});
}
export function editPickerColorDraft(draft,half,n){
  const field=half==="hue"?"h":"l",max=half==="hue"?360:100;
  return {...draft,[field]:clamp(Math.round(n),0,max),exact:null,neutral:half==="light"&&draft.neutral};
}
