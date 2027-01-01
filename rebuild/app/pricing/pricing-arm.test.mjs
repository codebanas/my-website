import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Vector3 } from "three";
import { chooseSlot, poseArm, armAppearance } from "./pricing-arm.mjs";
import { savePricingStyle, readPricingStyle } from "../ar/pricing-style.mjs";

test("move to the opposite card and stay clear when hovering the middle",()=>{
  assert.equal(chooseSlot(1,0),2);
  assert.equal(chooseSlot(1,1),2);
  assert.equal(chooseSlot(2,2),0);
  assert.equal(chooseSlot(0,0),2);
  assert.equal(chooseSlot(1,2),0);
  for (const active of [0,1,2]) for (const slot of [0,1,2]) {
    assert.notEqual(chooseSlot(slot,active),active);
  }
});

test("style handoff preserves the selected pattern and endpoints even when storage fails",()=>{
  let value;
  const storage={setItem(k,v){value=v},getItem(){return value}};
  const style={colorA:"#123456",colorB:"#abcdef",gradientStyle:"animated2",midpoint:40,angle:12};
  savePricingStyle(style,storage);
  assert.deepEqual(readPricingStyle(storage),style);
  assert.doesNotThrow(()=>savePricingStyle(style,{setItem(){throw Error()}}));
  assert.equal(readPricingStyle({getItem(){return "bad json"}}),null);
});

test("standalone arm bends at the original joints, with studio fur and no torso",async()=>{
  globalThis.self=globalThis;
  globalThis.ProgressEvent??=class {};
  const file=readFileSync(new URL("../../public/banas/pricing-arm.gltf",import.meta.url),"utf8");
  const {scene}=await new GLTFLoader().parseAsync(file,"");
  const mesh=scene.getObjectByName("BanasArm");
  assert.deepEqual(mesh.skeleton.bones.map(b=>b.name),["UpperArm_L","ForeArm_L","Hand_L"]);
  assert.equal(scene.children.length,2);
  const appearance=armAppearance(scene,{gradientStyle:"stripes",colorA:"#123456",colorB:"#abcdef"});
  assert.ok(appearance.ready&&appearance.layers>0);
  const tip=()=>{
    scene.updateMatrixWorld(true);
    const points=Array.from({length:mesh.geometry.attributes.position.count},(_,i)=>mesh.getVertexPosition(i,new Vector3()));
    assert.ok(points.every(p=>Number.isFinite(p.length())));
    return points.reduce((a,b)=>a.x<b.x?a:b);
  };
  const start=tip();
  assert.ok(start.x<-.65);
  poseArm(mesh.skeleton.bones,.8);
  assert.ok(start.distanceTo(tip())>.05);
  appearance.dispose();
});

test("the pricing overlay cannot intercept card input and both entry points carry the draft",()=>{
  const read = path => readFileSync(new URL(path,import.meta.url),"utf8");
  assert.match(read("./pricing.module.css"),/\.pricingArm\s*\{[^}]*pointer-events: none/);
  assert.match(read("./page.js"),/<PricingArm \/>/);
  const picker = read("../ar/ar-color-picker.jsx");
  assert.match(picker,/const style=dirtyRef.current\?[^;]*:value;[\s\S]*savePricingStyle\(style\);\s*router.push\("\/pricing"\)/);
  assert.match(picker,/onPricing=\{getVayn\}/);
});
