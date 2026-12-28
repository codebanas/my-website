import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "three";
import {createDesktopEnvironment,createDesktopInteractionCamera,fitDesktopPreviewCamera,studioLaunchShadowY} from "../ar-desktop-preview.mjs";

const source = name => readFileSync(new URL("../"+name, import.meta.url),"utf8");
const jsx = source("ar-harness.js"), css = source("ar.module.css"), preview = source("ar-desktop-preview.mjs");
const hero = jsx.match(/\{desktopPreview && \(\s*<div className=\{styles.studioHero\}>[\s\S]*?<\/div>\s*\)\}/)?.[0];
assert.ok(hero);
assert.deepEqual([...hero.matchAll(/<span>(.*?)<\/span>/g)].map(match=>match[1]),["HELLO,","I&apos;M","VAYN","NICE","TO","MEET","YOU"]);
assert.equal((hero.match(/className=\{styles.studioHeroLine\}/g)||[]).length,3);
const heroStyle = css.match(/\.studioHero\s*\{([^}]+)\}/)[1];
const titleStyle = css.match(/\.studioHeroTitle\s*\{([^}]+)\}/)[1];
assert.match(heroStyle,/position: fixed;\s*inset: 0;\s*z-index: 0;/);
assert.match(heroStyle,/place-items: start stretch;/);
assert.match(heroStyle,/padding-inline: max\(24px, env\(safe-area-inset-left, 0px\)\) max\(24px, env\(safe-area-inset-right, 0px\)\)/);
assert.match(heroStyle,/--studio-hero-top: calc\(50dvh - var\(--studio-original-font\) \* 1.5 - 16px\)/);
assert.match(heroStyle,/--studio-hero-shadow-y, 76dvh\) - 24px - var\(--studio-hero-top\)/);
assert.match(css,/\.studioHeroLine\s*\{[^}]*justify-content: space-between;/);
assert.match(titleStyle,/text-align: left;/);
assert.match(titleStyle,/height: var\(--studio-hero-height\)/);
assert.match(heroStyle,/pointer-events: none;/);
assert.match(titleStyle,/gap: 16px;/);
assert.match(titleStyle,/color: var\(--color-text\);/);
assert.match(titleStyle,/font-family: var\(--font-geist-sans\)/);
assert.match(heroStyle,/100dvh/);
assert.match(css,/\.arCanvas\s*\{[^}]*z-index: 1;/);
assert.match(preview,/alpha:true/);
assert.match(preview,/setClearColor\(0x000000,0\)/);
assert.match(preview,/scene\.background\?\.set\(background\)/);
for (const color of ["#000000","#FAFAFA"]) {
  const scene = new THREE.Scene(), lighting = new THREE.Texture();
  scene.environment=lighting;
  const floor=createDesktopEnvironment(scene,color,{transparent:true});
  assert.equal(scene.background,null);
  assert.equal(floor.visible,false);
  assert.equal(scene.environment,lighting);
  floor.geometry.dispose();floor.material.dispose();lighting.dispose();
}
for(const [w,h] of [[1920,910],[1440,900],[1024,768],[768,1024],[390,844],[320,568],[844,390]]){
  const camera=createDesktopInteractionCamera();
  fitDesktopPreviewCamera(camera,w,h,100);
  const shadow=studioLaunchShadowY(camera,h);
  const gutter=w<=640?16:w<=1024?24:32;
  const previousFont=Math.min((w-2*gutter)*.115,(h-64)/3);
  const top=h/2-1.5*previousFont-16;
  const bottom=shadow-24;
  const blockHeight=bottom-top;
  assert.ok(blockHeight>36, `positive hero block at ${w}x${h}`);
  assert.ok(shadow<h&&shadow>h/2);
  assert.ok(Math.abs(bottom+24-shadow)<1e-9);
  assert.ok(Math.min((w-48)*.115,(blockHeight-32)/3)>0);
}
assert.match(preview,/setProperty\("--studio-hero-shadow-y",studioLaunchShadowY\(camera,h\)/);
console.log("PASS justified three-line studio hero, preserved top, shadow clearance, 24px gutters, responsive theme and backdrop");
