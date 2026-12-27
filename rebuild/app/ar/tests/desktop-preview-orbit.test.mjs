import * as T from "three";
import assert from "node:assert/strict";
import {desktopOrbitAngles,positionDesktopInteractionCamera,createDesktopInteractionCamera,fitDesktopPreviewCamera,DEFAULT_ORBIT_ELEVATION,MAX_ORBIT_ELEVATION,desktopDarkColor,createDesktopEnvironment} from "../ar-desktop-preview.mjs";
const start=DEFAULT_ORBIT_ELEVATION;
const horizontal=desktopOrbitAngles(0,start,300,0);
assert.ok(Math.abs(horizontal.azimuth+Math.PI/2)<1e-12);
assert.equal(horizontal.elevation,start);
const up=desktopOrbitAngles(horizontal.azimuth,start,0,10000);
assert.equal(up.elevation,MAX_ORBIT_ELEVATION);
assert.ok(Math.abs(up.azimuth-horizontal.azimuth)<1e-12);
assert.equal(desktopOrbitAngles(up.azimuth,up.elevation,0,-10000).elevation,start);
assert.ok(desktopOrbitAngles(0,start,0,10).elevation>start);
assert.ok(desktopOrbitAngles(0,up.elevation,0,-10).elevation<up.elevation);
assert.equal(desktopOrbitAngles(0,start,0,-10).elevation,start);
const canvas={};
for(const token of [" #000000 "," #030303 "]) {
  const color=desktopDarkColor(canvas,node=>{assert.equal(node,canvas);return {getPropertyValue:key=>{assert.equal(key,"--dark");return token;}};});
  assert.equal(color,token.trim());
  const scene=new T.Scene(),lighting=new T.Texture();
  scene.environment=lighting;
  const floor=createDesktopEnvironment(scene,color);
  assert.equal(scene.background.getHexString(),token.trim().slice(1));
  assert.equal(floor.material.color.getHexString(),scene.background.getHexString());
  assert.equal(floor.material.isMeshBasicMaterial,true);
  assert.equal(floor.material.toneMapped,false);
  assert.equal(scene.environment,lighting);
  assert.equal(floor.position.y,-.004);
  floor.geometry.dispose();floor.material.dispose();lighting.dispose();
}
assert.equal(desktopDarkColor(canvas,()=>({getPropertyValue:()=>""})),"#000000");
const camera=createDesktopInteractionCamera(),tracking=camera.clone(),floor=new T.Plane(new T.Vector3(0,1,0),.004),ray=new T.Raycaster();
const target=new T.Vector3(0,.125,0);
for (const azimuth of [0,Math.PI/4,Math.PI/2,Math.PI,-Math.PI/2])for (const elevation of [start,.5,1,MAX_ORBIT_ELEVATION]){
 positionDesktopInteractionCamera(tracking,azimuth,elevation);
 assert.ok(Math.abs(tracking.position.distanceTo(target)-Math.hypot(.08,.82))<1e-12);
 for(const [w,h] of [[1920,936],[1024,600],[1024,1600]])for(const zoom of [75,100,120]){
  fitDesktopPreviewCamera(camera,w,h,zoom,azimuth,elevation);
  assert.ok(camera.quaternion.angleTo(tracking.quaternion)<1e-6);
  assert.ok(target.clone().project(camera).lengthSq()-target.clone().project(camera).z**2<1e-12);
  for (const x of [-1,1])for(const y of [-1,1]){
   ray.setFromCamera(new T.Vector2(x,y),camera);
   const hit=ray.ray.intersectPlane(floor,new T.Vector3());
   assert.ok(hit && Math.abs(hit.x)<50 && Math.abs(hit.z)<50 && Math.abs(hit.clone().project(camera).z)<=1);
  }
 }
}
console.log("PASS horizontal, inverted vertical limits, shared dark token, preserved lighting, orbit radius, centered view, floor, zoom and aligned camera ray");
