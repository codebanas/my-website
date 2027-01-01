import assert from "node:assert/strict";
import {test} from "node:test";
import {createPillGeometry,PILL_TRACK_WIDTH,PILL_THUMB_SIZE,PILL_THUMB_GAP,PILL_WIDTH,PILL_HEIGHT,studioContentFrame,isLargeStudioFrame,isCompactStudioFrame,COMPACT_STUDIO_CTA_GAP,COMPACT_STUDIO_CTA_DROP,LARGE_STUDIO_CTA_DROP,LARGE_STUDIO_VAYN_SCALE} from "../ar-studio-layout.mjs";
import {hueColor} from "../ar-color-picker.mjs";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("both curved tracks are continuous, left-right and invertible",()=>{
  const geometry=createPillGeometry();
  assert.deepEqual([PILL_WIDTH,PILL_HEIGHT],[224,56]);
  for(const half of ["hue","light"]){
    assert.ok(geometry.tracks[half].startsWith("M4 28"));
    for(let i=0;i<=1000;i++){
      const point=geometry.point(i/1000,half);
      assert.ok(Math.abs(geometry.ratio(point.x,point.y,half)-i/1000)<1e-8);
      assert.ok(point.x>=4&&point.x<=220);
      assert.ok(half==="hue"?point.y<=28:point.y>=28);
    }
    assert.deepEqual(geometry.point(0,half),{x:4,y:28});
    const end=geometry.point(1,half);assert.ok(Math.abs(end.x-220)<1e-8&&Math.abs(end.y-28)<1e-8);
  }
  assert.equal(hueColor(120,100),"#ffffff");
  assert.equal(hueColor(120,0),"#000000");
});
test("raised launch frame fits between actual terms and reserved picker at phone, tablet and desktop sizes",()=>{
  for(const [height,top,bottom,requested] of [[844,84,610,304],[672,84,440,304],[608,84,376,304],[1024,64,800,540],[900,64,660,477],[390,64,204,206],[1440,64,1200,763]]){
    const {center,target}=studioContentFrame(height,top,bottom,requested);
    assert.ok(center<height/2);
    assert.ok(center-target/2>=top-1e-8&&center+target/2<=bottom+1e-8);
    assert.ok(target<=requested&&target>0);
  }
});
test("keeps label, both hue thumbs, full white-black lower track, preview and commit controls",()=>{
  const jsx=read("ar-color-picker.jsx"),css=read("ar-color-picker.module.css"),harness=read("ar-harness.js"),stage=read("ar-desktop-preview.mjs"),style=read("ar.module.css");
  assert.match(jsx,/>GET BANAS<\/button>/);
  assert.match(jsx,/\["colorA","colorB"\]\.map/);
  assert.match(jsx,/ratio=\{1-activeDraft.l\/100\}/);
  assert.match(jsx,/setPointerCapture/);
  assert.match(jsx,/onPointerCancel=\{end\} onLostPointerCapture=/);
  assert.match(jsx,/aria-label="Save colors"/);
  assert.match(jsx,/aria-label="Close color picker"/);
  assert.doesNotMatch(css,/mix-blend-mode:\s*difference/);
  assert.match(css,/width: var\(--thumb-size, 20px\); height: var\(--thumb-size, 20px\)/);
  assert.match(css,/border: 2px solid var\(--color-text\)/);
  assert.match(css,/background: var\(--thumb-color\)/);
  assert.match(jsx,/geometry.thumbStyle\(ratio,half\)/);
  assert.match(css,/height: 56px/);
  assert.match(harness,/data-studio-legal/);
  assert.match(harness,/data-studio-cta-reserve/);
  assert.match(stage,/studioContentFrame\(h,layout.top,layout.bottom,sideTarget,layout.large\?\?isLargeStudioFrame\(w,h\),layout.compactBalance\?\?isCompactStudioFrame\(w,h\)\)/);
  assert.match(style,/--studio-cta-gap: 80px/);
  assert.match(style,/var\(--studio-center-y\) - 24px/);
});

