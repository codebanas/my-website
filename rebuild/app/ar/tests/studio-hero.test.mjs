import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "three";
import {gridHeroFontSize,gridHeroWordGap,layoutGridHero,fitGridHeroPair,fitStudioHeroTypography,HERO_ARROW_HEAD_ASPECT,heroRowOffset,heroFirstGap,heroBaselineInset,fitStyleHeroTypography,STYLE_HERO_ROWS,studioHeadingFrames,nextStylePattern} from "../ar-studio-hero.mjs";
import {createDesktopEnvironment,createDesktopInteractionCamera,fitDesktopPreviewCamera,studioLaunchShadowY} from "../ar-desktop-preview.mjs";

const source = name => readFileSync(new URL("../"+name, import.meta.url),"utf8");
const jsx = source("ar-harness.js"), css = source("ar.module.css"), preview = source("ar-desktop-preview.mjs");
const hero = jsx.match(/function StudioHero\([\s\S]*?export default function ArHarness/)?.[0];
assert.ok(hero);
assert.match(jsx,/\{desktopPreview && <StudioHero musicState=\{musicState\} overlayBoundsRef=\{overlayBoundsRef\}/);
assert.match(jsx,/<span className=\{styles.studioHello\} data-hero-word>HELLO,/);
assert.match(hero,/studioHeroGreeting.*<StudioHello capRef=\{topCapRef\} \/>.*I&apos;M.*studioHeroArrow/);
assert.doesNotMatch(hero,/studioSignatureOverlay/);
assert.match(hero,/<span className=\{styles.studioHeroBottomLine\}><span data-hero-word>VAYN<span ref=\{firstCapRef\}[^>]*\/><\/span>\{" "\}<span data-hero-word>NICE<\/span>/);
assert.match(hero,/<span data-hero-word>TO<\/span>\{" "\}<span data-hero-word>MEET<\/span>\{" "\}<span data-hero-word>YOU<span ref=\{musicCapRef\}/);
assert.match(hero,/\{token.text\}/);
assert.doesNotMatch(jsx,/musicButtonRef|musicOverlapRef|studioMusicGlyph|data-replaced|studioMusicButton/);
assert.doesNotMatch(css,/studioMusicButton|studioMusicGlyph/);
assert.match(jsx,/function toggleStudioMusic\(event\)/,"music logic retained for future control");
assert.match(hero,/aria-label=\{styleMode\?"TAP ME TO SEE DIFFERENT STYLES":"HELLO, I'M VAYN NICE TO MEET YOU"\}/);
assert.match(hero,/fitStudioHeroTypography\(width,height,topAt100,bottomAt100,compact\?2:1,capRatio,metrics.stem\)/);
assert.match(hero,/matchMedia\("\(max-width: 767px\)"\)/);
assert.match(hero,/document.fonts\?\.ready\?\.then\(fit\)/);
const heroStyle = css.match(/\.studioHero\s*\{([^}]+)\}/)[1];
const titleStyle = css.match(/\.studioHeroTitle\s*\{([^}]+)\}/)[1];
assert.match(heroStyle,/position: fixed;\s*inset: var\(--vayn-motion-inset\) 0 0;\s*z-index: 0;/);
assert.match(heroStyle,/place-items: center stretch;/);
assert.match(heroStyle,/padding-inline: max\(var\(--studio-inline-gutter\), env\(safe-area-inset-left, 0px\)\) max\(var\(--studio-inline-gutter\), env\(safe-area-inset-right, 0px\)\)/);
assert.match(heroStyle,/--studio-hero-height: max\(36px, calc\(\(var\(--studio-hero-shadow-y, 76dvh\) - var\(--studio-center-y\) - 24px\) \* 2\)\)/);
assert.match(titleStyle,/margin: 0;/);
assert.doesNotMatch(css,/--studio-original-font|--studio-hero-top:|96px\)/);
assert.match(titleStyle,/flex-direction: column;/);
assert.match(titleStyle,/justify-content: center;/);
assert.match(css,/\.studioHeroTop\s*\{[^}]*width: 100%;[^}]*justify-content: space-between;/);
assert.doesNotMatch(hero,/gapStars|signature-asterisk|studioSignature/);
assert.match(css,/\.studioHeroArrowHead\s*\{[^}]*stroke-width: var\(--studio-arrow-viewbox-stroke\)/);
const arrow=readFileSync(new URL("../../../public/vayn/hero-arrow-head.svg",import.meta.url),"utf8");
assert.match(arrow,/width="70" height="128"/);
assert.match(arrow,/stroke-width="12"/);
assert.ok(hero.includes(arrow.match(/d="(M6 0[^"]+)"/)[1]),"exact Figma curve retained");
assert.match(css,/\.studioHeroBottomLine\s*\{\s*display: contents;/);
assert.match(css,/@media \(max-width: 767px\)\s*\{[\s\S]*?\.studioHeroBottomLine\s*\{\s*display: flex;/);
assert.match(css,/\.studioHeroBottom\s*\{[^}]*width: 100%;[^}]*justify-content: space-between;/);
assert.doesNotMatch(css,/\.studioHeroCenter/);
assert.match(titleStyle,/text-align: left;/);
assert.match(titleStyle,/height: var\(--studio-hero-height\)/);
assert.match(heroStyle,/pointer-events: none;/);
assert.match(titleStyle,/gap: 0;/);
assert.match(titleStyle,/color: var\(--color-text\);/);
assert.match(titleStyle,/font-family: var\(--font-geist-sans\)/);
assert.match(heroStyle,/100dvh - var\(--vayn-motion-inset\)/);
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
for(const [w,h] of [[1920,910],[1440,900],[1024,768],[768,1024],[767,1024],[390,844],[320,568],[844,390]]){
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
  assert.ok(sizes.font>0&&sizes.stroke>0);
  assert.ok(sizes.font*(rows+1)+16*rows<=blockHeight+1e-8);
  assert.ok(sizes.greeting+sizes.arrowWidth+16<=width+1e-8);
  assert.ok(sizes.arrowWidth>=sizes.arrowHeight*HERO_ARROW_HEAD_ASPECT);
  assert.equal(sizes.arrowHeight,sizes.font*.73);
  assert.equal(sizes.stroke,sizes.font*.12);
  if(rows===1)assert.equal(sizes.arrowWidth,sizes.greeting);
  else assert.ok(Math.abs(width-sizes.greeting-sizes.arrowWidth-16)<1e-8);
  assert.ok(sizes.font*bottomAt100/100<=width+1e-8);
}
// Cover width-limited phones, height-limited landscape, and broad font metrics.
for(let w=240;w<=2560;w+=40){
  for(const availableHeight of [36,48,72,100,150,250,450,750]){
    for(const topWidth of [425,475,560]){
      const rows=w+48<=767?2:1;
      const bottomWidth=rows===2?590:1120;
      for(const ratio of [.65,.73,.8]){
        const {font,stroke,arrowHeight,arrowWidth,greeting}=fitStudioHeroTypography(w,availableHeight,topWidth,bottomWidth,rows,ratio);
        assert.equal(arrowHeight,font*ratio);
        assert.equal(stroke,font*.12);
        assert.ok(font*(rows+1)+16*rows<=availableHeight+1e-8);
        assert.ok(greeting+arrowWidth+16<=w+1e-8);
        assert.ok(arrowWidth>=arrowHeight*HERO_ARROW_HEAD_ASPECT-1e-8);
        if(rows===1)assert.equal(arrowWidth,greeting);
        else assert.ok(Math.abs(w-greeting-arrowWidth-16)<1e-8);
        assert.ok(font*bottomWidth/100<=w+1e-8);
      }
    }
  }
}
assert.ok((css.match(/font-size: var\(--studio-hero-font\)/g)||[]).length===3);
assert.match(css,/height: var\(--studio-arrow-stroke\)/);
assert.match(css,/\.studioHeroArrow\s*\{[^}]*width: var\(--studio-greeting-width\);[^}]*height: var\(--studio-arrow-height\);/);
assert.match(css,/@media \(max-width: 767px\)\s*\{\s*\.studioHeroArrow\s*\{\s*flex: 1 1 0;\s*width: auto;/);
assert.match(css,/\.studioHeroTop\s*\{[^}]*align-items: baseline;[^}]*gap: 16px;/);
assert.match(hero,/greetingRef.current\?\.getBoundingClientRect\(\).width/);
assert.match(hero,/topCapRef.current\?\.getBoundingClientRect\(\).height/);
assert.doesNotMatch(css,/\.studioCta\b/);
assert.doesNotMatch(jsx,/studioCta|Want a fluffy friendly/);
const navCss=readFileSync(new URL("../../navigation.module.css",import.meta.url),"utf8");
assert.match(navCss,/\.header\[data-placement="bottom"\]\s*\{\s*inset: auto 0 0;/);
assert.match(navCss,/\.header\[data-placement="bottom"\]::before\s*\{[^}]*inset: -28px 0 0 0;[^}]*linear-gradient\(\s*to top,/);
assert.match(navCss,/\.header\[data-placement="bottom"\] \.nav\s*\{[^}]*padding: var\(--nav-padding-bottom\)/);
assert.match(preview,/setProperty\("--studio-hero-shadow-y",studioLaunchShadowY\(camera,h\)/);
// The previous natural gap may include font leading, and the new margin
// must be stable across repeated measurements/resizing.
for(const natural of [8,28,72,120])for(const previous of [-22,0,16]){
 for(const target of [16,heroFirstGap(26)]){
  const offset=heroRowOffset(natural+previous,previous,target);
  assert.equal(natural+offset,target);
  assert.equal(heroRowOffset(natural+offset,offset,target),offset);
 }
}
assert.equal(heroFirstGap(0),16);
assert.equal(heroFirstGap(26),30);
assert.match(hero,/measureHeroFont\(title\)/);
assert.match(hero,/heroRowOffset\(first.top-top.bottom,priorFirst,heroFirstGap/);
assert.match(hero,/heroRowOffset\(last.top-first.bottom,priorNext,16\)/);
assert.match(css,/margin-top: var\(--studio-first-offset\)/);
assert.match(css,/margin-top: var\(--studio-next-offset\)/);
console.log("PASS tight letter row gaps, measured stem stroke, cap-height Figma arrow, equal desktop width, 16px mobile gap, equal responsive font, full-viewport center, shadow clearance and navigation");

// Alternative headline uses one common font and expands only above the
// original bottom edge: the rail measurement always remains the normal title.
const widths={"TAP ME":335,"TO SEE DIFFERENT STYLES":1250,"TO SEE":340,"DIFFERENT STYLES":865,"DIFFERENT":510,"STYLES":340};
for(const [w,base,available,compact] of [[1872,440,640,false],[720,300,450,true],[342,250,520,true],[272,130,310,true],[796,170,260,false]]){
 const r=fitStyleHeroTypography(w,base,available,widths,compact);
 assert.ok(r.font>0);
 assert.equal(r.rows.join(" "),"TAP ME TO SEE DIFFERENT STYLES");
 assert.ok(r.height<=(r.rows.length>3?available:base)+1e-6);
 for(const row of r.rows.slice(1))assert.ok(widths[row]*r.font/100<=w+1e-6);
 const arrow=compact?w-r.greeting-16:r.greeting;
 assert.ok(arrow>=r.arrowHeight*HERO_ARROW_HEAD_ASPECT-1e-6);
 assert.ok(r.greeting+arrow+16<=w+1e-6);
 assert.equal(r.stroke,r.font*.12);
}
const expanded=fitStyleHeroTypography(342,250,520,widths,true);
assert.equal(expanded.rows,STYLE_HERO_ROWS.narrow);
assert.match(css,/\.studioStyleHeading \{[^}]*inset: auto 0 var\(--studio-style-bottom, 0px\);/);
assert.match(hero,/overlayBoundsRef.current.heroBottom=bounds.bottom/);
const frames=studioHeadingFrames("HELLO","TAP ME",()=>0);
assert.equal(frames[0].text,"HELLO");
assert.equal(frames[1].text,"AAAAA");
assert.equal(frames.filter(frame=>!frame.next).at(-1).text,"");
assert.deepEqual(frames.at(-1),{text:"TAP ME",next:true});
assert.match(hero,/requestAnimationFrame\(tick\)/);
assert.match(hero,/prefers-reduced-motion: reduce/);
for(const current of ["linear","stripes","plaid"])for(const rand of [0,.99])assert.notEqual(nextStylePattern(current,()=>rand),current);
assert.match(jsx,/styleMode=\{appearanceOpen\}/);
assert.match(jsx,/settingsOpenRef.current\&\&!musicActiveRef.current/);
assert.match(jsx,/event.type==="pointerup"[^\n]*getRobotRegionAt[^\n]*randomizeStyle\(\)/);
assert.match(jsx,/changeAppearance\(\{\.\.\.current,colorA:pickerColor\(randomColors.colorA\),colorB:pickerColor\(randomColors.colorB\),gradientStyle:nextStylePattern\(current.gradientStyle\)\},\{transition:true\}\)/);
console.log("PASS style heading pinned to original base, responsive arrow and expanded rows, typebox scramble sequence, non-repeating style taps");

const picker=source("ar-color-picker.jsx");
assert.match(picker,/revision.current===styleRevision/);
assert.match(picker,/const next=toDrafts\(value\);draftRef.current=next;setDraft\(next\)/);
assert.match(jsx,/pickerProps=\{desktopPreview && mode === "slam" \? \{\s*styleRevision,value:appearanceSettings/);
assert.match(jsx,/if\(press&&press.id===event.pointerId&&Math.hypot\(event.clientX-press.x,event.clientY-press.y\)>=12\)styleTapRef.current=null/);

// The reference is the visible original baseline, not the surrounding
// title box. Exercise both directions, repeated fitting, and row growth.
for(const originalBaseline of [423,785.375,310.5]){
  for(const currentInset of [-40,0,60]){
    for(const alternateBaseline of [originalBaseline-85,originalBaseline+70,originalBaseline]){
      const corrected=heroBaselineInset(currentInset,alternateBaseline,originalBaseline);
      const paintedAfter=alternateBaseline-(corrected-currentInset);
      assert.ok(Math.abs(paintedAfter-originalBaseline)<1e-8);
      assert.equal(heroBaselineInset(corrected,paintedAfter,originalBaseline),corrected);
    }
  }
}
for(const [w,base,available,compact] of [[1872,440,640,false],[720,300,450,true],[342,250,520,true],[272,130,310,true],[796,170,260,false]]){
  const firstGap=compact?22:30,nextGap=16;
  const r=fitStyleHeroTypography(w,base,available,widths,compact,.73,.12,firstGap,nextGap);
  assert.ok(r.font>0);
  const gaps=firstGap+(r.rows.length-2)*nextGap;
  assert.ok(Math.abs(r.height-(r.font*(1+(r.rows.length-1)*.73)+gaps))<1e-8);
  assert.ok(r.height<=(r.rows.length>3?available:base)+1e-6);
  // Correct each measured gap independently of line-box leading and font size.
  for(let i=0;i<r.rows.length-1;i++){
    const target=i===0?firstGap:nextGap,previous=-17,actual=11+i*3;
    const corrected=heroRowOffset(actual,previous,target);
    assert.equal(actual+corrected-previous,target);
  }
}
assert.match(hero,/originalLast=musicCapRef.current\?\.getBoundingClientRect\(\)/);
assert.match(hero,/firstGap=Math.max\(0,originalFirst.top-originalTop.bottom\)/);
assert.match(hero,/nextGap=compact\?Math.max\(0,originalLast.top-originalFirst.bottom\):16/);
assert.match(hero,/heroBaselineInset\(priorInset,measuredStyleBaseline,originalLast.bottom\)/);
assert.match(hero,/heading.style.setProperty\("--studio-style-bottom",correctedInset\+"px"\)/);
assert.match(hero,/data-style-cap/);
assert.match(hero,/\},\[gridLayout,touchHints\]\);/);
console.log("PASS exact visible baseline, equal measured cap gaps, and upward-only expansion without changing the walk rail");

// The visible hero uses only 4px sizes; wrap before shrinking.
assert.equal(gridHeroFontSize(390),64);
assert.equal(gridHeroFontSize(1920),160);
assert.equal(gridHeroFontSize(1440),160);
assert.equal(gridHeroFontSize(1024),100);
for(let w=320;w<=2400;w+=4)assert.equal(gridHeroFontSize(w)%4,0);
const measure=(word,font)=>word.length*font*.53;
for(const [w,h] of [[1920,600],[1440,600],[1024,450],[768,450],[390,480],[320,320],[844,180]]){
 const pair=fitGridHeroPair(w-48,w,h,measure,.73,.15,24,16);
 assert.ok(pair);
 assert.equal(pair.normal.font,pair.style.font);
 assert.equal(pair.normal.font%4,0);
 for(const layout of [pair.normal,pair.style]){
  assert.ok(layout.height<=h);
  assert.ok(layout.rows.every(row=>row.length>0));
  const width=row=>row.reduce((sum,word)=>sum+measure(word.text,layout.font),0)+gridHeroWordGap(layout.font)*(row.length-1);
  assert.ok(width(layout.rows[0])+16+layout.arrowWidth<=w-48+.001);
  assert.ok(layout.rows.slice(1).every(row=>width(row)<=w-48));
  assert.ok(layout.arrowWidth>=layout.font*.73*HERO_ARROW_HEAD_ASPECT-.001);
 }
 if(w===390||w===1920)assert.equal(pair.normal.font,gridHeroFontSize(w));
}
const wrapped=layoutGridHero(250,64,["TAP ME","DIFFERENT STYLES"],measure,.73,true);
assert.ok(wrapped.rows.flat().some(t=>t.hyphen));
assert.equal(wrapped.rows.flat().map(t=>t.text.replace(/-$/,"")).join(""),"TAPMEDIFFERENTSTYLES");
assert.match(hero,/data-fixed-heading/);
assert.match(hero,/fitGridHeroPair\(width,window.innerWidth/);
console.log("PASS discrete 4px sizes, whole-word wrapping, hyphenation, shared baseline and arrow fit");
