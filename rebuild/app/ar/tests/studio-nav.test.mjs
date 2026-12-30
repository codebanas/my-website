import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const nav = read("../../navigation.js");
const navCss = read("../../navigation.module.css");
const studioNav = read("../ar-navbar.jsx");
const harness = read("../ar-harness.js");
const studioCss = read("../ar.module.css");
const pickerCss = read("../ar-color-picker.module.css");

test("studio tools are centered without changing the top navigation or right menu", () => {
  assert.match(nav, /placement = "top"/);
  assert.match(nav, /\{centerSlot && <div className=\{styles.centerControls\}/);
  assert.match(navCss, /grid-template-columns: minmax\(0, 1fr\) auto minmax\(0, 1fr\)/);
  assert.match(studioNav, /placement="bottom" menuOpen=\{false\}/);
  assert.match(studioNav, /window.location.href = "\/"/);
  assert.doesNotMatch(studioNav, /Sign in|AccountSheet|ProfileCodeBadge/);
  assert.equal((studioNav.match(/<button type="button"/g) || []).length, 4);
  assert.match(navCss, /\.controlIcon, \.header\[data-placement="bottom"\] \.menuIcon\s*\{[^}]*width: 24px;[^}]*height: 24px;/);
});
test("drawer toggles one icon, transitions the existing panel, and reserves nav clearance", () => {
  assert.match(studioNav, /drawerOpen \? "M8 5L12 9L16 5" : "M8 9L12 5L16 9"/);
  assert.match(studioNav, /aria-expanded=\{drawerOpen\}/);
  assert.match(harness, /onDrawerToggle=\{\(\) => \{ if \(!musicActiveRef\.current\) setHudHidden\(hidden => !hidden\); \}\}/);
  assert.match(harness, /id="vayn-controls-drawer"/);
  assert.match(harness, /inert=\{hudHidden && mode !== "error"/);
  assert.match(studioCss, /data-drawer-hidden="true"\] \.bottomBar\s*\{[^}]*transform: translateY/);
  assert.match(pickerCss, /width:\s*320px;/);
});
test("color picker opens in place of nav and scan remains camera-free", () => {
  assert.match(studioNav, /aria-label="Open color picker"/);
  assert.match(harness, /onColorPickerOpen=\{\(\) => \{ setHudHidden\(true\); setAppearanceOpen\(true\); \}\}/);
  assert.match(studioNav, /disabled aria-label="Scan — camera AR coming later"/);
  assert.doesNotMatch(studioNav, /getUserMedia/);
});

test("uses exact exported Color Picker from Figma, matching navbar size and preserving color behavior",()=>{
  assert.match(studioNav,/<ToolIcon name="color-picker" \/>/);
  assert.match(studioNav,/color-picker-2165-7051\.svg/);
  const asset=read("../../../public/nav/color-picker-2165-7051.svg");
  assert.match(asset,/width="24" height="24" viewBox="0 0 24 24"/);
  assert.equal((asset.match(/stroke-width="2"/g)||[]).length,2);
  assert.doesNotMatch(studioNav,/shake-4910-25|rotate\(-18deg\)|name="paintbrush"/);
  assert.match(studioNav,/onClick=\{onColorPickerOpen\} disabled=\{!colorPickerReady\}/);
  assert.match(navCss,/\.centerControls \{[^}]*align-items: center;/);
});