test("solid 20px thumbs keep an exact 8px outer gap across responsive scales and all arcs",()=>{
  assert.equal(PILL_THUMB_SIZE,20);
  assert.equal(PILL_THUMB_GAP,8);
  for(const [width,height] of [[224,56],[224,48],[216,56],[192,48],[176,56]]){
    const geometry=createPillGeometry(width,height);
    for(const half of ["hue","light"]){
      for(let i=0;i<=1000;i++){
        const ratio=i/1000,p=geometry.point(ratio,half),anchor=geometry.anchor(ratio,half);
        const style=geometry.thumbStyle(ratio,half);
        const x=parseFloat(style.left),y=parseFloat(style.top);
        const gap=Math.hypot(x-p.x,y-p.y)-PILL_TRACK_WIDTH/2-PILL_THUMB_SIZE/2;
        assert.ok(Math.abs(gap-8)<1e-7);
        assert.ok(Math.abs(Math.hypot(anchor.nx,anchor.ny)-1)<1e-8);
        assert.ok(Math.abs(geometry.ratio(x,y,half)-ratio)<1e-8);
        assert.ok(x-10>=-28&&x+10<=width+28);
        assert.ok(y-10>=-28&&y+10<=height+28);
      }
    }
  }
});
test("CTA keeps exact original size, fixed raised position, and reserved thumb room in both states",()=>{
  const css=read("ar-color-picker.module.css"),studio=read("ar.module.css");
  assert.match(css,/width: min\(224px,/);assert.match(css,/height: 56px/);
  assert.match(css,/max-height: 480px[\s\S]*height: 48px/);
  assert.match(studio,/--studio-cta-gap: 80px;\s*--studio-cta-reserve: 84px/);
  assert.match(studio,/--studio-cta-gap: 48px; --studio-cta-reserve: 76px/);
  assert.ok(48-6-28>=12);
  assert.doesNotMatch(css,/data-color-picker-open[^}]*height/);
});

test("desktop group lifts 36px while retaining the previous smaller Vayn scale",()=>{
  const css=read("ar.module.css"),stage=read("ar-stage-boundary.mjs"),preview=read("ar-desktop-preview.mjs");
  assert.equal(LARGE_STUDIO_CTA_DROP,12);
  assert.equal(LARGE_STUDIO_VAYN_SCALE,.88);
  assert.match(css, /@media \(min-width: 1024px\) and \(min-height: 481px\) \{\s*\.shell \{ --studio-cta-gap: 100px;/);
  assert.match(stage,/VAYN_SIDE_PADDING=24/);
  assert.match(stage,/HERO_WALK_GAP=16,HERO_WALK_DEPTH=32/);
  assert.match(preview,/heroWalkDepthRails\(layoutCamera,height,bottom\)/);
  for(const [w,h,top,oldBottom,requested] of [
    [1024,600,64,326,318],[1280,720,64,446,382],[1440,900,64,626,477],
    [1920,936,64,662,496],[2560,1440,64,1166,764],[1024,1600,64,1326,540],
    [1024,481,64,207,255],[1440,900,128,626,477]
  ]){
    assert.ok(isLargeStudioFrame(w,h));
    const old=studioContentFrame(h,top,oldBottom,requested);
    const previousTarget=old.target*.88;
    const previousCenter=old.center+48+(old.target-previousTarget)/2;
    const next=studioContentFrame(h,top,oldBottom+12,requested,true);
    assert.ok(Math.abs(next.target-previousTarget)<1e-8);
    assert.ok(Math.abs(next.center-(previousCenter-36))<1e-8);
    assert.ok(Math.abs(next.target-old.target*.88)<1e-8);
    assert.ok(Math.abs((next.center+next.target/2)-(old.center+old.target/2)-12)<1e-8);
    assert.ok(next.center>old.center);
    assert.ok(next.center-next.target/2>old.center-old.target/2);
    assert.ok(next.center+next.target/2<=oldBottom+12+1e-8);
  }
  for(const [w,h] of [[390,844],[768,1024],[1023,900],[1280,480]]){
    assert.equal(isLargeStudioFrame(w,h),false);
    assert.deepEqual(studioContentFrame(h,64,h-200,304,isLargeStudioFrame(w,h)),studioContentFrame(h,64,h-200,304));
  }
});

test("compact studio balances rim gaps with 28px thumb reserve, unchanged scale and safe terms",()=>{
  assert.equal(COMPACT_STUDIO_CTA_GAP,80);
  assert.equal(COMPACT_STUDIO_CTA_DROP,32);
  const rimGap=COMPACT_STUDIO_CTA_GAP-6;
  assert.equal(rimGap-28,46);
  for(const [w,h,top,oldBottom,requested] of [[426,792,84,522,332],[390,844,84,610,304],[375,672,84,440,292],[768,1024,64,800,540],[320,568,148,296,250],[390,510,148,220,250]]){
    assert.ok(isCompactStudioFrame(w,h));
    const previous=studioContentFrame(h,top,oldBottom,requested);
    const bottom=oldBottom+COMPACT_STUDIO_CTA_DROP;
    const result=studioContentFrame(h,top,bottom,requested,false,true);
    assert.equal(result.target,previous.target);
    assert.ok(result.center-result.target/2>=top-1e-8);
    assert.ok(result.center+result.target/2<=bottom+1e-8);
    assert.ok(Math.abs(bottom+52-(result.center+result.target/2)-rimGap)<1e-8);
  }
  assert.equal(isCompactStudioFrame(1024,900),false);
  assert.equal(isCompactStudioFrame(844,390),false);
});
