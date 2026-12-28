import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "three";
import {fitStudioHeroTypography} from "../ar-studio-hero.mjs";
import {createDesktopEnvironment,createDesktopInteractionCamera,fitDesktopPreviewCamera,studioLaunchShadowY} from "../ar-desktop-preview.mjs";

const source = name => readFileSync(new URL("../"+name, import.meta.url),"utf8");
const jsx = source("ar-harness.js"), css = source("ar.module.css"), preview = source("ar-desktop-preview.mjs");
const hero = jsx.match(/function StudioHero\(\)\{[\s\S]*?export default function ArHarness/)?.[0];
assert.ok(hero);
assert.match(jsx,/\{desktopPreview && <StudioHero \/>\}/);
assert.match(jsx,/<span className=\{styles.studioHello\}>HELL<img className=\{styles.studioSignature\} src="\/vayn\/signature-asterisk.svg" alt="" width=\{64\} height=\{64\} \/>,<\/span>/);
assert.match(hero,/<span className=\{styles.studioHeroTop\}><StudioHello \/><span>I&apos;M<\/span><\/span>/);
const bottomGroups=[...hero.matchAll(/<span className=\{styles.studioHeroBottomLine\}>(.*?)<\/span><\/span>/g)];
assert.deepEqual(bottomGroups.map(group=>[...(group[1]+"</span>").matchAll(/<span>(.*?)<\/span>/g)].map(m=>m[1])),[["VAYN","NICE"],["TO","MEET","YOU"]]);
assert.match(hero,/aria-label="HELLO, I'M VAYN NICE TO MEET YOU"/);
assert.match(hero,/fitStudioHeroTypography\(width,height,topAt100,bottomAt100,compact\?2:1\)/);
assert.match(hero,/matchMedia\("\(max-width: 767px\)"\)/);
assert.match(hero,/document.fonts\?\.ready\?\.then\(fit\)/);
const heroStyle = css.match(/\.studioHero\s*\{([^}]+)\}/)[1];
const titleStyle = css.match(/\.studioHeroTitle\s*\{([^}]+)\}/)[1];
assert.match(heroStyle,/position: fixed;\s*inset: 0;\s*z-index: 0;/);
assert.match(heroStyle,/place-items: center stretch;/);
assert.match(heroStyle,/padding-inline: max\(24px, env\(safe-area-inset-left, 0px\)\) max\(24px, env\(safe-area-inset-right, 0px\)\)/);
assert.match(heroStyle,/--studio-hero-height: max\(36px, calc\(\(var\(--studio-hero-shadow-y, 76dvh\) - 50dvh - 24px\) \* 2\)\)/);
assert.match(titleStyle,/margin: 0;/);
assert.doesNotMatch(css,/--studio-original-font|--studio-hero-top:|96px\)/);
assert.match(titleStyle,/flex-direction: column;/);
assert.match(titleStyle,/justify-content: space-between;/);
assert.match(css,/\.studioHeroTop\s*\{[^}]*width: 100%;[^}]*justify-content: space-between;/);
assert.match(css,/\.studioSignature\s*\{[^}]*width: 1cap;[^}]*height: 1cap;[^}]*object-fit: contain;[^}]*filter: brightness\(0\) invert\(.980392\)/);
assert.match(css,/@media \(prefers-color-scheme: light\)\s*\{\s*\.studioSignature\s*\{\s*filter: brightness\(0\);/);
const signature=readFileSync(new URL("../../../public/vayn/signature-asterisk.svg",import.meta.url),"utf8");
assert.match(signature,/<svg[^>]*width="64"[^>]*height="64"/);
assert.match(signature,/<path /);
assert.match(css,/\.studioHeroBottomLine\s*\{\s*display: contents;/);
assert.match(css,/@media \(max-width: 767px\)\s*\{[\s\S]*?\.studioHeroBottomLine\s*\{\s*display: flex;/);
assert.match(css,/\.studioHeroBottom\s*\{[^}]*width: 100%;[^}]*justify-content: space-between;/);
assert.doesNotMatch(css,/\.studioHeroCenter/);
assert.match(titleStyle,/text-align: left;/);
assert.match(titleStyle,/height: var\(--studio-hero-height\)/);
assert.match(heroStyle,/pointer-events: none;/);
assert.match(titleStyle,/gap: 16px;/);
assert.match(titleStyle,/color: var\(--color-text\);/);
assert.match(titleStyle,/font-family: var\(--font-geist-sans\)/);
assert.match(heroStyle,/50dvh/);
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
  const blockHeight=Math.max(36,2*(shadow-h/2-24));
  const top=h/2-blockHeight/2,bottom=h/2+blockHeight/2;
  assert.ok(blockHeight>36, `positive hero block at ${w}x${h}`);
  assert.ok(shadow<h&&shadow>h/2);
  assert.ok(Math.abs((top+bottom)/2-h/2)<1e-9);
  assert.ok(Math.abs(bottom+24-shadow)<1e-9);
  const center=new THREE.Vector3(0,.125,0).project(camera);
  assert.ok(Math.abs(center.x)<1e-6&&Math.abs(center.y)<1e-6);
  const width=w-48, rows=w<=767?2:1, bottomAt100=rows===2?590:1120;
  const sizes=fitStudioHeroTypography(width,blockHeight,475,bottomAt100,rows);
  assert.ok(sizes.top>0&&sizes.bottom>0);
  assert.ok(sizes.top>=1.25*sizes.bottom-1e-8, `top hierarchy at ${w}x${h}`);
  assert.ok(sizes.top+sizes.bottom*rows+16*rows<=blockHeight+1e-8);
  assert.ok(sizes.top*4.75<=width-16+1e-8);
  assert.ok(sizes.bottom*bottomAt100/100<=width+1e-8);
  if(rows===1&&blockHeight-16>=(width/11.2)*2.25) assert.ok(Math.abs(sizes.bottom*11.2-width)<1e-8, `bottom fits full width at ${w}x${h}`);
}
// Cover width-limited phones, height-limited landscape, and broad font metrics.
for(let w=240;w<=2560;w+=40){
  for(const availableHeight of [36,48,72,100,150,250,450,750]){
    for(const topWidth of [425,475,560]){
      const rows=w+48<=767?2:1;
      const bottomWidth=rows===2?590:1120;
      const {top,bottom}=fitStudioHeroTypography(w,availableHeight,topWidth,bottomWidth,rows);
      assert.ok(top>=1.25*bottom-1e-8, `hierarchy at ${w}x${availableHeight}, rows=${rows}`);
      assert.ok(top+bottom*rows+16*rows<=availableHeight+1e-8);
      assert.ok(top*topWidth/100<=w-16+1e-8);
      assert.ok(bottom*bottomWidth/100<=w+1e-8);
    }
  }
}
assert.match(css,/--studio-hero-bottom-font: min\(8cqw, calc\(\(var\(--studio-hero-height\) - 16px\) \/ 2.25\)\)/);
assert.match(css,/--studio-hero-bottom-font: min\(14.4cqw, calc\(\(var\(--studio-hero-height\) - 32px\) \/ 3.25\)\)/);
const ctaStyle=css.match(/\.studioCta\s*\{([^}]+)\}/)[1];
assert.match(ctaStyle,/position: fixed;\s*bottom: 0;\s*left: 0;\s*width: 100%;\s*height: 64px;/);
assert.match(ctaStyle,/justify-content: space-between;/);
assert.match(ctaStyle,/background: var\(--theme-foreground\);/);
assert.match(ctaStyle,/color: var\(--theme-background\);/);
assert.match(ctaStyle,/text-align: left;/);
assert.match(jsx,/desktopPreview && mode === "slam" && hudHidden && !appearanceOpen && \(\s*<a className=\{styles.studioCta\} data-vayn-cursor-solid="" href="\/"[^>]*>/);
assert.match(jsx,/>Want a fluffy friendly buddy to interact with\?<\/span>/);
assert.doesNotMatch(jsx,/Want a fluffy friendly AI buddy|studioCtaButton/);
const home=readFileSync(new URL("../../home-page.js",import.meta.url),"utf8");
const arrowPath=home.match(/<svg className=\{styles.submitArrow\}[^>]*>\s*(<path [^>]+\/>)/)?.[1];
assert.ok(arrowPath&&jsx.includes(arrowPath));
assert.match(preview,/setProperty\("--studio-hero-shadow-y",studioLaunchShadowY\(camera,h\)/);
console.log("PASS Figma signature asset, opposite-edge top, responsive one/two bottom rows, min 16px gaps, 25% top hierarchy, full-viewport center, shadow clearance and bottom CTA");
