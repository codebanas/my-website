import assert from "node:assert/strict";
import fs from "node:fs";
import { VAYN_PALETTE, VAYN_SATURATION, hexToHsl, hslToHex, lockSaturation, hueColor, hueTrack, shadeColor, shadeTrack, swapVaynColors, setVaynColor, isNeutralColor, neutralSlider, neutralColorAt } from "../ar-color-picker.mjs";

assert.equal(VAYN_SATURATION, 75);
assert.equal(VAYN_PALETTE.length, 11);

for (const h of [0, 45, 90, 120, 180, 210, 270, 315, 359]) {
  const hex = hueColor(h, 50);
  const hsl = hexToHsl(hex);
  assert.ok(Math.abs(hsl.s - 75) < 1.2, `hue ${h} should stay at 75% saturation, got ${hsl.s}`);
  assert.ok(Math.abs(hsl.l - 50) < 1.2, `hue ${h} lightness should stay ~50%, got ${hsl.l}`);
}
assert.match(hueTrack(50), /^linear-gradient\(to right, /);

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

// Keep neutral helper round-trip intact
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

// Close X button must be at the top of the picker dialog
const closeIdx = src.indexOf('aria-label="Close color picker"');
const rowIdx = src.indexOf('className={styles.row}');
assert.ok(closeIdx > -1 && rowIdx > -1 && closeIdx < rowIdx, "Close X button must sit at the top of the picker");

// Rainbow hue slider replaces boxed swatch palette
assert.match(src, /hueTrack\(lightness\)/);
assert.match(src, /aria-label=\{editing==="colorA"\?"Choose start color hue":"Choose end color hue"\}/);
assert.doesNotMatch(src, /styles\.palette|styles\.swatch/);
assert.match(src, /lockSaturation\(selectedColor\)/);
assert.match(src, /data-vayn-cursor-solid/);

// Picker sits in place of the bottom nav and nav hides immediately when open
assert.match(css, /bottom:\s*max\(12px,\s*env\(safe-area-inset-bottom,\s*0px\)\)/);
assert.doesNotMatch(css, /--studio-nav-clearance/);
assert.match(css, /\.thumb\s*\{[\s\S]*background:\s*var\(--neutral-white/);
assert.match(css, /\.thumb::after\s*\{[\s\S]*background:\s*var\(--thumb-color\)/);
assert.match(harness, /\{!\(desktopPreview && mode === "slam" && appearanceOpen\) && \(\s*<ArNavbar/);
assert.match(harness, /desktopPreview \? \(mode === "slam" && appearanceOpen && <ArColorPicker/);

for (const name of ["swap", "done", "close"]) {
  const asset = fs.readFileSync(new URL(`../../../public/ar/color-picker/${name}.svg`, import.meta.url), "utf8");
  assert.match(asset, /<svg[^>]*width="20" height="20"/);
  assert.ok(src.includes(`icon("${name}")`));
}

console.log("PASS 75% locked saturation, rainbow hue slider, white-ringed thumb, top X close, nav-replacing position, and instant nav hide");
