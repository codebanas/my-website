import assert from "node:assert/strict";
import fs from "node:fs";
import { VAYN_LIGHTNESS_MAX, VAYN_LIGHTNESS_MIN, VAYN_PALETTE, VAYN_SATURATION, hexToHsl, lockSaturation, hueColor, hueTrack, lightnessTrack, shadeColor, shadeTrack, swapVaynColors, setVaynColor, isNeutralColor, neutralSlider, neutralColorAt, createPickerIdleTimer, PICKER_IDLE_MS } from "../ar-color-picker.mjs";

assert.equal(VAYN_SATURATION, 75);
assert.equal(VAYN_LIGHTNESS_MIN, 20);
assert.equal(VAYN_LIGHTNESS_MAX, 80);
assert.equal(VAYN_PALETTE.length, 11);

for (const h of [0, 45, 90, 120, 180, 210, 270, 315, 359]) {
  const hex = hueColor(h, 50);
  const hsl = hexToHsl(hex);
  assert.ok(Math.abs(hsl.s - 75) < 1.2, `hue ${h} should stay at 75% saturation, got ${hsl.s}`);
  assert.ok(Math.abs(hsl.l - 50) < 1.2, `hue ${h} lightness should stay ~50%, got ${hsl.l}`);
}
assert.match(hueTrack(50), /^linear-gradient\(to right, /);
assert.match(lightnessTrack(120), /^linear-gradient\(to right, /);

for (const base of [...VAYN_PALETTE.slice(1), "#a84032", "#f3a66c"]) {
  const locked = lockSaturation(base);
  const lockedHsl = hexToHsl(locked);
  assert.ok(Math.abs(lockedHsl.s - 75) < 1.2, `locked ${base} -> ${locked} sat=${lockedHsl.s}`);
  for (const offset of [-15, -5, 0, 5, 15]) {
    const shade = hexToHsl(shadeColor(base, offset));
    assert.ok(Math.abs(shade.s - 75) < 1.5, `shade saturation should be locked at 75%, got ${shade.s}`);
  }
  assert.equal(shadeTrack(base), `linear-gradient(to right, ${shadeColor(base, -15)} 0%, ${shadeColor(base, 0)} 50%, ${shadeColor(base, 15)} 100%)`);
}

assert.equal(neutralSlider("#fafafa").value, 0);
assert.equal(neutralSlider("#000000").value, 250);
assert.equal(neutralColorAt(0), "#fafafa");
assert.equal(neutralColorAt(250), "#000000");
assert.ok(!isNeutralColor("#e1a66b"));
assert.ok(isNeutralColor("#FFFFFF"));

const previous = { colorA: "#a84032", colorB: "#f3a66c", angle: 90, midpoint: 40, gradientStyle: "radial", quality: "high" };
const preview = setVaynColor(previous, "colorA", VAYN_PALETTE[7], -15);
assert.equal(previous.colorA, "#a84032");
assert.equal(preview.colorB, previous.colorB);
assert.ok(Math.abs(hexToHsl(preview.colorA).s - 75) < 1.5);
const swapped = swapVaynColors(previous);
assert.deepEqual(swapVaynColors(swapped), previous);

const src = fs.readFileSync(new URL("../ar-color-picker.jsx", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../ar-color-picker.module.css", import.meta.url), "utf8");
const harness = fs.readFileSync(new URL("../ar-harness.js", import.meta.url), "utf8");

// The wheel and all three handles persist; the nav group alone switches.
assert.doesNotMatch(src, /activeColors|styles\.palette|styles\.swatch|styleRow/);
assert.match(css, /height:\s*56px/);
assert.match(css, /--studio-cta-gap, 80px/);
assert.match(css, /\.iconButton\s*\{[\s\S]*width:\s*36px;[\s\S]*height:\s*36px;/);
assert.match(css, /\.iconButton svg\s*\{[^}]*width:\s*24px;[^}]*height:\s*24px;/);
assert.match(src,/strokeWidth="2"/);
assert.match(src,/vectorEffect="non-scaling-stroke"/);
assert.match(harness, /data-studio-legal=""/);
assert.doesNotMatch(harness, /data-editing=\{appearanceOpen\}/);
assert.match(src, /role="slider"/);
assert.match(src, /\{\["colorA","colorB"\]\.map/);
assert.match(src,/<Thumb enabled=\{enabled\} geometry=\{geometry\} half="light"/);
assert.doesNotMatch(src,/open&&(?:\["colorA","colorB"\]|<Thumb)/);
assert.match(src, /<Track geometry=\{geometry\} half="light" hue=\{activeDraft.h\}/);
assert.ok(src.includes("<VaynTitle open={open} enabled={enabled} onOpen={onOpen}/>"));
assert.match(src, /data-vayn-cursor-solid/);
assert.match(src, /data-color-picker-open=\{open\}/);
assert.match(harness, /pickerProps=\{desktopPreview && mode === "slam" \?/);
assert.match(src,/if\(!open\)onOpen\(\)/);
assert.match(src,/onClick=\{e=>\{if\(isGetVayn\)\{e\.stopPropagation\(\);window\.location\.href="\/pricing";\}else onOpen\(\);\}\}/);
assert.match(src,/callbacks.current.onCancel\(\)/);
assert.match(harness,/appearanceEntryRef.current=\{\.\.\.appearanceSettingsRef.current\}/);
assert.match(harness,/if\(appearanceEntryRef.current\)changeAppearance\(appearanceEntryRef.current\)/);

for (const name of ["swap", "done", "close"]) {
  const asset = fs.readFileSync(new URL(`../../../public/ar/color-picker/${name}.svg`, import.meta.url), "utf8");
  assert.match(asset, /<svg[^>]*width="20" height="20"/);
  assert.ok(src.includes(`icon("${name}")`));
}

// Fake clock: no real waiting, including a drag lasting beyond 5 seconds.
let now=0,seq=0,expired=0;
const jobs=new Map();
const timer=createPickerIdleTimer(()=>expired++,{
  setTimer:(fn,delay)=>{const id=++seq;jobs.set(id,{at:now+delay,fn});return id;},
  clearTimer:id=>jobs.delete(id),
});
function advance(ms){
  const end=now+ms;
  while(true){
    const next=[...jobs].filter(([,job])=>job.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
    if(!next)break;
    jobs.delete(next[0]);now=next[1].at;next[1].fn();
  }
  now=end;
}
assert.equal(PICKER_IDLE_MS,5000);
timer.open();advance(4999);assert.equal(expired,0);
advance(1);assert.equal(expired,1);assert.equal(jobs.size,0);
timer.open();advance(4000);timer.activity();advance(4999);assert.equal(expired,1);
advance(1);assert.equal(expired,2);
timer.hold();timer.open();advance(12000);assert.equal(expired,2);
timer.activity();advance(6000);assert.equal(expired,2);
timer.release();advance(4999);assert.equal(expired,2);
advance(1);assert.equal(expired,3);
timer.open();advance(2000);timer.close();advance(10000);assert.equal(expired,3);
timer.open();timer.hold();timer.close();timer.open();advance(5000);assert.equal(expired,4);
assert.match(src,/createPickerIdleTimer\(\(\)=>saveRef.current\?\.\(\)\)/);
assert.match(src,/idle.hold\(\)/);
assert.match(src,/dragRef.current=null;idle.release\(\)/);
assert.match(src,/if\(dirtyRef.current\)onChange/);
console.log("PASS five-second idle timeout, activity reset, no timeout during drag, and cancel cleanup");
console.log("PASS outer-edge dual-thumb hue + lightness pill, 75% locked saturation, nav-matched 36px/24px icons, in-place X/swap/tick, and persistent wheel");

import {cycleLabel} from "../ar-cta-label.mjs";
const frames=[],motion={matches:false};
const stop=cycleLabel(text=>frames.push(text),motion,{
 setTimeout:(fn,delay)=>{const id=++seq;jobs.set(id,{at:now+delay,fn});return id;},
 clearTimeout:id=>jobs.delete(id)
});
advance(2999);assert.deepEqual(frames,["STYLE VAYN"]);
advance(1100);assert.equal(frames.at(-1),"GET VAYN");
advance(4300);assert.equal(frames.at(-1),"STYLE VAYN");
assert.equal(frames.filter(text=>text==="").length,2);
for(let i=1;i<frames.length;i++)assert.equal(Math.abs(frames[i].length-frames[i-1].length),1);
stop();assert.equal(jobs.size,0);
const reduced=[];
cycleLabel(text=>reduced.push(text),{matches:true},{clearTimeout(){},setTimeout(){assert.fail()}})();
assert.deepEqual(reduced,["STYLE VAYN"]);
console.log("PASS CTA first paint, both delete/type directions, reduced motion and cleanup");
