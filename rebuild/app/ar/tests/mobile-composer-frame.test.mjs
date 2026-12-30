import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {studioComposerZone,studioComposerFrame} from "../ar-studio-layout.mjs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
test("keyboard-panned iPhone: avatar stays above measured box with clearance",()=>{
  for(const offset of [0,80,200]){
    const canvas={top:0,height:820};
    const viewport={top:offset,height:410};
    const panel={top:offset+197};
    const legal={top:0,bottom:64};
    const {top,bottom}=studioComposerZone(canvas,viewport,panel,legal);
    const {center,target}=studioComposerFrame(canvas.height,top,bottom,300);
    assert.ok(center-target/2>=top);
    assert.ok(center+target/2<=panel.top-16);
    assert.ok(center>=offset);
    assert.ok(target<197);
  }
});
test("closed keyboard and growing textarea refit without changing the normal requested scale",()=>{
  const canvas={top:64,height:740},viewport={top:0,height:804},legal={top:64,bottom:128};
  const fit=panel=>{const {top,bottom}=studioComposerZone(canvas,viewport,{top:panel},legal);return studioComposerFrame(canvas.height,top,bottom,280);};
  const full=fit(620),short=fit(330);
  assert.equal(full.target,280);
  assert.ok(short.target<full.target);
  assert.ok(short.center<full.center);
  assert.equal(fit(620).target,full.target);
});
test("composer fit is scoped and responds to viewport, panel, and keyboard changes",()=>{
  const preview=read("../ar-desktop-preview.mjs"),harness=read("../ar-harness.js"),home=read("../../home-page.js"),css=read("../ar.module.css");
  assert.match(preview,/studioComposerZone\(rect,viewport,panel,legal\)/);
  assert.match(preview,/shell\?\.dataset\.studioComposer==="true"/);
  assert.match(preview,/shell\.dataset\.studioResults!=="true"/);
  assert.match(harness,/visualViewport\?\.addEventListener\("resize",scheduleFit\)/);
  assert.match(harness,/observer\?\.observe\(panel\)/);
  assert.match(home,/data-studio-composer-panel/);
  assert.match(css,/data-studio-composer-fit="true"/);
});
