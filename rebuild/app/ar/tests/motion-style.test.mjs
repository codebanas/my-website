import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import * as THREE from "three";
import {COLOR_STYLE_IDS,STUDIO_COLOR_STYLES,MOTION_STYLES,MOTION_ATLAS_URL,MOTION_LOOP_SECONDS,motionFrameAt,skinPlanTier} from "../ar-color-patterns.mjs";
import {createArAppearance,normalizeRobotGradient,robotAppearanceDefaults} from "../ar-appearance.mjs";
import {nextStylePattern,STYLE_TIER_CYCLE} from "../ar-studio-hero.mjs";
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
test("taps cycle free -> plus -> pro -> free without immediate repeats; color operations preserve animated mode",()=>{
  const all=STUDIO_COLOR_STYLES.map(([id])=>id);
  const byTier=Object.fromEntries(STYLE_TIER_CYCLE.map(t=>[t,all.filter(id=>skinPlanTier(id)===t)]));
  for(const current of all){
    const currentTier=skinPlanTier(current);
    const nextTier=STYLE_TIER_CYCLE[(STYLE_TIER_CYCLE.indexOf(currentTier)+1)%STYLE_TIER_CYCLE.length];
    const expected=byTier[nextTier].filter(id=>id!==current);
    const n=expected.length;
    const candidates=Array.from({length:n},(_,i)=>nextStylePattern(current,()=> (i+.5)/n));
    assert.deepEqual(new Set(candidates),new Set(expected));
    assert.ok(!candidates.includes(current));
    if(nextTier==="pro")assert.ok(candidates.includes("animated"));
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

test("all nine grayscale atlas variants have correct geometry, timing and preserve colors",()=>{
  assert.equal(STUDIO_COLOR_STYLES.length,12);
  for(const [style,desc] of Object.entries(MOTION_STYLES)){
    const bytes=readFileSync(new URL("../../.."+"/public"+desc.url,import.meta.url));
    assert.equal(bytes.readUInt32BE(16),desc.cols*desc.tile);
    assert.equal(bytes.readUInt32BE(20),desc.rows*desc.tile);
    assert.equal(bytes[24],8);assert.equal(bytes[25],0);
    for(let i=0;i<desc.count;i++)assert.equal(motionFrameAt(i*desc.seconds+.001,style),i);
    assert.equal(motionFrameAt(desc.duration,style),0);
    const s=normalizeRobotGradient({...robotAppearanceDefaults(true),gradientStyle:style});
    assert.equal(setVaynColor(s,"colorA","#e1a66b",-10).gradientStyle,style);
    assert.equal(swapVaynColors(s).gradientStyle,style);
  }
});
test("rapid switches discard stale texture requests and keep only one active texture",()=>{
  const model=new THREE.Group();const mat=new THREE.MeshStandardMaterial();mat.name="Robot_Red";
  const body=new THREE.Mesh(new THREE.BoxGeometry(1,2,1),mat);model.add(body);
  const initial=robotAppearanceDefaults(true),queue=[];
  const a=createArAppearance(model,initial,{layerLimit:3,motionLoader:(resolve,reject,url)=>queue.push({resolve,reject,url})});
  const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}};
  body.material.onBeforeCompile(shader);const u=shader.uniforms;
  a.set({...initial,gradientStyle:"animated2"});
  a.set({...initial,gradientStyle:"polka"});
  assert.equal(queue.length,2);assert.equal(queue[1].url,MOTION_STYLES.polka.url);
  const stale=new THREE.Texture();let staleDisposed=0;stale.addEventListener("dispose",()=>staleDisposed++);
  queue[0].resolve(stale);assert.equal(staleDisposed,1);assert.equal(u.cgMotionReady.value,0);
  const active=new THREE.Texture();let activeDisposed=0;active.addEventListener("dispose",()=>activeDisposed++);
  queue[1].resolve(active);assert.equal(u.cgMotionAtlas.value,active);assert.equal(u.cgMotionPhysical.value,1);
  a.update(.1);assert.equal(u.cgMotionFrame.value,0);
  a.set({...initial,gradientStyle:"animated7"});assert.equal(activeDisposed,1);
  assert.equal(u.cgMotionReady.value,0);assert.equal(u.cgMotionPhysical.value,0);
  assert.deepEqual(u.cgMotionGrid.value.toArray(),[6,5]);
  a.dispose();const late=new THREE.Texture();let lateDisposed=0;late.addEventListener("dispose",()=>lateDisposed++);
  queue[2].resolve(late);assert.equal(lateDisposed,1);
});

test("three remaining replacement GIFs preserve original frame timing",()=>{
  const expected={animated4:[119,.03],animated5:[120,.03],animated6:[91,.03]};
  for(const [style,[count,seconds]] of Object.entries(expected)){
    const desc=MOTION_STYLES[style];
    assert.equal(desc.count,count);assert.equal(desc.seconds,seconds);
    assert.ok(desc.url.endsWith("-v2.png"));
    assert.equal(motionFrameAt(seconds*count,style),0);
    assert.equal(motionFrameAt(seconds*(count-1)+.001,style),count-1);
  }
  assert.equal(Object.values(MOTION_STYLES).filter(d=>d.count>1).length,6);
});

test("retired patterns fall back to the linear gradient without loading an atlas",()=>{
  for(const gradientStyle of ["animated3","animated8","animated9"]){
    assert.equal(MOTION_STYLES[gradientStyle],undefined);
    const value=normalizeRobotGradient({...robotAppearanceDefaults(true),gradientStyle});
    assert.equal(value.gradientStyle,"linear");
  }
});
