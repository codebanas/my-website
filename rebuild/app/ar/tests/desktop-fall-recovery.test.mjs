import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import fs from "node:fs";
import assert from "node:assert/strict";
import {createPersonalityController} from "../ar-personality-controller.mjs";
import {createDesktopInteractionCamera,positionDesktopInteractionCamera,MAX_ORBIT_ELEVATION} from "../ar-desktop-preview.mjs";

// Pass a decoded GLB equivalent of the project's robot to run in Node.
if(!process.argv[2])throw Error("Usage: node desktop-fall-recovery.test.mjs <decoded-robot.glb>");
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
const bytes=fs.readFileSync(process.argv[2]);
const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
const scene=new T.Scene(),anchor=new T.Group(),heading=new T.Group(),model=g.scene;
scene.add(anchor);anchor.add(heading);heading.add(model);
const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
model.position.sub(box.getCenter(new T.Vector3()));model.position.y+=size.y/2;
anchor.scale.setScalar(.25/Math.max(...size.toArray()));scene.updateMatrixWorld(true);
const cam=createDesktopInteractionCamera();
let events=[];
function controller(desktopOrbitRecovery){return createPersonalityController({model,heading,anchor,clips:g.animations,random:()=>.2,desktopOrbitRecovery,onState:e=>events.push(e.state)});}
let c=controller(true);
const step=n=>{for(let i=0;i<n;i++){c.update(1/60,cam);scene.updateMatrixWorld(true);}};
const count=s=>events.filter(e=>e===s).length;
const high=(az=0)=>positionDesktopInteractionCamera(cam,az,MAX_ORBIT_ELEVATION);
const low=(az=0)=>positionDesktopInteractionCamera(cam,az);
c.placedAt(cam);step(120);
high();step(45);assert.equal(c.state,"falling");
// Stay overhead: the complete fall, brief lying pause and get-up must play once.
step(600);assert.equal(c.state,"idle");assert.equal(count("falling"),1);assert.equal(count("recovering"),1);
step(600);assert.equal(count("falling"),1);
// Lower anywhere around the robot, then raise again: new fall is allowed.
low(Math.PI/2);step(240);high(Math.PI/2);step(45);assert.equal(c.state,"falling");
// Move to the opposite side and never return to the original position.
low(-Math.PI/2);step(600);for(let i=0;i<240&&c.state==="turning";i++)step(1);assert.equal(c.state,"idle");assert.equal(count("falling"),2);assert.equal(count("recovering"),2);
// Explicit manual head-tap Fall_Back/Get_Up still follows the harness's requests.
high(-Math.PI/2);c.request("Fall_Back");step(180);assert.equal(c.state,"lying");
c.request("Get_Up");step(400);for(let i=0;i<240&&c.state==="turning";i++)step(1);assert.equal(c.state,"idle");
c.dispose();
// Existing physical AR behavior: remain lying overhead, recover at initial camera position.
events=[];low();c=controller(false);c.placedAt(cam);step(120);
high();step(360);assert.equal(c.state,"lying");
low();step(400);assert.equal(c.state,"idle");
assert.equal(count("falling"),1);assert.equal(count("recovering"),1);
c.dispose();
console.log("PASS automatic desktop get-up at overhead and side angles, one fall per orbit, rearm, manual recovery, and unchanged physical AR recovery");
