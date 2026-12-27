import assert from "node:assert/strict";
import {DEFAULT_APPEARANCE,robotAppearanceDefaults,normalizeRobotGradient,randomGradientColors} from "../ar-appearance.mjs";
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
