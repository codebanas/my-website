import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {createPersonalityController,jumpWhooshCueTime} from "../ar-personality-controller.mjs";
import {createDesktopInteractionCamera} from "../ar-desktop-preview.mjs";
import {createFootstepPlayer,FURRY_STEP_SOURCES,JUMP_WHOOSH_SOURCE} from "../ar-footsteps.mjs";

const bytes=fs.readFileSync(process.argv[2]);
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
const clip=g.animations.find(c=>c.name==="Jump_360");
const cue=jumpWhooshCueTime(clip);
assert.ok(Math.abs(cue-.95)<.00001,"spin starts at .45 seconds, cue at .95 seconds");
assert.equal(jumpWhooshCueTime(null),null);
const scene=new T.Scene(),anchor=new T.Group(),heading=new T.Group(),model=g.scene;
scene.add(anchor);anchor.add(heading);heading.add(model);
const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3());
model.position.sub(b.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));
scene.updateMatrixWorld(true);
const cam=createDesktopInteractionCamera(),mixer=new T.AnimationMixer(model),events=[];
const c=createPersonalityController({model,heading,anchor,mixer,clips:g.animations,desktopOrbitRecovery:true,random:()=>.3,onJumpWhoosh:()=>events.push(mixer.existingAction(clip).time)});
c.placedAt(cam);
for(const dt of [1/60,1/30,.05]){
  c.request("Jump_360");const before=events.length;
  let t=0;
  while(t+dt<cue-1e-6){c.update(dt,cam);t+=dt;}
  assert.equal(events.length,before,"no sound before cue");
  c.update(dt,cam);
  assert.equal(events.length,before+1);
  assert.ok(events.at(-1)>=cue-1e-7&&events.at(-1)<=cue+dt+1e-7,"cue crosses on next animation frame");
  for(let i=0;i<150;i++)c.update(dt,cam);
  assert.equal(events.length,before+1,"one sound for each jump");
}
c.request("Jump_360");for(let i=0;i<20;i++)c.update(1/60,cam);
const before=events.length;c.request("Fall_Back");for(let i=0;i<180;i++)c.update(1/60,cam);
assert.equal(events.length,before,"interruption cancels pending cue");
c.placedAt(cam);c.request("Jump_360");for(let i=0;i<30;i++)c.update(1/60,cam);c.reset();
for(let i=0;i<100;i++)c.update(1/60,cam);
assert.equal(events.length,before,"reset cancels pending cue");
c.placedAt(cam);c.request("Front_Flip");for(let i=0;i<180;i++)c.update(1/60,cam);
assert.equal(events.length,before,"other flips have no jump whoosh");
c.dispose();

const requests=[],played=[];
const ctx={state:"running",destination:{},async decodeAudioData(bytes){return bytes;},createBufferSource(){return {connect(){},disconnect(){},start(){played.push(this.buffer);},stop(){}};},async close(){}};
const p=createFootstepPlayer({jumpSource:JUMP_WHOOSH_SOURCE,createContext:()=>ctx,fetchSample:async src=>{requests.push(src);return src;}});
assert.equal(p.jump(),false,"never queue before decoding");
await p.ready;assert.deepEqual(requests,[...FURRY_STEP_SOURCES,JUMP_WHOOSH_SOURCE]);
assert.equal(p.step({number:1}),true);assert.equal(p.jump(),true);assert.equal(p.step({number:2}),true);
assert.deepEqual(played,[FURRY_STEP_SOURCES[0],JUMP_WHOOSH_SOURCE,FURRY_STEP_SOURCES[1]]);
p.dispose();assert.equal(p.jump(),false);
const wav=fs.readFileSync(new URL("../../.."+"/public"+JUMP_WHOOSH_SOURCE,import.meta.url));
assert.equal(wav.toString("ascii",0,4),"RIFF");
assert.equal(wav.readUInt32LE(40)/wav.readUInt32LE(28),1.5);
console.log("PASS 500ms spin-relative cue, 60/30/20fps, one-shot/interrupt/reset, other actions silent, shared decoded audio and original sample");
