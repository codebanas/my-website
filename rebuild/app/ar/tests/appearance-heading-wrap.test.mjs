import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fitGridHeroPair,layoutGridHero,layoutAppearanceGridHero,gridHeroFontSize,gridHeroWordGap,HERO_ARROW_HEAD_ASPECT} from "../ar-studio-hero.mjs";

// Approximate the proportions of the real bold caps in Robert's 1919px
// screenshot, with the same proportional gap used by the visible typography.
const widths={TAP:279,ME:231,TO:203,SEE:285,DIFFERENT:813,STYLES:560};
const measure=(word,font)=>(widths[word]??word.length*79)*font/160;
const words=layout=>layout.rows.map(row=>row.map(t=>t.text).join(" "));
const rowWidth=(row,font)=>row.reduce((sum,t)=>sum+measure(t.text,font),0)+gridHeroWordGap(font)*(row.length-1);
test("word gaps follow the 4px system at every type size",()=>{
  for(const [font,gap] of [[160,32],[144,28],[128,24],[112,24],[96,20],[80,16],[64,12]])assert.equal(gridHeroWordGap(font),gap);
  for(let font=16;font<=160;font+=4){assert.equal(gridHeroWordGap(font)%4,0);assert.ok(Math.abs(gridHeroWordGap(font)-font*.2)<=2);}
});
test("large appearance heading saves a row without shrinking its font or arrow head",()=>{
  const width=1919-48;
  const previous=layoutGridHero(width,160,["TAP ME","TO SEE DIFFERENT STYLES"],measure,.73,false,30,16);
  assert.equal(previous.rows.length,3);
  const layout=layoutAppearanceGridHero(width,160,measure,.73,false,30,16);
  assert.deepEqual(words(layout),["TAP ME TO","SEE DIFFERENT STYLES"]);
  assert.equal(layout.font,160);
  assert.equal(layout.wordGap,32);
  assert.equal(layout.arrowWidth,rowWidth(layout.rows[0],160));
  assert.equal(layout.height,2*160*.73+30);
  for(const token of layout.rows.flat())assert.equal("TAP ME TO SEE DIFFERENT STYLES".slice(token.from,token.from+token.length),token.text);
});
test("keep existing TAP ME break when it already fits on two rows",()=>{
  const width=2400;
  const layout=layoutAppearanceGridHero(width,160,measure,.73,false,30,16);
  assert.deepEqual(words(layout),["TAP ME","TO SEE DIFFERENT STYLES"]);
});
test("responsive layouts stay within rails, preserve offsets, and never add rows",()=>{
  for(const viewport of [320,375,390,500,768,844,1024,1280,1440,1600,1919,2560]){
    const width=viewport-48,font=gridHeroFontSize(viewport),compact=viewport<=1024;
    const previous=layoutGridHero(width,font,["TAP ME","TO SEE DIFFERENT STYLES"],measure,.73,compact,30,16);
    const layout=layoutAppearanceGridHero(width,font,measure,.73,compact,30,16);
    assert.ok(layout.rows.length<=previous.rows.length);
    assert.ok(rowWidth(layout.rows[0],font)+16+layout.arrowWidth<=width+.01);
    assert.ok(layout.arrowWidth>=font*.73*HERO_ARROW_HEAD_ASPECT-.01);
    for(const row of layout.rows.slice(1))assert.ok(rowWidth(row,font)<=width+.01);
    const restored=layout.rows.flat().map(t=>t.text.replace(/-$/,"")).join("");
    assert.equal(restored,"TAPMETOSEEDIFFERENTSTYLES");
    for(const token of layout.rows.flat())assert.equal("TAP ME TO SEE DIFFERENT STYLES".slice(token.from,token.from+token.length),token.text.replace(/-$/,""));
    const pair=fitGridHeroPair(width,viewport,600,measure,.73,.15,24,16);
    assert.equal(pair.normal.font,pair.style.font);
    assert.deepEqual(pair.normal,layoutGridHero(width,pair.normal.font,["HELLO, I'M","VAYN NICE TO MEET YOU"],measure,.73,compact,pair.gap,pair.nextGap));
  }
});

test("rendered heading consumes the measured word gap, not a fixed pixel value",()=>{
  const jsx=readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
  const css=readFileSync(new URL("../ar.module.css",import.meta.url),"utf8");
  assert.match(jsx,/heading.style.setProperty\("--studio-word-gap",layout.wordGap\+"px"\)/);
  assert.match(css,/\.studioGridWords\s*\{[^}]*gap: var\(--studio-word-gap, 12px\);/);
  assert.match(css,/\.studioStyleRow \.studioGridWords\s*\{[^}]*justify-content: space-between;/);
});
