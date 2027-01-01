import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Group,Mesh,BoxGeometry,OrthographicCamera,Quaternion,Vector3} from "three";
import {createVaynObjects} from "../ar-objects.mjs";
import {BADGE_SILVER} from "../ar-verified-badge.mjs";

test("Plus replaces only the crown, spins and tilts in place above the center of the head",()=>{
  const head=new Group(),face=new Mesh(new BoxGeometry()),camera=new OrthographicCamera();
  head.add(face);
  const objects=createVaynObjects(head,face);
  objects.select("crown",{immediate:true});
  const plus=head.getObjectByName("VaynPlus"),crown=head.getObjectByName("VaynObject_Crown");
  assert.ok(!plus.visible&&crown.visible);
  objects.setPlus(true);
  assert.ok(plus.visible&&!crown.visible);
  assert.equal(plus.material.color.getHex(),BADGE_SILVER);
  const size=plus.geometry.boundingBox.getSize(new Vector3());
  assert.ok(Math.abs(size.x-size.y)<1e-6&&size.x>.32&&size.x<.36&&size.z>.07);
  const first=new Quaternion(),previous=new Quaternion(),center=new Vector3(0,.82,0);
  for(let i=0;i<=480;i++){
    head.rotation.set(.18*Math.sin(i*.01),i*.01,.16*Math.cos(i*.02));
    objects.update(i?1/60:0,camera);
    assert.ok(plus.getWorldPosition(new Vector3()).distanceTo(center)<1e-6);
    const q=plus.getWorldQuaternion(new Quaternion());
    if(!i)first.copy(q);
    else assert.ok(previous.angleTo(q)>.005&&previous.angleTo(q)<.03);
    if(i===60){
      const normal=new Vector3(0,0,1).applyQuaternion(q);
      const arm=new Vector3(1,0,0).applyQuaternion(q);
      assert.ok(normal.y>.4&&arm.y<-.5);
    }
    previous.copy(q);
  }
  assert.ok(first.angleTo(previous)<1e-6);
  objects.select("off",{immediate:true});
  objects.setPlus(false);
  assert.ok(!plus.visible&&!crown.visible);
  objects.select("crown",{immediate:true});objects.setPlus(true);objects.setPlus(false);
  assert.ok(crown.visible);
  objects.dispose();assert.equal(plus.parent,null);
});

test("Plus status requires an active account plan and ignores late replies after logout",async()=>{
  const src=readFileSync(new URL("../../account-sheet.js",import.meta.url),"utf8");
  const code=src.slice(src.indexOf("export function watchActivePlus"),src.indexOf("const faceEvent=")).replace("export function","function");
  const events=new EventTarget(),tick=()=>new Promise(r=>setImmediate(r));
  let session={},resolve,active;
  const watch=new Function("window","restoreSession","authRequest","faceEvent","sessionKey",code+";return watchActivePlus")(
    events,async()=>session,()=>new Promise(r=>resolve=r),"change","session");
  const stop=watch(v=>active=v);
  await tick();assert.equal(active,false);
  session={access_token:"example"};
  for(const [plan,status,on] of [["pro","active",false],["plus","expired",false],["plus","active",true]]){
    events.dispatchEvent(new Event("change"));await tick();
    resolve({app_metadata:{plan,subscription_status:status}});await tick();assert.equal(active,on);
  }
  events.dispatchEvent(new Event("focus"));await tick();
  session=null;events.dispatchEvent(new Event("change"));await tick();
  resolve({app_metadata:{plan:"plus",subscription_status:"active"}});await tick();
  assert.equal(active,false);stop();
});

test("style previews rise from the head, settle and restore saved accessories",()=>{
  const head=new Group(),face=new Mesh(new BoxGeometry()),camera=new OrthographicCamera();
  head.add(face);
  const objects=createVaynObjects(head,face);
  const plus=head.getObjectByName("VaynPlus"),crown=head.getObjectByName("VaynObject_Crown");
  const step=(frames=1)=>{
    for(let i=0;i<frames;i++){
      objects.update(1/60,camera);
      assert.ok(!(plus.visible&&crown.visible));
    }
  };
  objects.select(["crown","backpack"],{immediate:true});
  objects.setStyleTier("free");
  step(12);assert.ok(!crown.visible&&!plus.visible);
  objects.setStyleTier("plus");step(4);
  assert.ok(plus.visible&&plus.scale.x<1&&plus.position.y<.82);
  const start=plus.scale.x;
  objects.setStyleTier("plus");step();
  assert.ok(plus.scale.x>start);
  step(32);assert.equal(plus.scale.x,1);
  objects.setStyleTier("pro");step(12);
  assert.ok(crown.visible&&crown.scale.x<1);
  step(30);assert.equal(crown.scale.x,1);
  objects.setStyleTier("plus");step(3);objects.setStyleTier("free");step(2);
  objects.setStyleTier("pro");step(40);
  assert.ok(crown.visible&&!plus.visible);
  objects.setPlus(true);assert.ok(!plus.visible);
  objects.setStyleTier(null);step(40);assert.ok(plus.visible&&!crown.visible);
  assert.deepEqual(objects.selected,["crown","backpack"]);
  objects.setPlus(false);assert.ok(crown.visible&&!plus.visible);
  objects.select("off",{immediate:true});
  objects.setStyleTier("pro",true);assert.equal(crown.scale.x,1);
  objects.setStyleTier(null,true);assert.ok(!crown.visible&&!plus.visible);
  objects.dispose();
});

test("styling previews the tier bag and restores manual bag choices on exit",()=>{
  const spine=new Group(),chest=new Group(),head=new Group(),face=new Mesh(new BoxGeometry());
  spine.name="Spine";spine.add(chest);chest.add(head);head.add(face);
  const objects=createVaynObjects(head,face,chest),camera=new OrthographicCamera();
  const waist=spine.getObjectByName("VaynObject_WaistBag"),pack=chest.getObjectByName("VaynObject_Backpack");
  const bags=()=>[waist.visible,pack.visible];
  const settle=()=>{for(let i=0;i<40;i++)objects.update(1/60,camera);};
  objects.select(["backpack"],{immediate:true});
  objects.setStyleTier("free");settle();assert.deepEqual(bags(),[false,false]);
  objects.setStyleTier("plus");objects.update(1/60,camera);
  assert.ok(waist.visible&&waist.scale.x<1);
  settle();assert.deepEqual(bags(),[true,false]);
  objects.setStyleTier("pro");settle();assert.deepEqual(bags(),[false,true]);
  objects.select(["waistbag"],{immediate:true});assert.deepEqual(bags(),[false,true]);
  objects.setStyleTier(null);settle();assert.deepEqual(bags(),[true,false]);
  objects.setStyleTier("pro",true);assert.deepEqual(bags(),[false,true]);
  objects.setStyleTier("free",true);assert.deepEqual(bags(),[false,false]);
  objects.dispose();
});
