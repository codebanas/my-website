import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import fs from "node:fs";
import assert from "node:assert/strict";
import {createPersonalityController} from "../ar-personality-controller.mjs";
import {createDesktopInteractionCamera,positionDesktopInteractionCamera} from "../ar-desktop-preview.mjs";
import {createIdleGestureClips,spreadSeatedArm,IDLE_CHOICES} from "../ar-idle-gestures.mjs";
if(!process.argv[2])throw Error("Pass the decoded project robot GLB");
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
const bytes=fs.readFileSync(process.argv[2]);
async function fixture(){
 const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
 const scene=new T.Scene(),anchor=new T.Group(),heading=new T.Group(),model=g.scene;scene.add(anchor);anchor.add(heading);heading.add(model);
 const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
 model.position.sub(box.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));scene.updateMatrixWorld(true);
 return {scene,model,anchor,heading,clips:g.animations};
}
const f=await fixture(),camera=createDesktopInteractionCamera();
const procedural=createIdleGestureClips(f.model,f.clips.find(c=>c.name==="Idle_Soft"));
assert.equal(procedural.length,5);
const mixer=new T.AnimationMixer(f.model);
const left=f.model.getObjectByName("Hand_L"),right=f.model.getObjectByName("Hand_R");
for(const clip of procedural){
 assert.ok(clip.tracks.every(t=>t.name.endsWith(".quaternion")));
 for(const t of clip.tracks)for(let k=0;k<4;k++)assert.ok(Math.abs(t.values[k]-t.values[t.values.length-4+k])<1e-5,"return to neutral");
 const act=mixer.clipAction(clip);act.reset().setLoop(T.LoopOnce,1).play();mixer.update(1.4);f.scene.updateMatrixWorld(true);
 if(clip.name.includes("Wave")||clip.name.includes("Yoga")){
  const l=left.getWorldPosition(new T.Vector3()),r=right.getWorldPosition(new T.Vector3()),head=f.model.getObjectByName("Head").getWorldPosition(new T.Vector3());
  console.log(clip.name,l.toArray().map(v=>v.toFixed(3)),r.toArray().map(v=>v.toFixed(3)));
  if(clip.name.includes("Left")||clip.name.includes("Both")||clip.name.includes("Yoga"))assert.ok(l.x<-.035&&l.y>head.y-.05);
  if(clip.name.includes("Right")||clip.name.includes("Both")||clip.name.includes("Yoga"))assert.ok(r.x>.035&&r.y>head.y-.05);
 }
 mixer.stopAllAction();
}
// The old local-Z spread narrowed the seated hands. Check the new world-up fan.
const sit=f.clips.find(c=>c.name==="Sit"),sitAction=mixer.clipAction(sit).reset().setLoop(T.LoopOnce,1);sitAction.clampWhenFinished=true;sitAction.play();mixer.update(sit.duration);f.scene.updateMatrixWorld(true);
const before=[left.getWorldPosition(new T.Vector3()),right.getWorldPosition(new T.Vector3())];
spreadSeatedArm(f.model.getObjectByName("UpperArm_L"),f.model,"L",1);spreadSeatedArm(f.model.getObjectByName("UpperArm_R"),f.model,"R",1);f.scene.updateMatrixWorld(true);
const after=[left.getWorldPosition(new T.Vector3()),right.getWorldPosition(new T.Vector3())];
assert.ok(after[1].x-after[0].x>before[1].x-before[0].x+.008);
for(let i=0;i<2;i++){assert.ok(Math.abs(after[i].y-before[i].y)<1e-7);assert.ok(after[i].z<0);}
mixer.stopAllAction();
console.log("PASS original gesture clips, outward wave, seated wider support at same height");
const expected=["Idle_Wave_Left","Idle_Wave_Both","Turn_Left_Step","Turn_Right_Step","Idle_Look_Around","Idle_Yoga","Sit"];
for(let i=0;i<IDLE_CHOICES.length;i++){
 const f=await fixture(),events=[];let time=0,draw=0;
 const ctl=createPersonalityController({...f,idlePersonality:true,idleRandom:()=>draw++===0?(i+.1)/IDLE_CHOICES.length:0,random:()=>.2,onState:e=>events.push({...e,time})});
 ctl.placedAt(camera);
 const step=n=>{for(let k=0;k<n;k++){time+=1/60;ctl.update(1/60,camera);f.scene.updateMatrixWorld(true);}};
 step(899);assert.equal(ctl.state,"idle");step(2);assert.equal(ctl.activeName,expected[i]);const first=events.find(e=>e.animation===expected[i]);assert.ok(first.time>=14.99);
 // Complete routine including both turns and seated hold/stand; next activity
 // is no earlier than five seconds after standing/idle is restored.
 let finish;
 for(let k=0;k<900;k++){step(1);if(ctl.state==="idle"&&(i!==2&&i!==3||Math.abs(f.heading.rotation.y)<.01)){finish=time;break;}}
 assert.ok(finish,IDLE_CHOICES[i]+" did not return to standing idle");
 if(i===6){assert.ok(events.some(e=>e.state==="seated"));assert.ok(events.some(e=>e.animation==="Stand_Up"));}
 step(295);assert.equal(ctl.state,"idle");step(8);assert.notEqual(ctl.state,"idle");
 ctl.noteActivity(); // manual input should reset the initial 15s wait
 if(ctl.state==="idleGesture")throw Error("Gesture did not cancel");
 ctl.dispose();console.log("PASS",IDLE_CHOICES[i],"first at",first.time.toFixed(2),"routine end",finish.toFixed(2));
}
// Ordinary input restarts the initial quiet period, and camera motion counts.
const a=await fixture();const ctl=createPersonalityController({...a,idlePersonality:true,idleRandom:()=>0,random:()=>.2});ctl.placedAt(camera);
const step=n=>{for(let i=0;i<n;i++){ctl.update(1/60,camera);a.scene.updateMatrixWorld(true);}};
step(840);ctl.noteActivity();step(840);assert.equal(ctl.state,"idle");
positionDesktopInteractionCamera(camera,.15);step(1);step(840);assert.equal(ctl.state,"idle");step(61);assert.equal(ctl.state,"idleGesture");ctl.noteActivity();assert.equal(ctl.state,"idle");ctl.dispose();
console.log("PASS 15s first quiet, 5s between complete routines, all seven choices, activity reset and camera motion");
