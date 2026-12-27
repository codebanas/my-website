import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {createDanceClips,DANCE_OPTIONS,isDanceClip} from "../ar-dances.mjs";
import {createPersonalityController} from "../ar-personality-controller.mjs";
import {createDesktopInteractionCamera} from "../ar-desktop-preview.mjs";
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
const bytes=fs.readFileSync(process.argv[2]);
const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
const model=g.scene,scene=new T.Scene(),anchor=new T.Group(),heading=new T.Group();scene.add(anchor);anchor.add(heading);heading.add(model);
const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
model.position.sub(box.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));scene.updateMatrixWorld(true);
const bones=[];model.traverse(o=>{if(o.isBone)bones.push(o);});
const snapshots=()=>bones.map(b=>({p:b.position.clone(),q:b.quaternion.clone()}));
const before=snapshots(),source=g.animations.find(c=>c.name==="Dance"),clips=createDanceClips(model,source);
assert.equal(clips.length,5);assert.deepEqual(clips.map(c=>c.name),DANCE_OPTIONS.slice(1).map(d=>d.name));
assert.ok(clips.every(c=>isDanceClip(c.name)&&c.validate()));
for(const [i,b] of bones.entries()){assert.ok(b.position.distanceTo(before[i].p)<1e-8);assert.ok(b.quaternion.angleTo(before[i].q)<.001);}
function sample(clip,t){return clip.tracks.filter(x=>x.name.endsWith(".quaternion")).map(track=>new T.Quaternion().fromArray(track.createInterpolant().evaluate(t)));}
for(const clip of clips){
  for(const track of clip.tracks){const n=track.getValueSize(),v=track.values;assert.ok(Array.from(v).every(Number.isFinite));assert.ok(Array.from(v.slice(0,n)).every((x,i)=>Math.abs(x-v[v.length-n+i])<.0001),clip.name+" loop seam "+track.name);}
  const neutral=sample(clip,0);let motion=0;
  for(let t=0;t<clip.duration;t+=.1)motion=Math.max(motion,...sample(clip,t).map((q,i)=>q.angleTo(neutral[i])));
  assert.ok(motion>.35,clip.name+" has meaningful choreography");
}
for(let a=0;a<clips.length;a++)for(let b=a+1;b<clips.length;b++){
  let max=0;for(let f=0;f<1;f+=.05){const x=sample(clips[a],f*clips[a].duration),y=sample(clips[b],f*clips[b].duration);max=Math.max(max,...x.map((q,i)=>q.angleTo(y[i])));}
  assert.ok(max>.3,"distinct dance pose");
}
const camera=createDesktopInteractionCamera(),ctl=createPersonalityController({model,heading,anchor,clips:g.animations,desktopOrbitRecovery:true,idlePersonality:true,random:()=>.3});
ctl.placedAt(camera);
const update=n=>{for(let i=0;i<n;i++){ctl.update(1/60,camera);scene.updateMatrixWorld(true);}};
update(30);const initialAnchor=anchor.position.clone();
for(const {name} of DANCE_OPTIONS){
  const out=snapshots();assert.ok(ctl.request(name));update(1);assert.equal(ctl.activeName,name);
  for(const [i,b] of bones.entries()){assert.ok(b.position.distanceTo(out[i].p)<.002,name+" position continuity");assert.ok(b.quaternion.angleTo(out[i].q)<.025,name+" rotation continuity");}
  update(380);assert.equal(ctl.activeName,name,"dance loops");assert.equal(ctl.state,"performing");assert.ok(anchor.position.distanceTo(initialAnchor)<1e-7,"dance never moves placement anchor");
}
ctl.request("Dance_Bounce");update(30);assert.equal(ctl.state,"idle","repeat selected dance stops");
ctl.request("Dance_RobotPop");update(30);ctl.keyboardMove("right");update(30);assert.equal(ctl.state,"walking");ctl.keyboardMove(null);update(180);assert.equal(ctl.state,"idle");
ctl.request("Dance_Disco");update(30);ctl.keyboardSit();update(180);assert.equal(ctl.state,"seated");ctl.keyboardSpace();update(180);assert.equal(ctl.state,"idle");ctl.dispose();
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
assert.match(harness,/aria-label="Dances"/);assert.match(harness,/DANCE_OPTIONS.map/);
assert.match(harness,/isDanceClip\(personalityRef.current\?\.activeName\)/);
console.log("PASS five distinct original looping dances, seamless seams and cross-dance entry, stationary anchor, toggle, walk/sit interruption, and shared HUD");
