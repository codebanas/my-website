import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {createVaynEyes,normalizeEyeStyle,applyEyeBlink,ASTERISK_EYE_SCALE} from "../ar-eyes.mjs";
import {createPersonalityController} from "../ar-personality-controller.mjs";
import {createDesktopInteractionCamera} from "../ar-desktop-preview.mjs";
import {createRobotHorizontalBounds} from "../ar-stage-boundary.mjs";
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
const bytes=fs.readFileSync(process.argv[2]);
const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
const model=g.scene,anchor=new T.Group(),heading=new T.Group();anchor.add(heading);heading.add(model);
const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());model.position.sub(box.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));anchor.updateMatrixWorld(true);
const left=model.getObjectByName("Eye_L"),right=model.getObjectByName("Eye_R"),originals=[left.geometry,right.geometry],materials=[left.material,right.material];
const eye=createVaynEyes(left,right);assert.ok(eye.ready);assert.equal(normalizeEyeStyle("invalid"),"square");
eye.select("asterisk");
const visor=model.getObjectByName("Visor_Frame");visor.geometry.computeBoundingBox();
const visorBox=visor.geometry.boundingBox;
assert.equal(ASTERISK_EYE_SCALE,1.5);
for(const [i,node] of [left,right].entries()){
 assert.notEqual(node.geometry,originals[i]);assert.equal(node.material,materials[i]);
 const b=node.geometry.boundingBox,o=originals[i].boundingBox;
 const intended=Math.min(o.max.x-o.min.x,o.max.y-o.min.y)*ASTERISK_EYE_SCALE;
 assert.ok(Math.abs(b.max.x-b.min.x-intended)<1e-6);
 assert.ok(b.max.y-b.min.y>=intended*.98&&b.max.y-b.min.y<=intended+1e-6);
 assert.ok(Math.abs((b.min.x+b.max.x)-(o.min.x+o.max.x))<1e-6);
 assert.ok(Math.abs((b.min.y+b.max.y)-(o.min.y+o.max.y))<1e-6);
 // Maximum radial extent under dizzy rotation plus maximum gaze travel.
 // Even this conservative envelope stays inside the real visor margins.
 const positions=node.geometry.attributes.position;
 let radius=0;
 for(let j=0;j<positions.count;j++)radius=Math.max(radius,Math.hypot(positions.getX(j),positions.getY(j)));
 assert.ok(Math.abs(node.position.x-visor.position.x)+radius+.034<visorBox.max.x-.008);
 assert.ok(Math.abs(node.position.y-visor.position.y)+radius+.023<visorBox.max.y-.008);
 assert.ok(radius*2<Math.abs(left.position.x-right.position.x));
 assert.ok(b.min.z>=o.min.z-1e-6&&b.max.z<=o.max.z+1e-6);
 applyEyeBlink(node,.11);assert.ok(Math.abs(node.rotation.x-Math.PI/2)<1e-7);assert.equal(node.scale.y,1);
 applyEyeBlink(node,1);assert.equal(node.rotation.x,0);
}
const cam=createDesktopInteractionCamera(),c=createPersonalityController({model,anchor,heading,clips:g.animations,desktopOrbitRecovery:true,random:()=>.2});
c.placedAt(cam);
const bounds=createRobotHorizontalBounds(model);
let maxFlip=0,moved=false;
const origin=left.position.clone();
for(let i=0;i<600;i++){
 if(i===240)c.request("Dance");
 c.update(1/60,cam);
 maxFlip=Math.max(maxFlip,left.rotation.x);
 moved ||= left.position.distanceTo(origin)>1e-4;
 assert.equal(left.material,materials[0]);assert.equal(left.scale.y,1);
 assert.ok(bounds.sample().max-bounds.sample().min<=.31);
}
assert.ok(maxFlip>1.4&&moved,"asterisk blink and gaze must animate");
eye.select("square");
assert.equal(left.geometry,originals[0]);assert.equal(left.rotation.x,0);
applyEyeBlink(left,.11);assert.ok(Math.abs(left.scale.y-.11)<1e-6);
eye.select("asterisk");assert.notEqual(left.geometry,originals[0]);
c.dispose();eye.dispose();assert.equal(left.geometry,originals[0]);assert.equal(left.material,materials[0]);
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
assert.match(harness,/aria-label="Eyes"/);assert.match(harness,/localStorage.setItem\(EYE_STORAGE_KEY,next\)/);
assert.match(harness,/isDancingNow && eyeSelectionRef.current!=="asterisk"/);
assert.match(harness,/stageEyeStyle!==eyeSelectionRef.current/);
console.log("PASS real rig 3D signature eyes, 50% larger face silhouette and visor clearance, shared material, flip blink, gaze, dance, restore and disposal");
