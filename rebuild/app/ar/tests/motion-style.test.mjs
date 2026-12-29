import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import * as THREE from "three";
import {COLOR_STYLE_IDS,MOTION_ATLAS_URL,MOTION_LOOP_SECONDS,motionFrameAt} from "../ar-color-patterns.mjs";
import {createArAppearance,normalizeRobotGradient,robotAppearanceDefaults} from "../ar-appearance.mjs";
import {nextStylePattern} from "../ar-studio-hero.mjs";
import {setVaynColor,swapVaynColors} from "../ar-color-picker.mjs";

test("animated atlas has the original 120-frame 3.6s cycle and no tile overlap",()=>{
  const bytes=readFileSync(new URL("../../.."+"/public"+MOTION_ATLAS_URL,import.meta.url));
  assert.equal(bytes.readUInt32BE(16),1536);
  assert.equal(bytes.readUInt32BE(20),1280);
  assert.equal(bytes[24],8);
  assert.equal(bytes[25],0);
  for(let i=0;i<120;i++)assert.equal(motionFrameAt(i*.03+.001),i);
  assert.equal(motionFrameAt(MOTION_LOOP_SECONDS),0);
  assert.equal(motionFrameAt(MOTION_LOOP_SECONDS+.031),1);
});
test("taps can select animation without repeats; color operations preserve animated mode",()=>{
  for(const current of ["linear","stripes","plaid","animated"]){
    const candidates=Array.from({length:3},(_,i)=>nextStylePattern(current,()=> (i+.5)/3));
    assert.equal(new Set(candidates).size,3);assert.ok(!candidates.includes(current));
    if(current!=="animated")assert.ok(candidates.includes("animated"));
  }
  const s=normalizeRobotGradient({...robotAppearanceDefaults(true),gradientStyle:"animated"});
  assert.equal(setVaynColor(s,"colorA","#e1a66b",-10).gradientStyle,"animated");
  assert.equal(swapVaynColors(s).gradientStyle,"animated");
});
test("one lazily loaded atlas is shared by skin and shells and frame advances without color-reset",()=>{
  const model=new THREE.Group();
  const original=new THREE.MeshStandardMaterial({color:"#ff0000"});original.name="Robot_Red";
  const body=new THREE.Mesh(new THREE.BoxGeometry(1,2,1),original);body.name="Body_Suit";model.add(body);
  const eyes=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.1),new THREE.MeshStandardMaterial());eyes.name="Eye_L";model.add(eyes);
  const eyeMaterial=eyes.material;
  const texture=new THREE.Texture();let loads=0,disposed=0;
  texture.addEventListener("dispose",()=>disposed++);
  const initial=robotAppearanceDefaults(true);
  const a=createArAppearance(model,initial,{layerLimit:3,motionLoader:resolve=>{loads++;resolve(texture)}});
  const shaders=[];
  body.traverse(o=>{if(!o.isMesh)return;const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}};o.material.onBeforeCompile(shader);shaders.push(shader);});
  assert.equal(shaders.length,3+1);
  assert.equal(loads,0);
  const style={...initial,gradientStyle:"animated",colorA:"#123456",colorB:"#abcdef"};
  a.set(style);assert.equal(loads,1);
  a.update(.06);
  for(const sh of shaders){
    assert.equal(sh.uniforms.cgMotionAtlas.value,texture);
    assert.equal(sh.uniforms.cgGradientStyle.value,COLOR_STYLE_IDS.animated);
    assert.equal(sh.uniforms.cgMotionFrame.value,2);
    assert.equal(sh.uniforms.cgMotionReady.value,1);
    assert.match(sh.fragmentShader,/cgMotionColor\(cgRest,cgRestNormal\)/);
    assert.equal(sh.uniforms.cgColorA.value.getHexString(),"123456");
  }
  const version=texture.version;
  a.set({...style,colorA:"#abcdef",colorB:"#123456"});
  a.update(.03);
  assert.equal(shaders[0].uniforms.cgMotionFrame.value,3);
  assert.equal(shaders[0].uniforms.cgColorA.value.getHexString(),"abcdef");
  assert.equal(texture.version,version,"no texture upload for subsequent frames or color edits");
  a.set({...style,gradientStyle:"plaid"});a.update(.09);
  a.set(style);assert.equal(loads,1);
  assert.equal(shaders[0].uniforms.cgMotionFrame.value,3,"resume rather than restart");
  assert.equal(a.layers,3);assert.equal(eyes.material,eyeMaterial);
  a.dispose();assert.equal(disposed,1);assert.equal(body.material,original);
});
