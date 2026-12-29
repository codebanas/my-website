import assert from "node:assert/strict";
import fs from "node:fs";
import { VAYN_LIGHTNESS_MAX, VAYN_LIGHTNESS_MIN, VAYN_PALETTE, VAYN_SATURATION, hexToHsl, lockSaturation, hueColor, hueTrack, lightnessTrack, shadeColor, shadeTrack, swapVaynColors, setVaynColor, isNeutralColor, neutralSlider, neutralColorAt } from "../ar-color-picker.mjs";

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

// Close X button stays at top
const closeIdx = src.indexOf('aria-label="Close color picker"');
const barIdx = src.indexOf('className={styles.bar}');
assert.ok(closeIdx > -1 && barIdx > -1 && closeIdx < barIdx, "Close X button must sit above the nav-replacing bar");

// No intermediate active-color pills view or boxed swatches
assert.doesNotMatch(src, /activeColors|styles\.palette|styles\.swatch|styleRow/);

// Full-width nav bar layout with 36px nav-matched icon buttons and 16px gaps
assert.match(css, /grid-template-columns:\s*36px minmax\(0, 1fr\) minmax\(0, 1fr\) 36px/);
assert.match(css, /gap:\s*var\(--content-group-gap, 16px\)/);
assert.match(css, /\.iconButton\s*\{[\s\S]*width:\s*36px;[\s\S]*height:\s*36px;/);
assert.match(css, /\.iconButton img\s*\{[^}]*width:\s*24px;\s*height:\s*24px;/);
// Centered 320px inside bottom nav on larger screens, full-width on <= 640px mobile
assert.match(css, /width:\s*320px;/);
// Close X aligns to the exact coordinates of the motion banner's X, with hover-only highlight, and top legal note hides while editing colors
assert.match(css, /\.picker \.close\s*\{[\s\S]*position:\s*fixed;[\s\S]*top:\s*calc\(env\(safe-area-inset-top, 0px\) \+ 32px\);[\s\S]*right:\s*max\(18px, calc\(env\(safe-area-inset-right, 0px\) - 6px\)\);[\s\S]*transform:\s*translateY\(-50%\);/);
assert.match(css, /\.close\s*\{\s*background:\s*transparent;\s*\}/);
assert.match(css, /\.close:not\(:disabled\):is\(:hover, :focus-visible\)\s*\{\s*background:\s*var\(--typebox-tint\);\s*\}/);
assert.match(css, /@media \(max-width:\s*640px\)\s*\{\s*\.picker\s*\{\s*width:\s*100%;/);
assert.match(harness, /\{desktopPreview && !appearanceOpen && \(\s*<p className=\{styles\.studioLegalNote\}>/);
assert.match(src, /role="slider"/);
assert.match(src, /\[\["colorA",colorA,"Start color"\],\["colorB",colorB,"End color"\]\]/);
assert.match(src, /lightnessTrack\(activeDraft\.h\)/);
assert.match(src, /data-vayn-cursor-solid/);
assert.match(src, /data-color-picker-open="true"/);
assert.match(harness, /colorPickerSlot=\{desktopPreview && mode === "slam" && appearanceOpen \?/);

for (const name of ["swap", "done", "close"]) {
  const asset = fs.readFileSync(new URL(`../../../public/ar/color-picker/${name}.svg`, import.meta.url), "utf8");
  assert.match(asset, /<svg[^>]*width="20" height="20"/);
  assert.ok(src.includes(`icon("${name}")`));
}

console.log("PASS full-width nav-aligned dual-thumb hue + lightness bar, 75% locked saturation, nav-matched 36px/24px icons, top X close, and instant nav swap");
