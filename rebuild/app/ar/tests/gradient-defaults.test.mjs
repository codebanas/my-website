import assert from "node:assert/strict";
import * as THREE from "three";
import {DEFAULT_APPEARANCE,robotAppearanceDefaults,normalizeRobotGradient,randomGradientColors,createGradientColorBlend} from "../ar-appearance.mjs";
const d=robotAppearanceDefaults(true),m=robotAppearanceDefaults(false);
assert.equal(d.quality,"high");assert.equal(m.quality,"balanced");
assert.equal(m.mode,"shaggy");assert.equal(m.length,100);assert.equal(m.density,100);assert.equal(m.motion,true);
assert.equal(m.furShine,0);assert.equal(m.furSway,50);assert.equal(m.furDetail,50);assert.equal(m.furDirection,0);
assert.equal(m.colorMode,"gradient");assert.equal(m.gradientStyle,"linear");assert.equal(m.colorA,"#a84032");assert.equal(m.colorB,"#f3a66c");assert.equal(m.angle,0);assert.equal(m.midpoint,50);
const attempted=normalizeRobotGradient({mode:"rubber",quality:"low",colorMode:"solid",length:0,furSway:0,colorA:"#abc123",colorB:"#fedcba",gradientStyle:"diamond",angle:272,midpoint:65},true);
assert.deepEqual(attempted,{...d,colorA:"#abc123",colorB:"#fedcba",gradientStyle:"diamond",angle:272,midpoint:65});
let seed=1;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<250;i++){const colors=randomGradientColors(rng);assert.match(colors.colorA,/^#[0-9a-f]{6}$/);assert.match(colors.colorB,/^#[0-9a-f]{6}$/);assert.notEqual(colors.colorA,colors.colorB);assert.deepEqual(normalizeRobotGradient({...m,...colors},false),{...m,...colors});}
assert.equal(DEFAULT_APPEARANCE.mode,"shaggy");
console.log("PASS exact defaults, device quality, gradient-only normalization, 250 randomized pairs");


const a=new THREE.Color(),b=new THREE.Color(),blend=createGradientColorBlend(a,b);
blend.set("#000000","#ffffff");
blend.set("#ffffff","#000000",true);
assert.equal(a.getHexString(),"000000");assert.equal(b.getHexString(),"ffffff");
blend.update(.18);assert.ok(Math.abs(a.r-.5)<1e-8&&Math.abs(b.r-.5)<1e-8);
const midA=a.clone(),midB=b.clone();
blend.set("#ff0000","#0000ff",true);assert.ok(a.equals(midA)&&b.equals(midB));
blend.update(.36);assert.equal(a.getHexString(),"ff0000");assert.equal(b.getHexString(),"0000ff");
blend.set("#123456","#fedcba",true);blend.update(.1);blend.set("#112233","#445566");
blend.update(.5);assert.equal(a.getHexString(),"112233");assert.equal(b.getHexString(),"445566");
console.log("PASS 360ms uniform blend, mid-animation retarget, immediate manual preview cancellation");
