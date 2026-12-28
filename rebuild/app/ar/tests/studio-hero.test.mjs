import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "three";
import {createDesktopEnvironment} from "../ar-desktop-preview.mjs";

const source = name => readFileSync(new URL("../"+name, import.meta.url),"utf8");
const jsx = source("ar-harness.js"), css = source("ar.module.css"), preview = source("ar-desktop-preview.mjs");
const hero = jsx.match(/\{desktopPreview && \(\s*<div className=\{styles.studioHero\}>[\s\S]*?<\/div>\s*\)\}/)?.[0];
assert.ok(hero);
assert.deepEqual([...hero.matchAll(/<span>(.*?)<\/span>/g)].map(match=>match[1]),["HELLO, I&apos;M VAYN","NICE TO","MEET YOU"]);
const heroStyle = css.match(/\.studioHero\s*\{([^}]+)\}/)[1];
const titleStyle = css.match(/\.studioHeroTitle\s*\{([^}]+)\}/)[1];
assert.match(heroStyle,/position: fixed;\s*inset: 0;\s*z-index: 0;/);
assert.match(heroStyle,/place-items: center;/);
assert.match(heroStyle,/padding-inline: max\(var\(--page-gutter\)/);
assert.match(heroStyle,/pointer-events: none;/);
assert.match(titleStyle,/gap: 16px;/);
assert.match(titleStyle,/color: var\(--color-text\);/);
assert.match(titleStyle,/font-family: var\(--font-geist-sans\)/);
assert.match(titleStyle,/100dvh/);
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
console.log("PASS studio hero copy, 16px line gap, responsive theme and centered layout, transparent backdrop, preserved lighting");
