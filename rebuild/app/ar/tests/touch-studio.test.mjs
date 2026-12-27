import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {createDesktopKeyboard} from "../ar-desktop-input.mjs";
import {createTouchInput} from "../ar-touch-input.mjs";
import {desktopPreviewFrame,fitDesktopPreviewCamera,createDesktopInteractionCamera} from "../ar-desktop-preview.mjs";
const calls=[];
const ctl={
 noteActivity(){},keyboardMove(dir){calls.push(["walk",dir]);},keyboardSpace(){calls.push(["space"]);},
 keyboardSit(){calls.push(["sit"]);},keyboardFall(held){calls.push(["fall",held]);}
};
const keyboard=createDesktopKeyboard(()=>ctl);
const touch=createTouchInput(keyboard,dir=>{calls.push(["step",dir]);return true;});
for(const dir of ["back","left","front","right"]){touch.down(1,dir);keyboard.update(.05);touch.up(1);assert.deepEqual(calls.splice(0),[["walk",dir],["walk",null]]);}
touch.down(1,"left");touch.down(2,"front");touch.up(2);touch.clear();
assert.deepEqual(calls.splice(0),[["walk","left"],["walk","front"],["walk","left"],["walk",null]]);
touch.down(1,"sit");touch.up(1);touch.down(2,"jump");touch.up(2);assert.deepEqual(calls.splice(0),[["sit"],["space"]]);
touch.down(1,"fall");keyboard.update(.10);assert.deepEqual(calls,[]);keyboard.update(.16);assert.deepEqual(calls,[["fall",true]]);touch.clear();assert.deepEqual(calls.splice(0),[["fall",true],["fall",false]]);
touch.down(1,"stepForward");touch.down(2,"stepBack");assert.deepEqual(calls.splice(0),[["step",1],["step",-1]]);
touch.down(1,"right");touch.clear();touch.up(1);assert.deepEqual(calls.splice(0),[["walk","right"],["walk",null]]);
const floor=new T.Plane(new T.Vector3(0,1,0),.004);
for(const [w,h] of [[320,480],[320,568],[360,640],[390,844],[430,932],[768,1024],[844,390],[1024,768]]){
 for(const zoom of [75,100,120]){
  const cam=createDesktopInteractionCamera();fitDesktopPreviewCamera(cam,w,h,zoom);
  const top=new T.Vector3(0,.25,0).project(cam),bottom=new T.Vector3(0,0,0).project(cam);
  assert.ok(top.y<1&&bottom.y>-1);assert.ok(Math.abs(top.y+bottom.y)<1e-6);
  assert.ok(desktopPreviewFrame(w,h,zoom).targetPixels<h);
  const ray=new T.Raycaster();for(const x of [-1,1])for(const y of [-1,1]){
   ray.setFromCamera(new T.Vector2(x,y),cam);
   const hit=ray.ray.intersectPlane(floor,new T.Vector3());assert.ok(hit&&Math.abs(hit.clone().project(cam).z)<=1);
  }
 }
}
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
const controls=fs.readFileSync(new URL("../ar-touch-controls.jsx",import.meta.url),"utf8");
const css=fs.readFileSync(new URL("../ar.module.css",import.meta.url),"utf8");
assert.match(harness,/const CAMERA_AR_ENABLED = false/);
assert.match(harness,/const desktop = !CAMERA_AR_ENABLED \|\| isDesktopPreviewViewport\(\)/);
assert.match(harness,/if\(desktopSessionRef.current\)return;/);
assert.match(harness,/touchAimRef.current\?\?desktopPointerAimRef.current/);
assert.match(harness,/<ArTouchControls input=/);
assert.match(controls,/onPointerCancel=\{release\} onLostPointerCapture=\{release\}/);
assert.match(css,/max-height: 46dvh; overflow-y: auto/);
console.log("PASS shared touch and keyboard actions, held recovery, multi-direction release, scroll equivalents, portrait/landscape framing, camera-free launch and touch-safe settings");
