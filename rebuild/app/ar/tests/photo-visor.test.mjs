import {test} from "node:test";
import assert from "node:assert/strict";
import {createPhotoVisor} from "../ar-photo-visor.mjs";
function setup(){
  let ready,fail;
  const THREE={
    TextureLoader:class{load(url,ok,progress,error){ready=ok;fail=error;}},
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
  const controller=createPhotoVisor(THREE,visor,eyes);
  controller.show(true);
  return {controller,eyes,visor,original,texture,resolve:()=>ready(texture),reject:()=>fail()};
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
