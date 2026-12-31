import {test} from "node:test";
import assert from "node:assert/strict";
import {createPhotoVisor} from "../ar-photo-visor.mjs";
function setup(personal=""){
  let ready,fail,source;
  const THREE={
    TextureLoader:class{load(url,ok,progress,error){source=url;ready=ok;fail=error;}},
    MeshBasicMaterial:class{constructor(opts){Object.assign(this,opts)}dispose(){}},
    BufferAttribute:class{setXY(i,x,y){this[i]=[x,y]}},
    SRGBColorSpace:"srgb"
  };
  const original={clone(){return {
    computeBoundingBox(){this.boundingBox={min:{x:-.246,y:-.121},max:{x:.246,y:.121}}},
    getAttribute(){return {count:2,getX:i=>i?.246:-.246,getY:i=>i?.121:-.121}},
    setAttribute(k,v){this[k]=v},dispose(){}
  }}};
  const visor={geometry:original,material:{}},eyes=[{visible:true},{visible:true}];
  const texture={image:{width:552,height:228},dispose(){this.disposed=true}};
  const controller=createPhotoVisor(THREE,visor,eyes,personal);
  controller.show(true);
  return {controller,eyes,visor,original,texture,resolve:(map=texture)=>ready(map),source:()=>source,reject:()=>fail()};
}
test("photo covers rounded screen upright, keeps eyes until ready and restores both",()=>{
  const {controller,eyes,visor,original,texture,resolve}=setup();
  assert.ok(eyes.every(e=>e.visible));resolve();
  assert.ok(eyes.every(e=>!e.visible));assert.equal(visor.material.map,texture);
  const uv=visor.geometry.uv;
  assert.ok(Math.abs(uv[0][0]-.08)<.002&&Math.abs(uv[1][0]-.92)<.002);
  assert.equal(uv[0][1],0);assert.equal(uv[1][1],1);
  controller.show(false);assert.equal(visor.geometry,original);assert.ok(eyes.every(e=>e.visible));
  controller.show(true);controller.dispose();assert.ok(texture.disposed);assert.equal(visor.geometry,original);
});
test("late or failed loads cannot cover a different eye style",()=>{
  for(const mode of ["switch","dispose","error"]){
    const s=setup();
    if(mode==="dispose")s.controller.dispose();
    if(mode==="switch")s.controller.show(false);
    if(mode==="error")s.reject();else s.resolve();
    assert.equal(s.visor.geometry,s.original);assert.ok(s.eyes.every(e=>e.visible));
    if(mode==="dispose")assert.ok(s.texture.disposed);
  }
});

test("visible screens cycle all four photos, pausing when hidden and wrapping",()=>{
  const s=setup(),update=s.controller.update;
  const photos=[s.texture];
  assert.equal(s.source(),"/vayn/face.webp");s.resolve();
  for(let n=1;n<4;n++){
    update((n-1)*4000,true);
    assert.equal(s.source(),"/vayn/face-"+(n+1)+".webp");
    photos.push({...s.texture});s.resolve(photos[n]);
    update(n*4000-1,true);assert.equal(s.visor.material.map,photos[n-1]);
    update(n*4000,true);assert.equal(s.visor.material.map,photos[n]);
  }
  update(16000,false);update(25000,true);assert.equal(s.visor.material.map,photos[3]);
  update(29000,true);assert.equal(s.visor.material.map,photos[0]);
  s.controller.dispose();assert.ok(photos.every(p=>p.disposed));
});
test("skip a missing preload without blanking the face",()=>{
  const s=setup();s.resolve();s.controller.update(0,true);s.reject();
  s.controller.update(4000,true);assert.equal(s.source(),"/vayn/face-3.webp");
  assert.equal(s.visor.material.map,s.texture);
  const third={...s.texture};s.resolve(third);s.controller.update(4100,true);
  assert.equal(s.visor.material.map,third);s.controller.dispose();
});

test("a saved face remains fixed until the account changes",()=>{
  const mine="data:image/webp;base64,example";
  const s=setup(mine);s.resolve();
  for(let time=0;time<=30000;time+=1000){
    s.controller.update(time,true);
    assert.equal(s.source(),mine);
    assert.equal(s.visor.material.map,s.texture);
  }
  s.controller.dispose();assert.ok(s.texture.disposed);
  const guest=setup();assert.equal(guest.source(),"/vayn/face.webp");
});
