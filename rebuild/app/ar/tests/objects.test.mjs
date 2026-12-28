import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {createVaynObjects,DEFAULT_OBJECT,normalizeObject,OBJECT_OPTIONS,musicHeadsetVisible} from "../ar-objects.mjs";
import {createRobotHorizontalBounds,stageCorrection} from "../ar-stage-boundary.mjs";
import {createStudioMusicPlayer} from "../ar-music-player.mjs";
import {classifyRobotHit} from "../ar-limb-poke.mjs";

assert.deepEqual(OBJECT_OPTIONS.map(x=>x.id),["off","crown"]);
assert.equal(normalizeObject(null),DEFAULT_OBJECT);
assert.equal(normalizeObject("invalid"),DEFAULT_OBJECT);
assert.equal(normalizeObject("off"),"off");
assert.equal(createVaynObjects(null,null).ready,false);
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
const bytes=fs.readFileSync(process.argv[2]);
const {scene:model,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
const anchor=new T.Group();anchor.add(model);
const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
model.position.sub(box.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));
anchor.updateMatrixWorld(true);
let head,headMesh;model.traverse(o=>{if(o.isBone&&o.name==="Head"&&o.parent.name==="Neck")head=o;if(o.isMesh&&o.name==="Head_1")headMesh=o;});
const material=headMesh.material,pose=head.quaternion.clone(),body=model.getObjectByName("Body_Suit"),bodyMaterial=body.material;
const bounds=new T.Box3().setFromObject(headMesh,true);
const objects=createVaynObjects(head,headMesh);
assert.ok(objects.ready);
const crown=head.getObjectByName("VaynObject_Crown");
assert.ok(crown&&crown.parent===head);
assert.ok(!crown.visible&&crown.children.every(m=>!m.visible));
objects.select("crown",{immediate:true});anchor.updateMatrixWorld(true);
const fit=new T.Box3().setFromObject(crown,true),width=bounds.max.x-bounds.min.x;
assert.ok(fit.max.y>bounds.max.y+.02,"visible above fur");
assert.ok(fit.min.y<bounds.max.y && fit.min.y>bounds.max.y-.008,"base nested into top of head");
assert.ok(fit.max.x-fit.min.x<width*.9 && fit.max.x-fit.min.x>width*.65,"fits head width");
assert.ok(Math.abs(fit.getCenter(new T.Vector3()).x-bounds.getCenter(new T.Vector3()).x)<.002);
assert.equal(headMesh.material,material);assert.equal(body.material,bodyMaterial);
assert.ok(head.quaternion.angleTo(pose)<1e-6);
assert.equal(classifyRobotHit({object:crown.children[0]}),"head");
const stage=createRobotHorizontalBounds(model);
const mixer=new T.AnimationMixer(model),mountPosition=crown.position.clone(),mountQuaternion=crown.quaternion.clone();
for(const clip of animations){
  const action=mixer.clipAction(clip);action.reset().play();
  for(let i=0;i<=20;i++){
    action.time=clip.duration*i/21;mixer.update(0);anchor.updateMatrixWorld(true);
    assert.ok(crown.position.distanceTo(mountPosition)<1e-9,clip.name);
    assert.ok(crown.quaternion.angleTo(mountQuaternion)<1e-6,clip.name);
    const b=new T.Box3().setFromObject(crown,true),s=stage.sample();
    assert.ok(Number.isFinite(b.min.x)&&s.min<=b.min.x&&s.max>=b.max.x,clip.name+" included in responsive rails");
    assert.ok(Number.isFinite(stageCorrection(s,{left:-.2,right:.2})));
  }
  action.stop();
}
objects.select("off");objects.update(1/60);assert.ok(crown.visible&&crown.scale.x<1&&crown.scale.x>0);
const partial=crown.scale.x;objects.select("crown");objects.update(1/60);assert.ok(crown.scale.x>partial&&crown.scale.x<1);
objects.select("off");for(let i=0;i<40;i++)objects.update(1/60);
assert.ok(!crown.visible&&crown.children.every(m=>!m.visible));
assert.equal(classifyRobotHit({object:crown.children[0]}),null);
objects.select("crown");for(let i=0;i<40;i++)objects.update(1/60);
assert.equal(crown.scale.x,1);assert.ok(crown.visible);
// Headset and crown are independent; the headset follows the actual head
// during every pose, with clear room for the crown directly above the band.
const headset=head.getObjectByName("VaynObject_Headset");
assert.equal(headset.parent,head);
assert.equal(headset.children.length,5);
assert.ok(!headset.visible&&headset.children.every(m=>!m.visible));
const crownRest=crown.position.y;
objects.setMusicPlaying(true,{immediate:true});
anchor.updateMatrixWorld(true);
const headsetBox=new T.Box3().setFromObject(headset,true);
const headBox=new T.Box3().setFromObject(headMesh,true);
assert.ok(headsetBox.min.x<headBox.min.x&&headsetBox.max.x>headBox.max.x,"ear cups on outer sides");
assert.ok(headsetBox.max.y>headBox.max.y&&headsetBox.max.y<headBox.max.y+.009,"slim flat band");
assert.ok(headsetBox.max.x-headsetBox.min.x<(headBox.max.x-headBox.min.x)*1.23,"compact headset");
assert.ok(crown.position.y>crownRest,"crown lifts just enough for the band");
assert.ok(classifyRobotHit({object:headset.children[0]})==="head");
const headsetMount=headset.position.clone();
for(const clip of animations){
  const action=mixer.clipAction(clip);action.reset().play();
  for(let i=0;i<=10;i++){
    action.time=clip.duration*i/11;mixer.update(0);anchor.updateMatrixWorld(true);
    assert.ok(headset.position.distanceTo(headsetMount)<1e-9,clip.name);
    const b=new T.Box3().setFromObject(headset,true),s=stage.sample();
    assert.ok(s.min<=b.min.x&&s.max>=b.max.x,clip.name+" headset rails");
  }
  action.stop();
}
objects.select("off",{immediate:true});assert.ok(headset.visible&&!crown.visible);
objects.setMusicPlaying(false,{immediate:true});assert.ok(!headset.visible&&!crown.visible);
assert.equal(crown.position.y,crownRest);
objects.select("crown",{immediate:true});assert.ok(crown.visible&&!headset.visible);
const settle=()=>{for(let i=0;i<40;i++)objects.update(1/60);};
let wear=false,audio,states=[];
class FakeAudio {
  listeners=new Map();plays=[];ended=false;
  addEventListener(n,f){this.listeners.set(n,f);}
  removeEventListener(n){this.listeners.delete(n);}
  play(){this.ended=false;this.error=null;return new Promise((resolve,reject)=>this.plays.push({resolve,reject}));}
  pause(){} load(){} removeAttribute(){}
  end(){this.ended=true;this.listeners.get("ended")?.();}
}
const player=createStudioMusicPlayer({tracks:["a","b"],dances:["x"],createAudio:()=>audio=new FakeAudio(),
  onState:state=>{states.push(state);wear=musicHeadsetVisible(wear,state);objects.setMusicPlaying(wear);}});
