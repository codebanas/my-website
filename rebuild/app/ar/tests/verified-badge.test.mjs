import {test} from "node:test";
import assert from "node:assert/strict";
import {PIN,pinOutline,createVerifiedBadge} from "../ar-verified-badge.mjs";
test("pin stays below the screen on the viewer's right",()=>{
  assert.ok(PIN.x-PIN.width/2>0);
  assert.ok(PIN.x+PIN.width/2<.32);
  assert.ok(.11+PIN.y-PIN.width/2>-.32);
  assert.ok(PIN.y+PIN.width/2<-.121);
  assert.ok(.284+PIN.z+PIN.depth>.31);
});
test("badge toggle before loading, after loading and teardown",()=>{
  let ready,mesh,mask,removed=0,freed=0;
  const T={
    TextureLoader:class{load(path,onload){ready=onload}},
    Shape:class{closePath(){}},Vector2:class{},
    ExtrudeGeometry:class{attributes={position:{count:0}};dispose(){freed++}},
    MeshStandardMaterial:class{dispose(){freed++}},
    Mesh:class{constructor(g,m){this.geometry=g;this.material=m;this.position={set(){}}}removeFromParent(){removed++}}
  };
  const pixels=new Uint8Array(256*256*4).fill(255);
  assert.equal(pinOutline(pixels,256).length,128);
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:pixels})})})};
  try{
    const visor={add(o){mesh=o}},appearance={setBadge(on){mask=on}};
    const pin=createVerifiedBadge(T,visor,appearance,true);
    pin.show(false);ready({dispose(){freed++}});
    assert.equal(mesh.visible,false);assert.equal(mask,false);
    pin.show(true);assert.ok(mesh.visible&&mask);
    pin.show(false);assert.ok(!mesh.visible&&!mask);
    pin.dispose();assert.equal(freed,4);assert.equal(removed,1);
    const late=createVerifiedBadge(T,visor,appearance,true);
    late.dispose();ready({dispose(){freed++}});assert.equal(freed,5);
  }finally{delete globalThis.document;}
});
