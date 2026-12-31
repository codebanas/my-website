import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {TOUCH_HINT_QUERY,HINT_CYCLE_MS,studioInteractionHints,studioHintTop} from "../ar-interaction-hints.mjs";
const text=options=>studioInteractionHints(options).map(hint=>hint.join(" ")).join("\n");
test("desktop controls match the actual keyboard and mouse gestures",()=>{
  assert.equal(TOUCH_HINT_QUERY,"(pointer: coarse)");
  assert.equal(HINT_CYCLE_MS,4000);
  for(const control of ["W, A, S, D / ARROWS","SPACE","HOLD CTRL","RELEASE CTRL","MOUSE MOVE","SCROLL UP / PGUP","SCROLL DOWN / PGDN","CLICK LIMBS","CLICK HEAD","DOUBLE-CLICK BODY","TRIPLE-CLICK BODY","SHIFT","COLOR WHEEL"])assert.ok(text({}).includes(control),control);
  assert.doesNotMatch(text({}),/TAP|PINCH|SHAKE|TILT|PLAY/);
});
test("touch controls use actual gesture order and advertise motion only when permitted",()=>{
  const options={touch:true};
  for(const control of ["DRAG + HOLD","SWIPE UP ON VAYN","SWIPE DOWN ON VAYN","HOLD VAYN","RELEASE VAYN","HOLD STAGE + DRAG","PINCH IN","PINCH OUT","TAP LIMBS","TAP HEAD","DOUBLE-TAP BODY","TRIPLE-TAP BODY"])assert.ok(text(options).includes(control),control);
  assert.doesNotMatch(text(options),/SHIFT|CTRL|CLICK|TILT|SHAKE/);
  assert.match(text({...options,motion:true}),/TILT PHONE.*\nSHAKE PHONE/);
});
test("owner-only shortcuts are never advertised in public hints",()=>{
  for(const touch of [false,true])for(const motion of [false,true])for(const appearance of [false,true])assert.doesNotMatch(text({touch,motion,appearance}),/CONTROLS ICON|TO OPEN ACTIONS|TWO-FINGER TAP|FOR CONTROLS/);
});
test("appearance mode explains only editor controls; dance does not advertise blocked actions",()=>{
  assert.match(text({appearance:true}),/CLICK VAYN TO CHANGE STYLE/);
  assert.match(text({appearance:true,touch:true}),/TAP VAYN TO CHANGE STYLE/);
  assert.match(text({appearance:true}),/HUE.*\n.*LIGHTNESS.*\n.*REVERSE COLORS.*\n.*CANCEL \/ SAVE/);
  assert.doesNotMatch(text({appearance:true}),/WALK|JUMP/);
  assert.deepEqual(studioInteractionHints({music:true}),[]);
});
test("position follows first cap with exact 16px gap and legal clearance",()=>{
  for(const [cap,stage,legal,line] of [[270,0,52,24],[200,64,145,20],[150,0,88,20]]){
    const top=studioHintTop(cap,stage,legal,line);
    assert.notEqual(top,null);
    assert.equal(cap-(top+stage+line),16);
    assert.ok(top+stage>=legal+8);
  }
  assert.equal(studioHintTop(140,64,110,20),null);
});
test("hints anchor both headings, use theme text and reduced-motion support without changing rails",()=>{
  const source=readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
  const css=readFileSync(new URL("../ar.module.css",import.meta.url),"utf8");
  assert.match(source,/studioHintTop\(caps\[0\]\.getBoundingClientRect\(\)\.top,stageTop,legal,hintLineHeight\)/);
  assert.match(source,/overlayBoundsRef\.current\.heroBottom=bounds\.bottom/);
  assert.match(source,/clearInterval\(timer\)/);
  assert.match(css,/\.studioInteractionHints\s*\{[^}]*position: absolute;[^}]*color: var\(--color-text\);[^}]*opacity: \.75;/);
  assert.match(css,/\.studioInteractionHints\[data-touch-hints="true"\]\s*\{[^}]*font-size: 12px/);
  assert.match(css,/\.studioInteractionHints\s*\{[^}]*font-weight: var\(--weight-medium\);/);
  assert.match(css,/\.studioHintFrame strong \{ font-weight: inherit; \}/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.studioHintFrame \{ animation: none; \}/);
});

test("hint counter follows the real active list and keeps the opposite gutter",()=>{
  const jsx=readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
  const css=readFileSync(new URL("../ar.module.css",import.meta.url),"utf8");
  assert.match(jsx,/activeIndex=hints.length\?index%hints.length:0/);
  assert.match(jsx,/studioHintCount\}>\(\{activeIndex\+1\}\/\{hints.length\}\)/);
  assert.match(css,/\.studioHintFrame\s*\{[^}]*justify-content: space-between;/);
  assert.match(css,/\.studioHintCount \{ flex: none; font-variant-numeric: tabular-nums; \}/);
});

test("the motion hint alone replaces its counter with an accessible, tappable TURN ON",()=>{
  const jsx=readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
  const css=readFileSync(new URL("../ar.module.css",import.meta.url),"utf8");
  assert.match(jsx,/hint===MOTION_ACCESS_HINT/);
  assert.match(jsx,/onEnableMotion=\{enableStudioMotion\}/);
  assert.match(jsx,/<button [^>]*onClick=\{onEnableMotion\}[^>]*>TURN ON<\/button>/);
  assert.doesNotMatch(jsx,/className=\{styles.studioHintFrame\} aria-hidden/);
  assert.match(css,/\.studioHintLayer\s*\{[^}]*z-index: 2;[^}]*pointer-events: none;/);
  assert.match(css,/\.studioMotionLink\s*\{[^}]*text-decoration: underline;[^}]*pointer-events: auto;/);
});
