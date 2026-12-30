import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { studioMotionAvailability } from "../ar-motion-access.mjs";
import { createStudioMotion } from "../ar-touch-input.mjs";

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
  assert.match(pickerCss, /width: min\(224px,/);
});
test("color picker opens in place of nav and scan remains camera-free", () => {
  assert.match(studioNav, /aria-label="Open color picker"/);
  assert.match(harness, /onColorPickerOpen=\{desktopPreview\?openAppearance:/);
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

test("GET VAYN is persistent; edit replaces only the centered group with three matching icons",()=>{
  assert.match(studioNav,/pickerProps\?<ArColorPicker/);
  assert.doesNotMatch(studioNav,/brandSlot=|menuSlot=/);
  assert.match(studioNav,/centerSlot=\{<>{pill}\{pickerProps\?/);
  assert.match(studioNav,/data-visible=\{!editing\} inert=\{editing\} aria-hidden=\{editing\}\{?[^>]*>\{normalTools\}/);
  assert.match(studioNav,/data-visible=\{editing\} inert=\{!editing\} aria-hidden=\{!editing\}>\{cancel\}\{swap\}\{save\}/);
  assert.match(navCss,/\.studioToolGroups \{ display: grid; place-items: center; \}/);
  assert.match(navCss,/\.studioToolGroup > button \{[^}]*transition: opacity/);
  assert.match(navCss,/\.studioToolGroup\[data-visible="true"\] > button:nth-child\(3\)/);
  assert.match(navCss,/prefers-reduced-motion: reduce[\s\S]*\.studioToolGroup, \.studioToolGroup > button/);
  assert.match(nav,/brandSlot \?\? <a/);
  assert.match(nav,/menuSlot \?\? <button/);
  assert.match(harness,/showGetVayn=\{desktopPreview && hudHidden && mode === "slam"\}/);
  assert.match(harness,/styleMode=\{appearanceOpen\}/);
  assert.doesNotMatch(navCss,/has\(\[data-color-picker-open="true"\]\)/);
  const pill=pickerCss.match(/\.pill \{([^}]+)\}/)[1];
  for(const value of ["position: absolute","left: 50%","bottom: calc(100% + var(--studio-cta-gap, 112px) - 6px)","transform: translateX(-50%)","height: 56px","width: min(224px"])assert.ok(pill.includes(value),value);
});
test("only permission-enabled genuine motion starts customization, with desktop click fallback",()=>{
  assert.match(harness,/studioMotionReady=\(\)=>touchDeviceRef.current&&motionEnabledRef.current&&hudHiddenRef.current&&!settingsOpenRef.current/);
  assert.match(harness,/if\(e.isTrusted!==false&&studioMotionReady\(\)&&motionRef.current.shake\(e.acceleration,performance.now\(\)\)\)\{\s*if\(desktopSessionRef.current\)openAppearance\(\)/);
  assert.match(harness,/function openAppearance\(\)\{\s*if\(settingsOpenRef.current\|\|musicActiveRef.current/);
  assert.match(harness,/motionAccessVisible=desktopPreview&&mode==="slam"&&placed&&modelReady&&hudHidden&&!motionDismissed/);
});
test("mobile studio navigation and picker share the safe-area-aware typography gutter", () => {
  assert.match(studioCss, /\.shell\s*\{[^}]*--studio-inline-gutter: 24px;/);
  assert.match(studioCss, /\.studioHero\s*\{[^}]*padding-inline: max\(var\(--studio-inline-gutter\), env\(safe-area-inset-left, 0px\)\) max\(var\(--studio-inline-gutter\), env\(safe-area-inset-right, 0px\)\)/);
  assert.match(navCss, /@media \(max-width: 767px\)\s*\{\s*\.header\[data-placement="bottom"\] \.nav\s*\{\s*padding-inline: max\(var\(--studio-inline-gutter, 24px\), env\(safe-area-inset-left, 0px\)\) max\(var\(--studio-inline-gutter, 24px\), env\(safe-area-inset-right, 0px\)\)/);
  assert.match(pickerCss, /width: min\(224px, calc\(100vw - max\(var\(--studio-inline-gutter, 24px\), env\(safe-area-inset-left, 0px\)\) - max\(var\(--studio-inline-gutter, 24px\), env\(safe-area-inset-right, 0px\)\) - 56px\)\)/);
});

test("real mobile shake detector rejects normal movement and desktop resize cannot enable motion",()=>{
  class Sensor {}
  class PermissionSensor { static requestPermission(){return Promise.resolve("granted");} }
  const win=(userAgent,maxTouchPoints,SensorType=Sensor)=>({navigator:{userAgent,maxTouchPoints},DeviceOrientationEvent:SensorType,DeviceMotionEvent:SensorType,isSecureContext:true,innerWidth:390});
  assert.equal(studioMotionAvailability(win("Windows NT 10.0 Chrome",0)),"unavailable");
  assert.equal(studioMotionAvailability(win("Windows NT 10.0 Chrome",10)),"unavailable");
  assert.equal(studioMotionAvailability(win("iPhone",5,PermissionSensor)),"prompt");
  assert.equal(studioMotionAvailability(win("Android",5)),"enabled");
  const motion=createStudioMotion();
  assert.equal(motion.shake({x:null,y:null,z:null},0),false);
  assert.equal(motion.shake({x:.2,y:.2,z:.2},25),false);
  assert.equal(motion.shake({x:6,y:0,z:0},100),false);
  assert.equal(motion.shake({x:-6,y:0,z:0},220),true);
  assert.equal(motion.shake({x:7,y:0,z:0},350),false);
});

test("GET VAYN restores its exact Figma hover chevron without moving the wheel or handles",()=>{
  const arrow=pickerCss.match(/\.pill::after \{([^}]+)\}/)[1];
  assert.match(arrow,/width: 24px;\s*height: 24px;/);
  assert.match(arrow,/right: calc\(20px - 7\.586px\)/);
  assert.match(arrow,/mask: url\("\/nav\/expand-right-2165-4846.svg"\)/);
  assert.match(arrow,/pointer-events: none/);
  assert.match(pickerCss,/data-color-picker-open="false"[^\n]*:hover[^\n]*::after \{ opacity: 1; transform: translate\(0, -50%\); \}/);
  assert.match(pickerCss,/data-color-picker-open="false"[^\n]*:focus-visible[^\n]*::after/);
  assert.match(pickerCss,/prefers-reduced-motion: reduce\) \{\s*\.pill::after, \.title \{ transition: none;/);
  const asset=read("../../../public/nav/expand-right-2165-4846.svg");
  assert.match(asset,/d="M9 6L15 12L9 18" stroke-width="2"/);
});
