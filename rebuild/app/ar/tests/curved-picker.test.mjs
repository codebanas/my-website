import assert from "node:assert/strict";
import {test} from "node:test";
import {pillPoint,pillRatio,pillThumbAnchor,pillThumbStyle,PILL_TRACKS,PILL_TRACK_WIDTH,PILL_THUMB_SIZE,PILL_THUMB_GAP,PILL_WIDTH,PILL_HEIGHT,studioContentFrame} from "../ar-studio-layout.mjs";
import {hueColor} from "../ar-color-picker.mjs";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("both curved tracks are continuous, left-right and invertible",()=>{
  for(const half of ["hue","light"]){
    assert.ok(PILL_TRACKS[half].startsWith("M12 48"));
    for(let i=0;i<=1000;i++){
      const point=pillPoint(i/1000,half);
      assert.ok(Math.abs(pillRatio(point.x,point.y,half)-i/1000)<1e-8);
      assert.ok(point.x>=12&&point.x<=268);
      assert.ok(half==="hue"?point.y<=48:point.y>=48);
    }
    assert.deepEqual(pillPoint(0,half),{x:12,y:48});
    const end=pillPoint(1,half);assert.ok(Math.abs(end.x-268)<1e-8&&Math.abs(end.y-48)<1e-8);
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
  assert.match(jsx,/>GET VAYN<\/a>/);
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
  assert.match(jsx,/pillThumbStyle\(ratio,half\)/);
  assert.match(css,/aspect-ratio: 280 \/ 96/);
  assert.match(harness,/data-studio-legal/);
  assert.match(harness,/data-studio-cta-reserve/);
  assert.match(stage,/studioContentFrame\(h,layout.top,layout.bottom,sideTarget\)/);
  assert.match(style,/--studio-cta-gap: 64px/);
  assert.match(style,/var\(--studio-center-y\) - 24px/);
});

test("solid 20px thumbs keep an exact 8px outer gap across responsive scales and all arcs",()=>{
  assert.equal(PILL_THUMB_SIZE,20);
  assert.equal(PILL_THUMB_GAP,8);
  for(const scale of [1,.95,.8,.65]){
    for(const half of ["hue","light"]){
      for(let i=0;i<=1000;i++){
        const ratio=i/1000,p=pillPoint(ratio,half),anchor=pillThumbAnchor(ratio,half);
        const style=pillThumbStyle(ratio,half);
        const pixel=(css,size)=>{
          const m=css.match(/^calc\(([-+\d.e]+)% ([+-]) ([-+\d.e]+)px\)$/);
          assert.ok(m,css);return Number(m[1])*size*scale/100+(m[2]==="-"?-1:1)*Number(m[3]);
        };
        const x=pixel(style.left,PILL_WIDTH),y=pixel(style.top,PILL_HEIGHT);
        const gap=Math.hypot(x-p.x*scale,y-p.y*scale)-PILL_TRACK_WIDTH*scale/2-PILL_THUMB_SIZE/2;
        assert.ok(Math.abs(gap-8)<1e-7);
        assert.ok(Math.abs(Math.hypot(anchor.nx,anchor.ny)-1)<1e-8);
        assert.ok(Math.abs(pillRatio(x/scale,y/scale,half)-ratio)<1e-8);
        assert.ok(x-10>=-24&&x+10<=PILL_WIDTH*scale+24);
      }
    }
  }
});