player.start();settle();assert.ok(!headset.visible,"initial loading stays off");
audio.plays[0].resolve();await Promise.resolve();settle();assert.ok(headset.visible&&crown.visible);
audio.end();settle();assert.equal(states.at(-1),"loading");assert.ok(headset.visible,"no between-track flicker");
audio.plays[1].resolve();await Promise.resolve();settle();assert.ok(headset.visible);
player.stop();objects.update(1/60);assert.ok(headset.visible&&headset.scale.x<1);
settle();assert.ok(!headset.visible&&crown.visible);assert.equal(crown.position.y,crownRest);
player.start();player.stop();audio.plays[2].resolve();await Promise.resolve();settle();assert.ok(!headset.visible,"late play cannot revive headset");
player.start();audio.plays[3].reject(new Error("blocked"));await Promise.resolve();settle();assert.ok(!headset.visible);
player.dispose();
let headsetDisposed=0;for(const child of headset.children){child.geometry.addEventListener("dispose",()=>headsetDisposed++);child.material.addEventListener("dispose",()=>headsetDisposed++);}
let disposed=0;for(const child of crown.children){child.geometry.addEventListener("dispose",()=>disposed++);child.material.addEventListener("dispose",()=>disposed++);}
objects.dispose();objects.dispose();assert.equal(disposed,4);assert.equal(crown.parent,null);assert.equal(headset.parent,null);assert.equal(headsetDisposed,10);
assert.equal(headMesh.material,material);assert.equal(body.material,bodyMaterial);
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
assert.match(harness,/aria-label="Objects"/);
assert.match(harness,/OBJECT_OPTIONS\.map/);
assert.match(harness,/aria-pressed=\{objectSelection===id\}/);
assert.match(harness,/createArAppearance\(model,[\s\S]*?createVaynObjects\(hBone,hMesh\)/);
assert.ok(harness.indexOf("objectsRef.current?.update(dt)")<harness.indexOf("stageBounds=stageBoundary.sample()"));
assert.match(harness,/musicHeadsetVisible\(musicHeadsetRef.current,state\)/);
assert.match(harness,/setMusicPlaying\(musicHeadsetRef.current,\{immediate:true\}\)/);
console.log("Crown and headset: neutral fit, all actual rig clips, compact stage bounds, toggle reversal, hit routing and disposal passed");
