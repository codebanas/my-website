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
assert.equal(clips.length,11);
assert.deepEqual(DANCE_OPTIONS.slice(0,3).map(d=>d.name),["Dance","Dance_Shuffle","Dance_Bounce"]);
for(const removed of ["Dance_Groove","Dance_Disco","Dance_RobotPop","Dance_KickStep","Dance_Diagonal"])assert.ok(!isDanceClip(removed));assert.deepEqual(clips.map(c=>c.name),DANCE_OPTIONS.slice(1).map(d=>d.name));
assert.ok(clips.every(c=>isDanceClip(c.name)&&c.validate()));
for(const [i,b] of bones.entries()){assert.ok(b.position.distanceTo(before[i].p)<1e-8);assert.ok(b.quaternion.angleTo(before[i].q)<.001);}
function sample(clip,t){return clip.tracks.filter(x=>x.name.endsWith(".quaternion")).map(track=>new T.Quaternion().fromArray(track.createInterpolant().evaluate(t)));}
for(const clip of clips){
  for(const track of clip.tracks){const n=track.getValueSize(),v=track.values;assert.ok(Array.from(v).every(Number.isFinite));assert.ok(Array.from(v.slice(0,n)).every((x,i)=>Math.abs(x-v[v.length-n+i])<.0001),clip.name+" loop seam "+track.name);}
  for(const track of clip.tracks.filter(t=>/Leg_.*quaternion/.test(t.name))){
    const ip=track.createInterpolant(),prior=new T.Quaternion().fromArray(ip.evaluate(0)),now=new T.Quaternion();
    for(let f=1;f<=Math.ceil(clip.duration*60);f++){
      now.fromArray(ip.evaluate(Math.min(f/60,clip.duration)));
      assert.ok(now.angleTo(prior)<11*Math.PI/180,clip.name+" no single-frame knee snap: "+track.name);prior.copy(now);
    }
  }
  const neutral=sample(clip,0);let motion=0;
  for(let t=0;t<clip.duration;t+=.1)motion=Math.max(motion,...sample(clip,t).map((q,i)=>q.angleTo(neutral[i])));
  const root=clip.tracks.find(t=>t.name==="Root.position"),ip=root.createInterpolant();
  const origin=new T.Vector3().fromArray(ip.evaluate(0));let travel=0;
  for(let t=0;t<clip.duration;t+=.05)travel=Math.max(travel,origin.distanceTo(new T.Vector3().fromArray(ip.evaluate(t))));
  // Unlike a pose-only seam check, test the actual motion through it.
  const tracks=clip.tracks.filter(t=>t.name.endsWith(".quaternion")).map(t=>t.createInterpolant());
  const speed=(t,dt)=>{let sum=0;for(const x of tracks){const a=new T.Quaternion().fromArray(x.evaluate((t+clip.duration)%clip.duration));const b=new T.Quaternion().fromArray(x.evaluate((t+dt+clip.duration)%clip.duration));sum+=a.angleTo(b)**2;}return Math.sqrt(sum);};
  const dt=1/60,window=.18,energy=(t)=>{let e=0;for(let i=0;i<Math.ceil(window/dt);i++)e+=speed(t+i*dt,dt);return e;};
  const seam=energy(-window/2),mean=Array.from({length:30},(_,i)=>energy(i*clip.duration/30)).reduce((a,b)=>a+b,0)/30;
  assert.ok(seam>mean*.35,clip.name+" continuous motion near repeat boundary");
  // The seam must stay in a dance pose, not fade to the baked neutral
  // stance. Match joints by track name rather than track ordering.
  const restTracks=new Map(source.tracks.map(t=>[t.name,t]));
  const seamPose=Math.max(...clip.tracks.filter(t=>t.name.endsWith(".quaternion")).map(track=>{
    const original=restTracks.get(track.name);
    if(!original)return 0;
    return new T.Quaternion().fromArray(track.values).angleTo(new T.Quaternion().fromArray(original.values));
  }));
  assert.ok(seamPose>.18,clip.name+" keeps choreography active at repeat boundary");
  assert.ok(motion>.15||travel>.035,clip.name+" has meaningful choreography");
}
for(let a=0;a<clips.length;a++)for(let b=a+1;b<clips.length;b++){
  let max=0;for(let f=0;f<1;f+=.05){const x=sample(clips[a],f*clips[a].duration),y=sample(clips[b],f*clips[b].duration);max=Math.max(max,...x.map((q,i)=>q.angleTo(y[i])));}
  assert.ok(max>.3,"distinct dance pose");
}
// Check the actual skinned foot vertices against the decoded rig's neutral floor.
const skin=model.getObjectByName("Body_Suit"),attrs=skin.geometry.attributes,mix=new T.AnimationMixer(model),v=new T.Vector3();
mix.clipAction(source).play();mix.setTime(0);model.updateWorldMatrix(true,true);
const feet={};
for(const side of ["L","R"]){
  const lower=skin.skeleton.bones.find(b=>b.name==="LowerLeg_"+side),idx=skin.skeleton.bones.indexOf(lower),rows=[];
  for(let i=0;i<attrs.position.count;i++){
    let w=0;for(let j=0;j<4;j++)if(attrs.skinIndex.getComponent(i,j)===idx)w+=attrs.skinWeight.getComponent(i,j);
    if(w<.98)continue;
    skin.getVertexPosition(i,v).applyMatrix4(skin.matrixWorld);rows.push([i,v.y]);
  }
  rows.sort((a,b)=>a[1]-b[1]);feet[side]={floor:rows[0][1],ids:rows.filter(x=>x[1]<rows[0][1]+.105*anchor.scale.x).map(x=>x[0])};
}
for(const clip of clips.slice(2)){
  mix.stopAllAction();mix.clipAction(clip).reset().play();let worst=0,air=0,lift=0;
  for(let t=0;t<clip.duration;t+=.065){
    mix.setTime(t);model.updateWorldMatrix(true,true);
    const heights=Object.values(feet).map(f=>{
      let low=Infinity;for(const idx of f.ids){skin.getVertexPosition(idx,v).applyMatrix4(skin.matrixWorld);low=Math.min(low,v.y);}
      return (low-f.floor)/anchor.scale.x;
    });
    worst=Math.min(worst,...heights);air=Math.max(air,Math.min(...heights));lift=Math.max(lift,...heights);
  }
  assert.ok(worst>-.035,clip.name+" bounded sole penetration");
  if(clips.indexOf(clip)<5)assert.ok(lift>.025,clip.name+" visible foot lift");
  else assert.ok(lift<.045,clip.name+" planted feet");
  assert.ok(clip.name==="Dance_DoubleHop"?air>.05:air<.025,clip.name+" intended ground contact");
}
// Check actual dominant-weight plush surface vertices, not the distance
// between hand and knee bone pivots. In each horizontal slice the forearm
// and mitt must clear the leg envelope either outward or forward.
const booty=clips.find(c=>c.name==="Dance_BootyShake"),groups={};
for(let i=0;i<attrs.position.count;i++){
  let name="",weight=0;
  for(let j=0;j<4;j++){const w=attrs.skinWeight.getComponent(i,j);if(w>weight){weight=w;name=skin.skeleton.bones[attrs.skinIndex.getComponent(i,j)].name;}}
  if(weight>.5)(groups[name]??=[]).push(i);
}
mix.stopAllAction();mix.clipAction(booty).reset().play();
let clearance=Infinity;
const inv=new T.Matrix4(),p=new T.Vector3();
for(let t=0;t<booty.duration;t+=.04){
  mix.setTime(t);model.updateWorldMatrix(true,true);inv.copy(model.matrixWorld).invert();
  for(const side of ["L","R"]){
    const sign=side==="L"?-1:1,bands=new Map();
    const legIds=[...groups["UpperLeg_"+side],...groups["LowerLeg_"+side]];
    const armIds=[...groups["ForeArm_"+side],...groups["Hand_"+side]];
    for(const i of legIds){
      skin.getVertexPosition(i,p).applyMatrix4(skin.matrixWorld).applyMatrix4(inv);
      const k=Math.floor(p.y/.02),r=bands.get(k)??[-Infinity,-Infinity];
      r[0]=Math.max(r[0],sign*p.x);r[1]=Math.max(r[1],p.z);bands.set(k,r);
    }
    for(const i of armIds){
      skin.getVertexPosition(i,p).applyMatrix4(skin.matrixWorld).applyMatrix4(inv);
      const r=bands.get(Math.floor(p.y/.02));if(!r)continue;
      clearance=Math.min(clearance,Math.max(sign*p.x-r[0],p.z-r[1]));
    }
  }
}
assert.ok(clearance>.02,"booty shake actual arm/leg surface clearance "+clearance);
// The two remaining step styles have visibly different lower-body
// trajectories, not just different arm poses.
const sideStep=clips.find(c=>c.name==="Dance_SideStep"),heelTap=clips.find(c=>c.name==="Dance_HeelTap");
const span=(clip,axis)=>{const v=clip.tracks.find(t=>t.name==="Root.position").values;const a=Array.from(v).filter((_,i)=>i%3===axis);return Math.max(...a)-Math.min(...a);};
assert.ok(span(sideStep,0)>.20&&span(heelTap,0)<.05,"side step travels laterally, heel tap stays centered");
assert.equal(clips.find(c=>c.name==="Dance_BodyRoll").duration,3.6,"faster body roll");
mix.stopAllAction();mix.uncacheRoot(model);model.updateWorldMatrix(true,true);
let nextSide=0;
const camera=createDesktopInteractionCamera(),ctl=createPersonalityController({model,heading,anchor,clips:g.animations,desktopOrbitRecovery:true,idlePersonality:true,random:()=>.3,danceRandom:()=>nextSide++%2===0?.1:.9});
ctl.placedAt(camera);
const update=n=>{for(let i=0;i<n;i++){ctl.update(1/60,camera);scene.updateMatrixWorld(true);}};
update(30);const initialAnchor=anchor.position.clone();
for(const [i,{name}] of DANCE_OPTIONS.entries()){
  const out=snapshots();assert.ok(ctl.request(name));update(1);assert.equal(ctl.activeName,name);
  for(const [i,b] of bones.entries()){assert.ok(b.position.distanceTo(out[i].p)<.002,name+" position continuity");assert.ok(b.quaternion.angleTo(out[i].q)<.025,name+" rotation continuity");}
  update(45);
  const yaw=new T.Euler().setFromQuaternion(model.getObjectByName("Root").quaternion,"YXZ").y;
  assert.ok(Math.abs(yaw-(i%2===0?-1:1)*35*Math.PI/180)<.01,name+" random 35-degree side");
  update(380);assert.equal(ctl.activeName,name,"dance loops");assert.equal(ctl.state,"performing");assert.ok(anchor.position.distanceTo(initialAnchor)<1e-7,"dance never moves placement anchor");
}
ctl.request(DANCE_OPTIONS.at(-1).name);update(35);assert.equal(ctl.state,"idle","repeat selected dance stops");
assert.ok(Math.abs(new T.Euler().setFromQuaternion(model.getObjectByName("Root").quaternion,"YXZ").y)<.01,"dance exit restores original facing");
ctl.request("Dance_SideStep");update(30);ctl.keyboardMove("right");update(30);assert.equal(ctl.state,"walking");ctl.keyboardMove(null);update(180);assert.equal(ctl.state,"idle");
ctl.request("Dance_HeelTap");update(30);ctl.keyboardSit();update(180);assert.equal(ctl.state,"seated");ctl.keyboardSpace();update(180);assert.equal(ctl.state,"idle");
// Music start, switch, and stop all travel through the same outgoing-pose blend.
const assertMusicBlend=previous=>{update(1);for(const [i,b] of bones.entries()){
  assert.ok(b.position.distanceTo(previous[i].p)<.002,"music position continuity");
  assert.ok(b.quaternion.angleTo(previous[i].q)<.025,"music rotation continuity");
}};
let previous=snapshots();assert.ok(ctl.requestMusicDance("Dance_HeadBounce"));assertMusicBlend(previous);update(35);
assert.equal(ctl.activeName,"Dance_HeadBounce");
previous=snapshots();assert.ok(ctl.requestMusicDance("Dance_Shuffle"));assertMusicBlend(previous);update(35);
assert.equal(ctl.activeName,"Dance_Shuffle");
previous=snapshots();assert.ok(ctl.stopMusicDance());assertMusicBlend(previous);update(35);assert.equal(ctl.state,"idle");
// Stopping a pending music dance must not revive it after standing up.
ctl.keyboardSit();update(180);assert.equal(ctl.state,"seated");
assert.ok(ctl.requestMusicDance("Dance_Bounce"));assert.equal(ctl.state,"standingUp");
ctl.stopMusicDance();update(180);assert.equal(ctl.state,"idle");
assert.ok(ctl.requestMusicDance("Dance_BodyRoll"));update(30);ctl.keyboardSit();
ctl.stopMusicDance();update(180);assert.equal(ctl.state,"seated","music stop preserves another manual action");
ctl.keyboardSpace();update(180);assert.equal(ctl.state,"idle");ctl.dispose();
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
assert.match(harness,/aria-label="Dances"/);assert.match(harness,/DANCE_OPTIONS.map/);
assert.match(harness,/isDanceClip\(personalityRef.current\?\.activeName\)/);
console.log("PASS 12 dances, bounded knee rotation and floor contact, plush arm/leg clearance, distinct side/heel footwork, faster body roll, random 35-degree side, continuous full-strength loop seams and cross-dance entry, stationary anchor, toggle, walk/sit interruption, and shared HUD");
