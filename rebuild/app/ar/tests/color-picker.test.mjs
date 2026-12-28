import assert from "node:assert/strict";
import fs from "node:fs";
import { VAYN_PALETTE, hexToHsl, hslToHex, shadeColor, shadeTrack, swapVaynColors, setVaynColor, isNeutralColor, neutralSlider, neutralColorAt } from "../ar-color-picker.mjs";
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
const light={mode:"light",foreground:"#000000",background:"#FAFAFA"};
const dark={mode:"dark",foreground:"#FAFAFA",background:"#000000"};
assert.equal(neutralSlider("#fafafa").value,0);
assert.equal(neutralSlider("#000000").value,250);
assert.match(neutralSlider("#808080").track,/#fafafa.*#000000/);
assert.equal(neutralColorAt(0),"#fafafa");
assert.equal(neutralColorAt(250),"#000000");
for(let channel=0;channel<=250;channel++){
  const hex="#"+channel.toString(16).padStart(2,"0").repeat(3);
  assert.ok(isNeutralColor(hex));
  const fixed=neutralSlider(hex);
  // A theme switch changes only the palette foreground, not the mapping.
  assert.deepEqual(neutralSlider(hex,light),fixed);
  assert.deepEqual(neutralSlider(hex,dark),fixed);
  assert.equal(fixed.value,250-channel,"fixed position across appearances");
  assert.equal(neutralColorAt(fixed.value),hex,"exact round trip");
  assert.equal(neutralColorAt(fixed.value,light),neutralColorAt(fixed.value,dark));
}
assert.ok(!isNeutralColor("#e1a66b"));
assert.ok(isNeutralColor("#FFFFFF"));
assert.equal(neutralColorAt(-10),"#fafafa");
assert.equal(neutralColorAt(300),"#000000");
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
assert.match(src,/onClick=\{\(\)=>pick\(neutral\)\}/);
assert.match(src,/isNeutral\?neutralSlider\(base\)/);
assert.match(src,/value=\{range.value\}/);
assert.match(src,/const neutral=neutralColorAt\(0\)/);
assert.match(src,/aria-label="Select white" title="White"/);
assert.doesNotMatch(src,/watchSystemAppearance|setAppearance|appearance\.foreground/);
assert.match(src,/const color=neutralColorAt\(position\)/);
assert.doesNotMatch(src,/neutral(?:Slider|ColorAt)\([^)]*appearance/);
assert.match(css,/\.contrast:not\(\[data-neutral="true"\]\)/);
assert.match(src,/onChange\(\{\.\.\.value,\[editing\]:selectedColor\}\)/);
assert.match(src,/aria-valuetext=\{selectedColor\}/);
assert.match(css,/\.contrast\[data-neutral="true"\] \.thumbFill\s*\{[^}]*mix-blend-mode: difference/);
assert.doesNotMatch(css,/^\.thumbFill\s*\{[^}]*mix-blend-mode/m);
assert.match(src,/backgroundImage:range.track/);
assert.match(css,/\.contrast\[data-neutral="true"\]\s*\{[^}]*box-shadow/);
assert.match(css,/isolation: isolate/);
assert.match(css,/inset: 0 12px/);
assert.match(css,/width: 24px; height: 24px/);
assert.match(css,/contrastInput:focus-visible/);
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
console.log("PASS Figma shared neutral slider, 251 grayscale round trips with identical position and track in both modes, Difference thumb, HSL lightness -15/0/+15, draft/commit/swap, desktop-only presentation, icon assets, dimensions and token styles");

// Selection follows the visible square, never the enlarged touch button. The
// neutral swatch must not add a second selected outline or inset shadow.
assert.match(css,/\.swatch > span\s*\{[^}]*width: min\(100%, 20px\); aspect-ratio: 1; height: auto/);
assert.match(css,/\.swatch\[aria-pressed="true"\] > span\s*\{[^}]*outline: 2px solid var\(--color-text\); outline-offset: 0/);
assert.doesNotMatch(css,/\.swatch\[aria-pressed="true"\]\s*\{/);
assert.doesNotMatch(css,/\.swatch\[data-neutral="true"\]\[aria-pressed="true"\] > span\s*\{[^}]*box-shadow/);
assert.match(css,/\.picker \.swatch:focus-visible\s*\{ outline: none; \}/);
assert.match(css,/\.swatch\[aria-pressed="false"\]:focus-visible > span\s*\{[^}]*outline: 2px dashed/);
assert.match(css,/\.activeColor, \.swatch \{ min-height: 36px; \}/);
console.log("PASS square selection ring, neutral single outline, touch hit height and keyboard focus");
