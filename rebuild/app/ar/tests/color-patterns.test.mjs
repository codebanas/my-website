import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {COLOR_STYLE_IDS,STUDIO_COLOR_STYLES,COLOR_STYLE_OPTIONS,COLOR_PATTERN_GLSL,STRIPE_REPEAT,PLAID_REPEAT,colorPatternPreview} from "../ar-color-patterns.mjs";
import {createArAppearance,robotAppearanceDefaults,normalizeRobotGradient,randomGradientColors} from "../ar-appearance.mjs";
import {setVaynColor,swapVaynColors} from "../ar-color-picker.mjs";

assert.deepEqual(STUDIO_COLOR_STYLES.map(o=>o[0]),["linear","stripes","plaid","animated",...["animated2","animated3","animated4","animated5","animated6","animated7","animated8","polka","cow","camouflage","animated9"]]);
assert.deepEqual(COLOR_STYLE_OPTIONS.map(o=>o[0]),["linear","radial","diamond","stripes","plaid","animated",...["animated2","animated3","animated4","animated5","animated6","animated7","animated8","polka","cow","camouflage","animated9"]]);
assert.deepEqual(COLOR_STYLE_IDS,{linear:0,radial:1,diamond:2,stripes:3,plaid:4,animated:5,...Object.fromEntries(["animated2","animated3","animated4","animated5","animated6","animated7","animated8","polka","cow","camouflage","animated9"].map((id,i)=>[id,i+6]))});
const defaults=robotAppearanceDefaults(true);
for(const style of ["stripes","plaid"]){
  const s=normalizeRobotGradient({...defaults,gradientStyle:style});
  assert.equal(s.gradientStyle,style);
  assert.equal(setVaynColor(s,"colorA","#e1a66b",-10).gradientStyle,style);
  assert.equal(swapVaynColors(s).gradientStyle,style);
  assert.equal(normalizeRobotGradient({...s,...randomGradientColors()}).gradientStyle,style);
  assert.ok(colorPatternPreview(s).includes(s.colorA)&&colorPatternPreview(s).includes(s.colorB));
}
assert.equal(colorPatternPreview(defaults),null);
// Check the exact coordinates the shader uses: stripes descend at 45°
// in physical front-plane units, repeat predictably and never depend on pose.
const band=(phase,balance=.5)=>Number(Math.abs((phase-Math.floor(phase))-.5)<balance*.5);
const stripe=(x,y)=>band((x+y)*STRIPE_REPEAT);
for(let n=-3;n<=3;n++){
  const x=n*.04,y=.05;
  assert.equal(stripe(x,y),stripe(x+.03,y-.03));
  assert.equal(stripe(x,y),stripe(x,y+1/STRIPE_REPEAT));
}
assert.notEqual(stripe(0,0),stripe(0,.5/STRIPE_REPEAT));
const plaid=(x,y)=>.5*(band(x*PLAID_REPEAT)+band(y*PLAID_REPEAT));
assert.equal(plaid(0,0),0);assert.equal(plaid(.5/PLAID_REPEAT,0),.5);
assert.equal(plaid(.5/PLAID_REPEAT,.5/PLAID_REPEAT),1);
assert.match(COLOR_PATTERN_GLSL,/fwidth\(phase\)/);
assert.match(COLOR_PATTERN_GLSL,/vec3\(\(z\+y\)\*0.5,\(x\+z\)\*0.5,\(x\+y\)\*0.5\)/);
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
const bytes=fs.readFileSync(process.argv[2]);
const {scene:model}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
model.updateMatrixWorld(true);
const visor=model.getObjectByName("Visor_Frame"),eye=model.getObjectByName("Eye_L");
const visorMaterial=visor.material,eyeMaterial=eye.material;
const appearance=createArAppearance(model,defaults,{layerLimit:3});assert.ok(appearance.ready);
const shaders=[];
model.traverse(o=>{
  if(o.isMesh&&(o.name==="Body_Suit"||o.name==="Head_1"||o.userData.cgFurShell)&&o.visible){
    const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
    o.material.onBeforeCompile(shader);
    assert.match(shader.fragmentShader,/cgPatternColor\(p,cgRestNormal,cgGradientStyle,cgMidpoint\)/);
    assert.match(shader.fragmentShader,/vec3 p=\(cgRest-vec3\(0.5\)\)\*cgBoundsSize\/max\(cgBoundsSize.y/);
    shaders.push(shader);
  }
});
assert.equal(shaders.length,8);
for(const style of ["stripes","plaid","linear","radial","diamond"]){
  const s=normalizeRobotGradient({...defaults,gradientStyle:style,colorA:"#00ff77",colorB:"#aabbcc"});
  appearance.set(s);assert.equal(appearance.layers,3);
  for(const {uniforms:u} of shaders){
    assert.equal(u.cgGradientStyle.value,COLOR_STYLE_IDS[style]);
    assert.equal(u.cgColorA.value.getHexString(),"00ff77");
    assert.equal(u.cgColorB.value.getHexString(),"aabbcc");
  }
  const pair=randomGradientColors(()=>.32);
  appearance.set({...s,...pair},{transition:true});
  for(let n=0;n<9;n++)appearance.update(.05);
  for(const {uniforms:u} of shaders){
    assert.equal(u.cgGradientStyle.value,COLOR_STYLE_IDS[style]);
    assert.equal(u.cgColorA.value.getHexString(),pair.colorA.slice(1));
    assert.equal(u.cgColorB.value.getHexString(),pair.colorB.slice(1));
  }
}
assert.equal(visor.material,visorMaterial);assert.equal(eye.material,eyeMaterial);
appearance.dispose();
const picker=fs.readFileSync(new URL("../ar-color-picker.jsx",import.meta.url),"utf8");
assert.match(picker,/styleRevision/);
console.log("PASS pattern orientation, repeating plaid tiles, picker, palette and random-color preservation, real rig shader uniforms and unaffected visor/eyes");
