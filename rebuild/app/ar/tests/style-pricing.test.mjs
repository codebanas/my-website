import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {COLOR_STYLE_OPTIONS,skinPlanTier} from "../ar-color-patterns.mjs";
import {fitGridHeroPair,styleHeadingParts} from "../ar-studio-hero.mjs";

test("all active skins have the intended tier",()=>{
  const tiers={
    free:["linear","radial","diamond"],
    plus:["stripes","plaid","polka","cow","camouflage"],
    pro:["animated","animated2","animated4","animated5","animated6","animated7"]
  };
  assert.deepEqual(COLOR_STYLE_OPTIONS.map(([id])=>id).sort(),Object.values(tiers).flat().sort());
  for(const [tier,ids] of Object.entries(tiers)){
    for(const id of ids)assert.equal(skinPlanTier(id),tier);
  }
  assert.equal(skinPlanTier(undefined),"free");
});

test("Free, Plus and Pro typography fits both desktop and phone layouts",()=>{
  const measure=(word,font)=>word.length*font*.64;
  for(const [tier,label] of [
    ["free","TAP ME TO SEE DIFFERENT STYLES"],
    ["plus","THIS VAYN STYLE REQUIRES A PURCHASE"],
    ["pro","PRO INCLUDES ALL FREE AND PLUS SKINS"],
  ]){
    assert.equal(styleHeadingParts(tier).join(" "),label);
    for(const viewport of [320,375,430,768,1024,1440,1920]){
      const width=viewport-48;
      const {style}=fitGridHeroPair(width,viewport,360,measure,.73,.15,20,16,tier);
      assert.ok(style.height<=360);
      for(const row of style.rows){
        assert.ok(row.reduce((n,w)=>n+measure(w.text,style.font),0)+(row.length-1)*style.wordGap<=width);
        for(const word of row)assert.equal(word.text.replace(/-$/,""),label.slice(word.from,word.from+word.length));
      }
    }
  }
});

test("only styling changes the blue button and hero, leaving interaction hints alone",()=>{
  const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
  const harness=read("ar-harness.js");
  assert.ok(harness.includes('appearanceOpen?skinPlanTier(appearanceSettings.gradientStyle):null'));
  assert.ok(harness.includes('styleTier!==null&&styleTier!=="free"'));
  assert.match(harness,/badgeEnabled=useRef\(false\)/);
  assert.doesNotMatch(harness,/getItem\(BADGE_KEY\)/);
  assert.ok(harness.includes('badgeRef.current?.show(badgeOn&&styleTier===null)'));
  assert.match(harness,/objectsRef.current\?\.setStyleTier\(styleTier,/);
  assert.match(harness,/styleMode=\{appearanceOpen\} styleTier=\{styleTier\}/);
  assert.match(harness,/styleRevision,value:appearanceSettings,requiresPurchase,/);
  assert.doesNotMatch(harness,/showTierNotice|STYLE_TIER_IDLE_MS|NO PURCHASE REQUIRED/);
});
