import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {studioComposerAvatarFrame,studioComposerBlocked} from "../ar-studio-composer.mjs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
test("all composer sizes use measured cap height plus 16px above and below",()=>{
  for(const height of [32,46.72,72,116]){
    for(const canvasTop of [0,64,-120]){
      const cap={top:canvasTop+240,bottom:canvasTop+240+height,height};
      const frame=studioComposerAvatarFrame(cap,{top:canvasTop,height:800});
      assert.ok(Math.abs(frame.target/2-frame.center+240-16)<1e-9);
      assert.ok(Math.abs(frame.center+frame.target/2-(240+height+16))<1e-9);
    }
  }
  assert.equal(studioComposerAvatarFrame(null,{height:800}),null);
});
test("a visible, unfocused composer never gates avatar input",()=>{
  for(const open of [false,true])for(const focused of [false,true])for(const results of [false,true]){
    assert.equal(studioComposerBlocked(open,focused,results),open&&(focused||results));
  }
});
test("normal layout remains independent of the compact camera; live controls use the focus gate",()=>{
  const preview=read("../ar-desktop-preview.mjs"),harness=read("../ar-harness.js"),home=read("../../home-page.js"),css=read("../ar.module.css");
  assert.match(preview,/return \{target,center:\(typebox\.top-rect\.top\)-\.32\*target\};/);
  assert.match(preview,/fitDesktopPreviewCamera\(layoutCamera,w,h,zoom,\{top,bottom,large,compactBalance\}\)/);
  assert.match(preview,/heroWalkDepthRails\(layoutCamera,height,bottom\)/);
  assert.match(harness,/studioComposerBlocked\(composerOpen,composerState.focused,composerState.results\)/);
  assert.match(home,/focused: studioActive && commandFocused/);
  assert.doesNotMatch(css,/data-studio-composer-fit/);
  assert.doesNotMatch(preview,/studioComposerZone/);
});
