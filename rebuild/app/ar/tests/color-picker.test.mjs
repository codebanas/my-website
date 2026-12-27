import assert from "node:assert/strict";
import fs from "node:fs";
import { VAYN_PALETTE, hexToHsl, hslToHex, shadeColor, shadeRange, shadeTrack, swapVaynColors, setVaynColor, SYSTEM_NEUTRAL, resolveColorDraft } from "../ar-color-picker.mjs";
assert.equal(VAYN_PALETTE.length,11);
for(const base of [...VAYN_PALETTE,"#a84032","#f3a66c"]){
  const hsl=hexToHsl(base);
  assert.equal(hslToHex(hsl),base);
  assert.equal(shadeColor(base,0),base);
  for(const offset of [-15,-5,5,15]){
    const shade=hexToHsl(shadeColor(base,offset));
    assert.ok(Math.abs(shade.l-Math.min(100,Math.max(0,hsl.l+offset)))<.4);
  }
  assert.equal(shadeTrack(base),`linear-gradient(to right, ${shadeColor(base,-15)} 0%, ${base} 50%, ${shadeColor(base,15)} 100%)`);
}
assert.deepEqual(shadeRange("#000000"),{min:-30,max:0,thumb:"white"});
assert.deepEqual(shadeRange("#FAFAFA"),{min:0,max:30,thumb:"black"});
assert.deepEqual(shadeRange("#e1a66b"),{min:-15,max:15,thumb:"theme"});
assert.equal(shadeColor("#000000",-30),"#4d4d4d");
assert.equal(shadeColor("#000000",-15),"#262626");
assert.equal(shadeColor("#000000",0),"#000000");
assert.equal(shadeColor("#fafafa",0),"#fafafa");
assert.equal(shadeColor("#fafafa",15),"#d4d4d4");
assert.equal(shadeColor("#fafafa",30),"#adadad");
assert.equal(shadeTrack("#000000"),"linear-gradient(to right, #4d4d4d 0%, #262626 50%, #000000 100%)");
assert.equal(shadeTrack("#fafafa"),"linear-gradient(to right, #fafafa 0%, #d4d4d4 50%, #adadad 100%)");
assert.equal(shadeColor("#000000",-40),shadeColor("#000000",-30));
assert.equal(shadeColor("#fafafa",40),shadeColor("#fafafa",30));
// Clicking the theme-neutral swatch follows the physical token on every
// appearance change, resets offset at the proper end, and leaves chromatic drafts alone.
let draft=resolveColorDraft(SYSTEM_NEUTRAL,"#fafafa",{base:"#fafafa",value:10});
assert.deepEqual(draft,{base:"#fafafa",offset:10});
draft=resolveColorDraft(SYSTEM_NEUTRAL,"#000000",{base:"#fafafa",value:10});
assert.deepEqual(draft,{base:"#000000",offset:0});
assert.equal(shadeRange(draft.base).max,0);assert.equal(shadeRange(draft.base).thumb,"white");
assert.deepEqual(resolveColorDraft(SYSTEM_NEUTRAL,"#fafafa",{base:"#000000",value:-15}),{base:"#fafafa",offset:0});
assert.deepEqual(resolveColorDraft("#dbe16b","#000000",{base:"#dbe16b",value:4}),{base:"#dbe16b",offset:4});
const previous={colorA:"#a84032",colorB:"#f3a66c",angle:90,midpoint:40,gradientStyle:"radial",quality:"high"};
const preview=setVaynColor(previous,"colorA",VAYN_PALETTE[7],-15);
assert.equal(previous.colorA,"#a84032");
assert.equal(preview.colorB,previous.colorB);
assert.equal(preview.angle,90);assert.equal(preview.midpoint,40);assert.equal(preview.gradientStyle,"radial");
const swapped=swapVaynColors(previous);
assert.deepEqual(swapVaynColors(swapped),previous);
assert.equal(setVaynColor(swapped,"colorB",VAYN_PALETTE[7],-15).colorB,preview.colorA);
const src=fs.readFileSync(new URL("../ar-color-picker.jsx",import.meta.url),"utf8");
const css=fs.readFileSync(new URL("../ar-color-picker.module.css",import.meta.url),"utf8");
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
assert.match(src,/editing\?<\/>|editing\?<>/);
assert.match(src,/editing\?<button[^>]*aria-label="Save color"/);
assert.match(src,/if\(editing\)onPreview\(value\)/);
assert.match(src,/onClick=\{\(\)=>pick\(neutral,true\)\}/);
assert.match(src,/choice===SYSTEM_NEUTRAL/);
assert.match(src,/min=\{range.min\} max=\{range.max\} data-thumb=\{range.thumb\} step="1"/);
assert.match(src,/onChange\(setVaynColor\(value,editing,base,offset\)\)/);
assert.match(harness,/if\(!preview\)\{\s*appearanceSettingsRef.current = next;/);
assert.match(harness,/desktopPreview \? \(mode === "slam" && appearanceOpen && <ArColorPicker/);
assert.match(css,/bottom: 48px/);
assert.match(css,/32px minmax\(0, 284px\) 32px/);
assert.match(css,/\.swap:hover \{ background: var\(--highlight-neutral\)/);
assert.match(css,/\.close \{ background: var\(--highlight-neutral\)/);
assert.match(css,/\.close:hover \{ background: var\(--highlight-neutral-hover\)/);
assert.match(css,/\.save \{ background: var\(--brand-blue\)/);
for(const name of ["swap","done","close"]){
 const asset=fs.readFileSync(new URL(`../../../public/ar/color-picker/${name}.svg`,import.meta.url),"utf8");
 assert.match(asset,/<svg[^>]*width="20" height="20"/);
 assert.ok(asset.length>100);
 assert.ok(src.includes(`icon("${name}")`));
}
console.log("PASS Figma palette, HSL lightness -15/0/+15, draft/commit/swap, desktop-only presentation, icon assets, dimensions and token styles");
