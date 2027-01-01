import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Group,Mesh,BoxGeometry,OrthographicCamera,Quaternion,Vector3} from "three";
import {createVaynObjects} from "../ar-objects.mjs";
import {BADGE_SILVER} from "../ar-verified-badge.mjs";

test("Plus replaces only the crown, orbits in depth and stays upright through head turns",()=>{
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
  assert.ok(Math.abs(size.x-size.y)<1e-6&&size.x>.17&&size.x<.24&&size.z>.03);
  const pos=[],rotation=new Quaternion();
  for(let i=0;i<=120;i++){
    head.rotation.y=i*.01;
    objects.update(i?1/20:0,camera);
    const q=plus.getWorldQuaternion(new Quaternion());
    if(!i)rotation.copy(q);
    assert.ok(rotation.angleTo(q)<1e-6);
    pos.push(plus.getWorldPosition(new Vector3()));
  }
  assert.ok(pos[0].distanceTo(pos[120])<1e-5);
  assert.ok(pos[0].x-pos[60].x>.6&&pos[30].z-pos[90].z>.6);
  assert.ok(pos.every(v=>v.y>.73&&v.y<.88));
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
