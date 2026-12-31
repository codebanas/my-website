import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const harness=read("../ar-harness.js"),nav=read("../ar-navbar.jsx");
test("menu controls Vayn HUD, Ask Vayn button stays separate",()=>{
  assert.ok(nav.includes("onMenuToggle={onControlsToggle}"));
  assert.ok(!nav.includes("window.location.href"));
  assert.ok(nav.includes('menuPanelId="vayn-controls"'));
  assert.ok(harness.includes('id="vayn-controls"'));
  assert.ok(harness.includes("drawerOpen={desktopPreview?composerOpen:!hudHidden}"));
  assert.ok(read("../../navigation.js").includes('menuPanelId = "inventory-panel"'));
});
test("opening controls closes competing panels; another press hides controls",()=>{
  const source=harness.slice(harness.indexOf("function toggleControls()"),harness.indexOf("function toggleComposer("));
  const toggle=new Function("hudHidden","composerOpen","appearanceOpen","setHudHidden","toggleComposer","cancelAppearance",
    'const musicActiveRef={current:false},mode="slam";'+source+';toggleControls()');
  for(const [hidden,composer,color] of [[true,false,false],[false,false,false],[true,true,false],[true,false,true]]){
    let next,closed=false,canceled=false;
    toggle(hidden,composer,color,v=>next=v,()=>closed=true,()=>canceled=true);
    assert.equal(next,!hidden);assert.equal(closed,composer);assert.equal(canceled,color);
  }
});
