import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {studioLaunchColors,followsLaunchColors,VAYN_GREEN} from "../ar-launch-colors.mjs";
import {createPickerColorDraft,pickerDraftColor,editPickerColorDraft,hexToHsl,isNeutralColor} from "../ar-color-picker.mjs";
test("launch gradient uses green at the top and the exact typography token at the bottom",()=>{
  assert.deepEqual(studioLaunchColors({mode:"dark",foreground:"#FAFAFA"}),{colorA:"#fafafa",colorB:"#99eab2"});
  assert.deepEqual(studioLaunchColors({mode:"light",foreground:"#000000"}),{colorA:"#000000",colorB:"#99eab2"});
  const win={document:{documentElement:{}},getComputedStyle:()=>({getPropertyValue:key=>key==="--color-vayn-accent"?" #99EAB2 ":""})};
  assert.equal(studioLaunchColors({foreground:"#fafafa"},win).colorB,VAYN_GREEN);
});
test("only the uncustomized launch palette follows the theme",()=>{
  const launch=studioLaunchColors({mode:"dark"});
  const current={...launch,gradientStyle:"linear",angle:0,midpoint:50};
  assert.ok(followsLaunchColors(current,launch));
  for(const update of [{colorA:"#f3a66c"},{colorB:"#a84032"},{angle:90},{midpoint:40},{gradientStyle:"plaid"}]){
    assert.equal(followsLaunchColors({...current,...update},launch),false);
  }
  assert.equal(followsLaunchColors(current,null),false);
});
test("wheel accurately displays tokens and preserves the untouched color, grayscale and 75% edits",()=>{
  for(const color of ["#99eab2","#fafafa","#000000"]){
    assert.equal(pickerDraftColor(createPickerColorDraft(color)),color);
  }
  const green=createPickerColorDraft("#99eab2"),white=createPickerColorDraft("#fafafa");
  const edit=editPickerColorDraft(green,"hue",270);
  assert.equal(pickerDraftColor(white),"#fafafa");
  assert.ok(Math.abs(hexToHsl(pickerDraftColor(edit)).s-75)<2);
  assert.equal(isNeutralColor(pickerDraftColor(editPickerColorDraft(white,"light",50))),true);
});
test("theme watcher follows launch mode, defers during editing, and does not touch legacy AR",()=>{
  const harness=readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
  assert.match(harness,/syncStudioLaunchColors\(appearance\)/);
  assert.match(harness,/if\(!launchPaletteRef.current\|\|appearanceEntryRef.current\)return/);
  assert.match(harness,/followsLaunchColors\(current,previous\)/);
  assert.match(harness,/desktop\?studioLaunchColors\(readSystemAppearance\(\)\):null/);
  assert.match(harness,/appearanceEntryRef.current=null;\s*syncStudioLaunchColors\(readSystemAppearance\(\)\)/);
});