test("bottom menu restores the two original line assets; world is the final centered tool",()=>{
  assert.match(nav,/placement === "bottom" && <>[\s\S]*?src="\/nav\/close-up.svg" width="20" height="2"[\s\S]*?src="\/nav\/close-down.svg" width="20" height="2"/);
  assert.match(navCss,/\.header\[data-placement="bottom"\] \.menuIcon \{[^}]*mask: none;/);
  assert.match(navCss,/\.header\[data-placement="bottom"\] \.menuIcon img \{[^}]*width: 20px;[^}]*height: 2px;/);
  assert.match(navCss,/url\("\/cli\/apps.svg\?v=6223-13"\)/,"CLI top inventory remains unchanged");
  assert.deepEqual([...studioNav.matchAll(/<ToolIcon name="([^"]+)"/g)].map(x=>x[1]),["color-picker","scan","drawer","world"]);
  assert.match(studioNav,/disabled aria-label="World — coming later"/);
  assert.match(studioNav,/world-2165-5647\.svg/);
  const world=read("../../../public/nav/world-2165-5647.svg");
  assert.match(world,/width="24" height="24" viewBox="0 0 24 24"/);
  assert.match(world,/id="world_2"/);
  assert.match(world,/stroke-width="2"/);
});

test("GET VAYN remains centered above the icons and reveals the exact unwrapped Figma arrow",()=>{
  assert.match(studioNav,/showGetVayn && <a href="\/" className=\{styles.getVayn\} data-cta="" data-node-id="2165:4846">GET VAYN<\/a>/);
  assert.match(harness,/showGetVayn=\{desktopPreview && hudHidden && !appearanceOpen\}/);
  const pill=navCss.match(/\.getVayn \{([^}]+)\}/)[1];
  for(const value of ["position: absolute","left: 50%","bottom: calc(100% + var(--studio-cta-gap, 64px) - 6px)","transform: translateX(-50%)","height: 56px","padding: 0 24px","border: 3px solid currentColor","border-radius: var(--radius-pill)","var(--weight-medium, 500) 16px"])assert.ok(pill.includes(value),value);
  const icon=navCss.match(/\.getVayn::after \{([^}]+)\}/)[1];
  assert.match(icon,/width: 24px;\s*height: 24px;/);
  assert.match(icon,/right: calc\(20px - 3px - 7\.586px\)/);
  assert.match(icon,/mask: url\("\/nav\/expand-right-2165-4846.svg"\)/);
  assert.match(navCss,/\.getVayn:hover \{ padding-inline-end: 44px; \}/);
  assert.match(navCss,/\.getVayn:hover::after \{ opacity: 1; transform: translate\(0, -50%\); \}/);
  assert.match(navCss,/\.getVayn:focus-visible::after/);
  const arrow=read("../../../public/nav/expand-right-2165-4846.svg");
  assert.match(arrow,/width="24" height="24" viewBox="0 0 24 24"/);
  assert.match(arrow,/id="Expand_right"/);
  assert.match(arrow,/d="M9 6L15 12L9 18" stroke-width="2"/);
  assert.ok(Math.abs(3+(20-3-7.586)+(24-15-Math.SQRT2)-20)<.001);
});

test("mobile studio navigation and picker share the safe-area-aware typography gutter", () => {
  assert.match(studioCss, /\.shell\s*\{[^}]*--studio-inline-gutter: 24px;/);
  assert.match(studioCss, /\.studioHero\s*\{[^}]*padding-inline: max\(var\(--studio-inline-gutter\), env\(safe-area-inset-left, 0px\)\) max\(var\(--studio-inline-gutter\), env\(safe-area-inset-right, 0px\)\)/);
  assert.match(navCss, /@media \(max-width: 767px\)\s*\{\s*\.header\[data-placement="bottom"\] \.nav\s*\{\s*padding-inline: max\(var\(--studio-inline-gutter, 24px\), env\(safe-area-inset-left, 0px\)\) max\(var\(--studio-inline-gutter, 24px\), env\(safe-area-inset-right, 0px\)\)/);
  assert.match(navCss, /@media \(max-width: 640px\)\s*\{\s*\.header\[data-placement="bottom"\]:has\(\[data-color-picker-open="true"\]\) \.nav\[data-centered="true"\]\s*\{\s*grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(pickerCss, /@media \(max-width: 640px\)\s*\{\s*\.picker\s*\{\s*width: 100%;/);
});
