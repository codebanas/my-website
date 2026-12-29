import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "three";
import {fitStudioHeroTypography,fitHeroGapStars} from "../ar-studio-hero.mjs";
import {createDesktopEnvironment,createDesktopInteractionCamera,fitDesktopPreviewCamera,studioLaunchShadowY} from "../ar-desktop-preview.mjs";

const source = name => readFileSync(new URL("../"+name, import.meta.url),"utf8");
const jsx = source("ar-harness.js"), css = source("ar.module.css"), preview = source("ar-desktop-preview.mjs");
const hero = jsx.match(/function StudioHero\([\s\S]*?export default function ArHarness/)?.[0];
assert.ok(hero);
assert.match(jsx,/\{desktopPreview && <StudioHero musicState=\{musicState\} onMusicToggle=\{toggleStudioMusic\}/);
assert.match(jsx,/<span className=\{styles.studioHello\} data-hero-word>HELLO,/);
assert.match(hero,/<span className=\{styles.studioHeroTop\} data-hero-top><StudioHello capRef=\{topCapRef\} \/><span data-hero-word>I&apos;M<\/span>/);
assert.doesNotMatch(hero,/studioSignatureOverlay/);
assert.match(hero,/<span className=\{styles.studioHeroBottomLine\}><span data-hero-word>VAYN<\/span>\{" "\}<span data-hero-word>NICE<\/span>/);
assert.match(hero,/<span data-hero-word>TO<\/span>\{" "\}<span data-hero-word>MEET<\/span>\{" "\}<span data-hero-word>Y<span className=\{styles.studioMusicGlyph\}/);
assert.match(hero,/ref=\{musicGlyphRef\}>O<\/span>/);
assert.match(hero,/<button ref=\{musicButtonRef\} type="button" className=\{styles.studioMusicButton\}/);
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
assert.match(css,/\.studioSignature\s*\{[^}]*width: 100%;[^}]*height: 100%;[^}]*object-fit: contain;[^}]*filter: brightness\(0\) invert\(.980392\)/);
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
assert.doesNotMatch(css,/\.studioCta\b/);
assert.doesNotMatch(jsx,/studioCta|Want a fluffy friendly/);
const navCss=readFileSync(new URL("../../navigation.module.css",import.meta.url),"utf8");
assert.match(navCss,/\.header\[data-placement="bottom"\]\s*\{\s*inset: auto 0 0;/);
assert.match(navCss,/\.header\[data-placement="bottom"\]::before\s*\{[^}]*inset: -28px 0 0 0;[^}]*linear-gradient\(\s*to top,/);
assert.match(navCss,/\.header\[data-placement="bottom"\] \.nav\s*\{[^}]*padding: var\(--nav-padding-bottom\)/);
assert.match(preview,/setProperty\("--studio-hero-shadow-y",studioLaunchShadowY\(camera,h\)/);
console.log("PASS Figma signature asset, opposite-edge top, responsive one/two bottom rows, min 16px gaps, 25% top hierarchy, full-viewport center, shadow clearance and bottom-docked nav");
assert.match(css,/rotate\(calc\(var\(--signature-angle, 0deg\) - 360deg\)\)/);
assert.match(hero,/fitHeroGapStars\(words,referenceCap.height,capY\)/);
assert.match(hero,/18\+\(index%5\)\*2/);
for(const size of [16,32,64,120,240]){
  const d=size*1.06;
  assert.deepEqual(fitHeroGapStars([{right:0},{left:d+31}],size,10),[]);
  for(const gap of [d+32,d*3+100,d*5+96]){
    const stars=fitHeroGapStars([{right:20},{left:20+gap}],size,10);
    assert.ok(stars.length>0);
    let prior=20;
    for(const star of stars){assert.equal(star.size,size);assert.ok(star.x-d/2-prior>=16-1e-8);prior=star.x+d/2;}
    assert.ok(20+gap-prior>=16-1e-8);
  }
}
console.log("PASS gap fillers reserve 16px around cap-height, counterclockwise signature");
