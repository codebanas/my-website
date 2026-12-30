import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {STUDIO_COMPOSER_MS,composerPresentation,studioComposerFont} from "../ar-studio-composer.mjs";
const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
test("avatar starts full-size, spins two revolutions and vanishes on the exact heading deadline",()=>{
 const state={from:0,to:1,start:100};
 assert.deepEqual(composerPresentation(state,100),{progress:0,scale:1,rotation:0,done:false});
 const mid=composerPresentation(state,100+STUDIO_COMPOSER_MS/2);
 assert.equal(mid.scale,.5);assert.equal(mid.rotation,Math.PI*2);
 const end=composerPresentation(state,100+STUDIO_COMPOSER_MS);
 assert.equal(end.scale,0);assert.equal(end.rotation,Math.PI*4);assert.equal(end.done,true);
});
test("reverse resumes from the visible progress; reduced motion completes immediately",()=>{
 const midway=composerPresentation({from:0,to:1,start:0},140);
 assert.equal(composerPresentation({from:midway.progress,to:0,start:140},140).scale,midway.scale);
 assert.equal(composerPresentation({from:1,to:0,start:140},420).scale,1);
 assert.equal(composerPresentation({from:0,to:1,start:140,reduced:true},140).scale,0);
});
test("single-row headings share a four-grid size and fit phone widths",()=>{
 const measure=(t,n)=>t.length*n*.6;
 for(const w of [288,343,390,768,1600]){
  const font=studioComposerFont(w, w<768?64:160,measure);
  assert.equal(font%4,0);
  assert.ok(measure("I'M READY",font)<=w);
  assert.ok(measure("TYPING...",font)<=w);
 }
});
test("original composer is embedded with no duplicate nav and matched mobile gutters",()=>{
 const harness=read("../ar-harness.js"),home=read("../../home-page.js"),css=read("../../command.module.css");
 assert.match(harness,/<HomePage studio studioActive=\{composerOpen\}/);
 assert.match(harness,/composerPresentation\(composerMotionRef.current,now\)/);
 assert.match(harness,/presentation.add\(heading\)/);
 assert.match(harness,/if\(composerGateRef.current\)return/);
 assert.match(home,/\{!studio && <Navigation/);
 assert.match(home,/onStudioState\?\.\(\{ typing: studioActive && commandFocused && commandTyping/);
 assert.match(css,/\.dock\[data-studio="true"\] \{[\s\S]*?width: calc\(100% - 32px\)/);
});
