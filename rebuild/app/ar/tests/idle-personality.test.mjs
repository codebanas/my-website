import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import fs from "node:fs";
import assert from "node:assert/strict";
import {createPersonalityController} from "../ar-personality-controller.mjs";
import {createDesktopInteractionCamera,positionDesktopInteractionCamera} from "../ar-desktop-preview.mjs";
import {createIdleGestureClips,spreadSeatedArm,IDLE_CHOICES,IDLE_LIMBS} from "../ar-idle-gestures.mjs";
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
assert.equal(procedural.length,3);
assert.deepEqual(IDLE_CHOICES,["waveOne","waveBoth","arm_L","arm_R","leg_L","leg_R","sit"]);
const mixer=new T.AnimationMixer(f.model);
const left=f.model.getObjectByName("Hand_L"),right=f.model.getObjectByName("Hand_R");
for(const clip of procedural){
 assert.ok(clip.tracks.every(t=>t.name.endsWith(".quaternion")));
 for(const t of clip.tracks)for(let k=0;k<4;k++)assert.ok(Math.abs(t.values[k]-t.values[t.values.length-4+k])<1e-5,"return to neutral");
 const act=mixer.clipAction(clip);act.reset().setLoop(T.LoopOnce,1).play();mixer.update(1.4);f.scene.updateMatrixWorld(true);
 if(clip.name.includes("Wave")){
  const l=left.getWorldPosition(new T.Vector3()),r=right.getWorldPosition(new T.Vector3()),head=f.model.getObjectByName("Head").getWorldPosition(new T.Vector3());
  console.log(clip.name,l.toArray().map(v=>v.toFixed(3)),r.toArray().map(v=>v.toFixed(3)));
  if(clip.name.includes("Left")||clip.name.includes("Both"))assert.ok(l.x<-.035&&l.y>head.y-.05);
  if(clip.name.includes("Right")||clip.name.includes("Both"))assert.ok(r.x>.035&&r.y>head.y-.05);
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
const expected=["Idle_Wave_Left","Idle_Wave_Both",null,null,null,null,"Sit"];
for(let i=0;i<IDLE_CHOICES.length;i++){
 const name=IDLE_CHOICES[i],limb=IDLE_LIMBS.includes(name),f=await fixture(),events=[];let time=0,draw=0;
 const ctl=createPersonalityController({...f,idlePersonality:true,idleRandom:()=>draw++===0?(i+.1)/IDLE_CHOICES.length:0,random:()=>.2,onState:e=>events.push({...e,time})});
 ctl.placedAt(camera);
 const step=n=>{for(let k=0;k<n;k++){time+=1/60;ctl.update(1/60,camera);f.scene.updateMatrixWorld(true);}};
 step(899);assert.equal(ctl.state,"idle");assert.equal(ctl.idleAction,null);step(2);assert.equal(ctl.idleAction,name);assert.equal(ctl.activeName,expected[i]);assert.equal(ctl.isPoking,limb);assert.ok(time>=14.99);
 if(limb){
   // The same procedural layer drives actual tap reactions. Compare the exact
   // articulated limb rotations after the short shared transition has finished.
   const manual=await fixture(),m=createPersonalityController({...manual,random:()=>.2});m.placedAt(camera);
   const ms=n=>{for(let k=0;k<n;k++){m.update(1/60,camera);manual.scene.updateMatrixWorld(true);}};
   ms(900);assert.ok(m.requestPoke(name));ms(45);step(44);
   const side=name.slice(-1),bones=name.startsWith("arm")?["UpperArm_","ForeArm_","Hand_"]:["UpperLeg_","LowerLeg_"];
   for(const prefix of bones){const n=prefix+side;assert.ok(f.model.getObjectByName(n).quaternion.angleTo(manual.model.getObjectByName(n).quaternion)<.025,`idle vs tap pose: ${n}`);}
   m.dispose();
 }
 let finish;
 for(let k=0;k<900;k++){step(1);assert.ok(!["falling","lying","recovering","turning"].includes(ctl.state));if(ctl.idleAction===null){finish=time;break;}}
 assert.ok(finish,name+" did not return to standing idle");assert.equal(ctl.state,"idle");assert.equal(ctl.isPoking,false);assert.ok(Math.abs(f.heading.rotation.y)<.01);assert.ok(f.anchor.position.length()<1e-7);
 if(name==="sit"){assert.ok(events.some(e=>e.state==="seated"));assert.ok(events.some(e=>e.animation==="Stand_Up"));}
 step(295);assert.equal(ctl.idleAction,null);step(8);assert.ok(ctl.idleAction);assert.notEqual(ctl.idleAction,name);
 ctl.noteActivity();assert.equal(ctl.idleAction,null);assert.equal(ctl.isPoking,false);
 ctl.dispose();console.log("PASS",name,"complete at",finish.toFixed(2));
}
// Genuine input can interrupt an automatic foot reaction and immediately use a
// real tap or keyboard action instead, without inheriting the idle scheduler.
const i=await fixture();const interrupt=createPersonalityController({...i,idlePersonality:true,idleRandom:()=>.61,random:()=>.2});interrupt.placedAt(camera);
for(let k=0;k<945;k++)interrupt.update(1/60,camera);
assert.equal(interrupt.idleAction,"leg_L");assert.ok(interrupt.isPoking);assert.ok(interrupt.requestPoke("arm_R"));assert.equal(interrupt.idleAction,null);assert.ok(interrupt.isPoking);interrupt.request("Jump_360");assert.equal(interrupt.activeName,"Jump_360");assert.equal(interrupt.isPoking,false);interrupt.dispose();
console.log("PASS automatic limb interruption by manual tap and jump");
// Ordinary input restarts the initial quiet period, and camera motion counts.
const a=await fixture();const ctl=createPersonalityController({...a,idlePersonality:true,idleRandom:()=>0,random:()=>.2});ctl.placedAt(camera);
const step=n=>{for(let i=0;i<n;i++){ctl.update(1/60,camera);a.scene.updateMatrixWorld(true);}};
step(840);ctl.noteActivity();step(840);assert.equal(ctl.state,"idle");
positionDesktopInteractionCamera(camera,.15);step(1);step(840);assert.equal(ctl.state,"idle");step(61);assert.equal(ctl.state,"idleGesture");ctl.noteActivity();assert.equal(ctl.state,"idle");ctl.dispose();
console.log("PASS 15s first quiet, 5s between complete routines, all seven choices, activity reset and camera motion");

// Settings is a reusable, explicit studio mode (not the action-selection HUD).
// Opening it starts the 2-second clock and color editing cannot postpone it.
const edit=await fixture(),editCtl=createPersonalityController({...edit,desktopOrbitRecovery:true,idlePersonality:true,idleRandom:()=>0,random:()=>.2});
editCtl.placedAt(camera);const frames=n=>{for(let i=0;i<n;i++){editCtl.update(1/60,camera);edit.scene.updateMatrixWorld(true);}};
frames(30);editCtl.setSettingsOpen(true);frames(119);assert.equal(editCtl.idleAction,null);editCtl.pointerActivity();frames(1);assert.equal(editCtl.idleAction,'waveOne');assert.equal(editCtl.state,'idleGesture');assert.equal(editCtl.requestScrollStep(1,camera),false);
for(let i=0;i<900&&editCtl.idleAction;i++)frames(1);assert.equal(editCtl.idleAction,null);frames(295);assert.equal(editCtl.idleAction,null);frames(8);assert.ok(editCtl.idleAction,'settings retains 5s gap');
editCtl.setSettingsOpen(false);assert.equal(editCtl.idleAction,null);frames(899);assert.equal(editCtl.idleAction,null);frames(2);assert.ok(editCtl.idleAction,'closing restores 15s ordinary idle');
editCtl.noteActivity();editCtl.request('Dance');frames(60);editCtl.setSettingsOpen(true);frames(119);assert.equal(editCtl.activeName,'Dance');frames(1);assert.equal(editCtl.activeName,null,'dance settles at 2s');frames(30);assert.ok(editCtl.idleAction,'dance exit blends into auto idle');editCtl.setSettingsOpen(false);editCtl.dispose();
console.log('PASS settings idle at 2s, no pointer reset, 5s repeat, 15s on close, smooth dance interruption and step blocking');
