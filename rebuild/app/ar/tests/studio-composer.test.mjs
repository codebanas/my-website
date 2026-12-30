import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {STUDIO_COMPOSER_MS,FUR_POP_AT,FUR_POP_COUNT,composerPresentation,furPopParticle,studioComposerFont} from "../ar-studio-composer.mjs";
const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
test("avatar swells slightly then pops instantly and the fur ends on the heading deadline",()=>{
 const state={from:0,to:1,start:100};
 const start=composerPresentation(state,100);
 assert.equal(start.visible,true);assert.equal(start.swell,1);assert.equal(start.particles,false);
 const before=composerPresentation(state,100+STUDIO_COMPOSER_MS*FUR_POP_AT*.9);
 assert.equal(before.visible,true);assert.ok(before.swell>1&&before.swell<1.09);
 const pop=composerPresentation(state,100+STUDIO_COMPOSER_MS*(FUR_POP_AT+.001));
 assert.equal(pop.visible,false);assert.equal(pop.particles,true);assert.equal(pop.swell,1);
 const end=composerPresentation(state,100+STUDIO_COMPOSER_MS);
 assert.equal(end.visible,false);assert.equal(end.particles,false);assert.equal(end.done,true);
});
test("reverse gathers the same fur then restores avatar and reduced motion skips the burst",()=>{
 const midway=composerPresentation({from:0,to:1,start:0},140);
 assert.equal(composerPresentation({from:midway.progress,to:0,start:140},140).burst,midway.burst);
 const end=composerPresentation({from:1,to:0,start:140},420);
 assert.equal(end.visible,true);assert.equal(end.swell,1);assert.equal(end.particles,false);
 const reduced=composerPresentation({from:0,to:1,start:140,reduced:true},140);
 assert.equal(reduced.visible,false);assert.equal(reduced.particles,false);
});
test("tufts spread quickly with bounded sizes and independently fade to zero",()=>{
 assert.equal(FUR_POP_COUNT,96);
 for(const seed of [0,.2,.6,1]){
  const start=furPopParticle(0,seed),mid=furPopParticle(.5,seed),end=furPopParticle(1,seed);
  assert.equal(start.spread,0);assert.equal(start.opacity,1);
  assert.ok(mid.spread>.5&&mid.spread<1);assert.ok(mid.opacity<=1);
  assert.equal(end.opacity,0);assert.equal(end.spread,1);
  assert.ok(start.size>0&&mid.size>0&&end.size>0);
 }
});
test("fur uses one lightweight cloud on the anchor, samples the posed skin, and releases resources",()=>{
 const effect=read("../ar-fur-pop.mjs"),harness=read("../ar-harness.js");
 assert.match(effect,/new THREE.Points\(geometry,material\)/);
 assert.match(effect,/mesh.getVertexPosition\(index,point\)/);
 assert.match(effect,/anchor.add\(cloud\)/);
 assert.match(effect,/colorA\|\|/);assert.match(effect,/colorB\|\|/);
 assert.match(effect,/depthWrite:false/);
 assert.match(effect,/texture.dispose\(\)/);
 assert.match(harness,/composerFurPopRef.current\?\.capture\(appearanceSettingsRef.current\)/);
 assert.match(harness,/visual.visible=presentation.visible/);
 assert.doesNotMatch(harness,/visual.rotation.y=presentation.rotation/);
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
