import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {createDesktopKeyboard} from "../ar-desktop-input.mjs";
import {createTouchInput,createStudioGestures,createStudioMotion} from "../ar-touch-input.mjs";
import {desktopPreviewFrame,fitDesktopPreviewCamera,createDesktopInteractionCamera,SMALL_SCREEN_SHIFT_PX} from "../ar-desktop-preview.mjs";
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
  const expectedMidNdc=w<=767?(2*SMALL_SCREEN_SHIFT_PX)/h:0;
  assert.ok(top.y<1&&bottom.y>-1);assert.ok(Math.abs((top.y+bottom.y)/2-expectedMidNdc)<1e-6);
  assert.ok(desktopPreviewFrame(w,h,zoom).targetPixels<h);
  const ray=new T.Raycaster();for(const x of [-1,1])for(const y of [-1,1]){
   ray.setFromCamera(new T.Vector2(x,y),cam);
   const hit=ray.ray.intersectPlane(floor,new T.Vector3());assert.ok(hit&&Math.abs(hit.clone().project(cam).z)<=1);
  }
 }
}
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
const css=fs.readFileSync(new URL("../ar.module.css",import.meta.url),"utf8");
assert.match(harness,/const CAMERA_AR_ENABLED = false/);
assert.match(harness,/const desktop = !CAMERA_AR_ENABLED \|\| isDesktopPreviewViewport\(\)/);
assert.match(harness,/if\(desktopSessionRef.current\)return;/);
assert.match(harness,/touchAimRef.current\?\?desktopPointerAimRef.current/);
assert.doesNotMatch(harness,/<ArTouchControls/);
assert.match(harness,/onPointerCancel=\{handleDesktopPointerEnd\}/);
assert.match(css,/data-touch-studio="true"\]\[data-hidden="true"\]/);
assert.match(css,/max-height: 46dvh; overflow-y: auto/);
console.log("PASS shared touch and keyboard actions, held recovery, multi-direction release, scroll equivalents, portrait/landscape framing, camera-free launch and touch-safe settings");

const output=[];
const gest=createStudioGestures({input:touch,tap:(x,y)=>output.push(["tap",x,y]),aim:p=>{if(p)output.push(["aim",p.x,p.y]);},settings:()=>output.push(["settings"])});
for(const [x,y,dir] of [[50,0,"right"],[-50,0,"left"],[0,-50,"back"],[0,50,"front"]]){
 gest.down(1,0,0,null,0);gest.move(1,x,y,55);assert.deepEqual(calls.splice(0),[["walk",dir]]);
 gest.update(500);keyboard.update(.3);assert.deepEqual(calls,[]);gest.up(1,x,y,600);assert.deepEqual(calls.splice(0),[["walk",null]]);
}
gest.down(1,10,10,"arm_L",0);gest.up(1,10,10,50);assert.deepEqual(output.splice(0),[["tap",10,10]]);
gest.down(1,0,0,"head",0);gest.move(1,0,-40,40);gest.up(1,0,-40,80);assert.deepEqual(calls.splice(0),[["space"]]);assert.deepEqual(output,[]);
gest.down(1,0,0,"leg_L",0);gest.move(1,0,40,40);gest.up(1,0,40,80);assert.deepEqual(calls.splice(0),[["sit"]]);
gest.down(1,0,0,"body",0);gest.update(290);keyboard.update(.26);assert.deepEqual(calls.splice(0),[["fall",true]]);gest.up(1,0,0,600);assert.deepEqual(calls.splice(0),[["fall",false]]);
gest.down(1,0,0,null,0);gest.update(290);gest.move(1,50,20,310);gest.up(1,50,20,350);assert.deepEqual(output.splice(0),[["aim",50,20]]);assert.deepEqual(calls,[]);
gest.down(1,0,0,null,0);gest.down(2,100,0,null,20);gest.move(2,65,0,60);gest.up(2,65,0,100);gest.up(1,0,0,110);assert.deepEqual(calls.splice(0),[["step",1]]);assert.deepEqual(output,[]);
gest.down(1,0,0,null,0);gest.down(2,100,0,null,20);gest.move(2,135,0,60);gest.up(1,0,0,100);gest.up(2,135,0,110);assert.deepEqual(calls.splice(0),[["step",-1]]);
gest.down(1,0,0,null,0);gest.down(2,100,0,null,25);gest.up(1,0,0,90);gest.up(2,100,0,110);assert.deepEqual(output.splice(0),[["settings"]]);
gest.down(1,0,0,null,0);gest.move(1,50,0,30);gest.down(2,100,0,null,50);gest.up(2,100,0,100);gest.up(1,50,0,110);assert.deepEqual(calls.splice(0),[["walk","right"],["walk",null]]);assert.deepEqual(output,[]);
gest.down(1,0,0,null,0);gest.move(1,-50,0,50);gest.up(1,-50,0,100,true);assert.deepEqual(calls.splice(0),[["walk","left"],["walk",null]]);assert.equal(gest.active,false);
gest.down(1,0,0,"head",0);gest.update(290);keyboard.update(.26);gest.clear();assert.deepEqual(calls.splice(0),[["fall",true],["fall",false]]);assert.equal(gest.active,false);
const motion=createStudioMotion();
assert.deepEqual(motion.tilt(30,5),{x:0,y:0});assert.ok(motion.tilt(30,25).x>.5);
assert.deepEqual(motion.tilt(30,25,90),{x:0,y:0});
assert.equal(motion.shake({x:0,y:0,z:9},0),false);assert.equal(motion.shake({x:0,y:0,z:-9},130),true);assert.equal(motion.shake({x:0,y:0,z:9},270),false);
assert.equal(motion.shake({x:0,y:0,z:0},1200),false);
assert.equal(motion.shake({x:9,y:0,z:0},1400),false);assert.equal(motion.shake({x:-9,y:0,z:0},1540),true);
console.log("PASS taps, swipes/holds, body jump/sit, held fall, hold-look, pinch steps, two-finger settings, cancellation, calibrated motion and shake debounce");

const onMotion=harness.match(/const onMotion = e => \{([\s\S]*?)\n    \};/)[1];
assert.match(onMotion,/studioMotionReady\(\)&&motionRef.current.shake\(e.acceleration,performance.now\(\)\)\)randomizeColors\(\)/);
assert.doesNotMatch(onMotion,/Dance|request\(/);
assert.doesNotMatch(harness,/autoDancingRef|vertDanceHoldRef/);
assert.match(harness,/changeAppearance\(\{\.\.\.appearanceSettingsRef.current,\.\.\.randomGradientColors\(\)\},\{transition:true\}\)/);
console.log("PASS shake generates appearance colors only; manual dance actions remain available");
