import {createPhotoVisor} from "./ar-photo-visor.mjs";
import * as THREE from "three";
import {ExtrudeGeometry,Shape} from "three";
export const EYE_OPTIONS=[{id:"photo",label:"Photo"},{id:"square",label:"Original"},{id:"asterisk",label:"Asterisk"}];
export const EYE_STORAGE_KEY="vayn-eye-style-with-photo";
export const ASTERISK_EYE_SCALE=1.5;
export const normalizeEyeStyle=value=>value==="photo"?"photo":value==="asterisk"?"asterisk":"square";
// Exact outline from the site's 64x64 signature-asterisk.svg. Use a
// shallow beveled solid rather than a texture; enlarge its face silhouette
// while preserving the original depth, local pivot, material and transforms.
const outline=[[55.7589,8.91803],[64,22.9071],[44.3616,32],[64,40.918],[55.7589,55.082],[38.0493,42.6667],[40.1534,64],[23.8466,64],[25.9507,42.6667],[8.24109,55.082],[0,40.918],[19.6384,32],[0,22.9071],[8.24109,8.91803],[25.9507,21.3333],[23.8466,0],[40.1534,0],[38.0493,21.1585]];
export function createVaynEyes(left,right,visor,personal=""){
  const makePhoto=src=>visor&&left&&right?createPhotoVisor(THREE,visor,[left,right],src):null;
  let photo=makePhoto(personal);
  function setFace(src){
    if(personal===src)return;
    personal=src;
    photo?.dispose();
    photo=makePhoto(src);
    photo?.show(style==="photo");
  }
  const entries=[left,right].filter(Boolean).map(node=>{
    const original=node.geometry;original.computeBoundingBox();
    const box=original.boundingBox, width=box.max.x-box.min.x,height=box.max.y-box.min.y,depth=box.max.z-box.min.z;
    const size=Math.min(width,height)*ASTERISK_EYE_SCALE,shape=new Shape();
    outline.forEach(([x,y],i)=>{const px=(x-32)*size/64,py=(32-y)*size/64;i?shape.lineTo(px,py):shape.moveTo(px,py);});shape.closePath();
    const asterisk=new ExtrudeGeometry(shape,{depth:depth*.7,bevelEnabled:true,bevelSize:size*.018,bevelThickness:depth*.15,bevelSegments:2,steps:1,curveSegments:1});
    asterisk.computeBoundingBox();asterisk.center();asterisk.computeBoundingBox();
    const b=asterisk.boundingBox;const scale=Math.min(size/(b.max.x-b.min.x),size/(b.max.y-b.min.y));
    asterisk.scale(scale,scale,1);
    asterisk.translate((box.min.x+box.max.x)/2,(box.min.y+box.max.y)/2,(box.min.z+box.max.z)/2);
    asterisk.computeBoundingBox();asterisk.computeBoundingSphere();
    return {node,original,asterisk};
  });
  let style="square";
  function select(value){style=normalizeEyeStyle(value);photo?.show(style==="photo");for(const {node,original,asterisk} of entries){node.geometry=style==="asterisk"?asterisk:original;node.userData.vaynEyeStyle=style;node.rotation.x=0;}}
  function dispose(){select("square");photo?.dispose();for(const entry of entries)entry.asterisk.dispose();}
  return {ready:entries.length===2,select,dispose,setFace,update:(now,visible)=>photo?.update(now,visible),get style(){return style;}};
}
// Flip about the horizontal axis on close and reopen. Square eyes retain
// their original scale-based blink. Both still use the same gaze controls.
export function applyEyeBlink(node,blink){
  if(node.userData.vaynEyeStyle==="asterisk"){
    node.rotation.x=Math.PI/2*Math.max(0,Math.min(1,(1-blink)/.89));
  }else{node.rotation.x=0;node.scale.y*=blink;}
}
