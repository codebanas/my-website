import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {createVaynObjects,DEFAULT_OBJECT,normalizeObject,OBJECT_OPTIONS,objectOptionActive,toggleObjectSelection} from "../ar-objects.mjs";
import {createRobotHorizontalBounds,stageCorrection} from "../ar-stage-boundary.mjs";
import {classifyRobotHit} from "../ar-limb-poke.mjs";

assert.deepEqual(OBJECT_OPTIONS.map(x=>x.id),["off","crown","backpack","waistbag"]);
assert.deepEqual(normalizeObject(null),[DEFAULT_OBJECT]);
assert.deepEqual(normalizeObject("invalid"),[DEFAULT_OBJECT]);
assert.deepEqual(normalizeObject("off"),[]);
assert.deepEqual(normalizeObject('["crown","backpack"]'),["crown","backpack"]);
assert.deepEqual(toggleObjectSelection(["crown"],"backpack"),["crown","backpack"]);
assert.deepEqual(toggleObjectSelection(["crown","backpack"],"crown"),["backpack"]);
assert.deepEqual(toggleObjectSelection(["crown","backpack"],"off"),[]);
assert.ok(objectOptionActive([],"off")&&!objectOptionActive(["crown"],"off"));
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
const objects=createVaynObjects(head,headMesh,model.getObjectByName("Chest"));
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
// Music no longer mounts anything on Vayn's head, and his crown has its
// original independent height/selection.
assert.equal(head.getObjectByName("VaynObject_Headset"),undefined);
assert.equal(crown.position.y,mountPosition.y);
const settle=()=>{for(let i=0;i<40;i++)objects.update(1/60);};
// Backpack toggles independently and follows the chest without changing
// the head rig. Both fabric and straps are batched in one tokenized material.
const bag=model.getObjectByName("VaynObject_Backpack"),chest=model.getObjectByName("Chest");
assert.equal(bag.parent,chest);assert.equal(bag.children.length,2);assert.ok(!bag.visible);
const fabric=bag.getObjectByName("Backpack_FabricAndStraps"),hardware=bag.getObjectByName("Backpack_ZippersAndHardware");
objects.setTheme({foreground:"#000000",background:"#FAFAFA"});
assert.equal(fabric.material.color.getHexString(),"000000");assert.equal(hardware.material.color.getHexString(),"fafafa");
objects.select(["crown","backpack"],{immediate:true});assert.ok(bag.visible&&crown.visible);
objects.setTheme({foreground:"#FAFAFA",background:"#000000"});
assert.equal(fabric.material.color.getHexString(),"fafafa");assert.equal(hardware.material.color.getHexString(),"000000");
anchor.updateMatrixWorld(true);
const bagBounds=new T.Box3().setFromObject(bag,true);
assert.ok(bagBounds.min.z<-.03&&bagBounds.max.z>.025,"pack behind body and straps across front");
// The front strap run should follow the actual torso, not float out in
// front of it. Fit against the neutral skinned body at the ribbon center.
const k=-bag.position.z/.25,strapVertices=fabric.geometry.attributes.position;
const ray=new T.Raycaster(),v=new T.Vector3();
let frontMax=-Infinity;
for(let i=0;i<strapVertices.count;i++)frontMax=Math.max(frontMax,strapVertices.getZ(i)/k);
assert.ok(frontMax>.445&&frontMax<.485,"snug front strap envelope");
for(const y of [.035,-.15]){
  let outer=-Infinity,point=null;
  for(let i=0;i<strapVertices.count;i++){
    v.fromBufferAttribute(strapVertices,i).divideScalar(k);
    if(Math.abs(v.y-y)<.022&&Math.abs(v.x-.15)<.035&&v.z>outer){outer=v.z;point=v.clone();}
  }
  assert.ok(point,"front strap exists at both torso heights");
  const origin=bag.localToWorld(new T.Vector3(point.x*k,point.y*k,k));
  const direction=bag.localToWorld(new T.Vector3(point.x*k,point.y*k,0)).sub(origin).normalize();
  ray.set(origin,direction);
  const hit=ray.intersectObject(body,false)[0];
  assert.ok(hit,"strap sits above actual body");
  const bare=bag.worldToLocal(hit.point.clone()).z/k;
  assert.ok(outer-bare>.065&&outer-bare<.15,"small visible clearance over fur");
}
const waist=model.getObjectByName("VaynObject_WaistBag");
assert.equal(waist.parent.name,"Spine");assert.ok(!waist.visible);
const all=toggleObjectSelection(["crown","backpack"],"waistbag");
assert.deepEqual(normalizeObject(JSON.stringify(all)),["crown","backpack","waistbag"]);
objects.select(all,{immediate:true});anchor.updateMatrixWorld(true);
assert.ok(waist.visible&&bag.visible&&crown.visible);
const waistFabric=waist.getObjectByName("WaistBag_FabricAndStraps");
const zip=waist.getObjectByName("WaistBag_ZippersAndHardware");
assert.equal(classifyRobotHit({object:waistFabric}),"body");
assert.equal(waistFabric.material.color.getHexString(),"fafafa");
assert.equal(zip.material.color.getHexString(),"000000");
waistFabric.geometry.computeBoundingBox();
const wb=waistFabric.geometry.boundingBox;
assert.ok(wb.max.z>.32*k&&wb.min.z<-.23*k,"front pocket and full belt");
assert.ok(wb.max.y-wb.min.y<.17*k,"smaller than backpack");
assert.ok(waist.position.y>0&&waist.position.y<chest.position.y);
const bagLocal=bag.position.clone();
for(const clip of animations){
  const action=mixer.clipAction(clip);action.reset().play();
  for(let i=0;i<=8;i++){
    action.time=clip.duration*i/9;mixer.update(0);anchor.updateMatrixWorld(true);
    const waistBox=new T.Box3().setFromObject(waist,true),rails=stage.sample();
    assert.ok(rails.min<=waistBox.min.x&&rails.max>=waistBox.max.x,clip.name+" waist rails");
    assert.ok(bag.position.distanceTo(bagLocal)<1e-9);
    const b=new T.Box3().setFromObject(bag,true),s=stage.sample();
    assert.ok(s.min<=b.min.x&&s.max>=b.max.x,clip.name+" backpack rails");
  }
  action.stop();
}
objects.select(["waistbag"]);settle();assert.ok(waist.visible&&!bag.visible&&!crown.visible);
objects.select(["backpack"]);settle();assert.ok(bag.visible&&!crown.visible&&!waist.visible);
objects.select("off");settle();assert.ok(!bag.visible&&!crown.visible);
objects.select("crown",{immediate:true});
let bagDisposed=0;for(const child of bag.children){child.geometry.addEventListener("dispose",()=>bagDisposed++);child.material.addEventListener("dispose",()=>bagDisposed++);}
let disposed=0;for(const child of crown.children){child.geometry.addEventListener("dispose",()=>disposed++);child.material.addEventListener("dispose",()=>disposed++);}
objects.dispose();objects.dispose();assert.equal(disposed,4);assert.equal(crown.parent,null);assert.equal(bagDisposed,4);assert.equal(bag.parent,null);assert.equal(waist.parent,null);
assert.equal(headMesh.material,material);assert.equal(body.material,bodyMaterial);
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
assert.match(harness,/aria-label="Objects"/);
assert.match(harness,/OBJECT_OPTIONS\.map/);
assert.match(harness,/aria-pressed=\{objectOptionActive\(objectSelection,id\)\}/);
assert.match(harness,/createArAppearance\(model,[\s\S]*?createVaynObjects\(hBone,hMesh,model.getObjectByName\("Chest"\)\)/);
assert.ok(harness.indexOf("objectsRef.current?.update(dt)")<harness.indexOf("stageBounds=stageBoundary.sample()"));
assert.doesNotMatch(harness,/musicHeadset|setMusicPlaying/);
console.log("Crown, backpack and waist bag: neutral fit, all actual rig clips, compact stage bounds, toggle reversal, hit routing and disposal passed");
