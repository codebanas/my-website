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
  assert.equal((studioNav.match(/<button type="button"/g) || []).length, 3);
  assert.match(navCss, /\.controlIcon, \.header\[data-placement="bottom"\] \.menuIcon\s*\{[^}]*width: 24px;[^}]*height: 24px;/);
});
test("drawer toggles one icon, transitions the existing panel, and reserves nav clearance", () => {
  assert.match(studioNav, /drawerOpen \? "M8 5L12 9L16 5" : "M8 9L12 5L16 9"/);
  assert.match(studioNav, /aria-expanded=\{drawerOpen\}/);
  assert.match(harness, /onDrawerToggle=\{\(\) => \{ if \(!musicActiveRef\.current\) setHudHidden\(hidden => !hidden\); \}\}/);
  assert.match(harness, /id="vayn-controls-drawer"/);
  assert.match(harness, /inert=\{hudHidden && mode !== "error"/);
  assert.match(studioCss, /data-drawer-hidden="true"\] \.bottomBar\s*\{[^}]*transform: translateY/);
  assert.match(pickerCss, /var\(--studio-nav-clearance/);
});
test("shake reuses color/motion functions and scan remains camera-free", () => {
  assert.match(harness, /if \(touchControls && motionPermission === "prompt"\) void enableStudioMotion\(\);\s*else randomizeColors\(\);/);
  assert.match(studioNav, /disabled aria-label="Scan — camera AR coming later"/);
  assert.doesNotMatch(studioNav, /getUserMedia/);
});

test("paintbrush matches the editable Figma reference, common optical size and stroke; existing shake action stays intact",()=>{
  assert.match(studioNav,/viewBox="0 0 24 24" fill="none"\s*stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/);
  assert.match(studioNav,/<ToolIcon name="paintbrush" \/>/);
  assert.match(studioNav,/M5 3H7\.5L9 5\.4L10\.5 3H19V10\.5/);
  assert.match(studioNav,/M5 10\.5H19/);
  assert.doesNotMatch(studioNav,/shake-4910-25|rotate\(-18deg\)|name="shake"/);
  assert.match(studioNav,/onClick=\{onShake\} disabled=\{!shakeReady\}/);
  assert.match(navCss,/\.centerControls \{[^}]*align-items: center;/);
});
