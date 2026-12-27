import assert from "node:assert/strict";
import fs from "node:fs";
import { VAYN_PALETTE, hexToHsl, hslToHex, shadeColor, shadeTrack, swapVaynColors, setVaynColor } from "../ar-color-picker.mjs";
assert.equal(VAYN_PALETTE.length,11);
for(const base of [...VAYN_PALETTE,"#a84032","#f3a66c","#000000","#ffffff"]){
  const hsl=hexToHsl(base);
  assert.equal(hslToHex(hsl),base);
  assert.equal(shadeColor(base,0),base);
  for(const offset of [-15,-5,5,15]){
    const shade=hexToHsl(shadeColor(base,offset));
    assert.ok(Math.abs(shade.l-Math.min(100,Math.max(0,hsl.l+offset)))<.4);
  }
  assert.equal(shadeTrack(base),`linear-gradient(to right, ${shadeColor(base,-15)} 0%, ${base} 50%, ${shadeColor(base,15)} 100%)`);
}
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
assert.match(src,/min="-15" max="15" step="1"/);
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
