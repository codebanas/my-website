import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {studioMotionAvailability,requestStudioMotionAccess,showStudioMotionAccess} from "../ar-motion-access.mjs";
const phone=(options={})=>({navigator:{userAgent:"iPhone",maxTouchPoints:5},isSecureContext:true,DeviceOrientationEvent:class {static requestPermission(){return "granted";}},DeviceMotionEvent:class {static requestPermission(){return "granted";}},...options});
test("motion CTA depends on mobile hardware/API and permission, never resized PC width",()=>{
  for(const width of [320,390,1920]){
    assert.equal(studioMotionAvailability(phone({innerWidth:width,navigator:{userAgent:"Windows NT",maxTouchPoints:0}})),"unavailable");
    assert.equal(studioMotionAvailability(phone({innerWidth:width,navigator:{userAgent:"Windows NT",maxTouchPoints:10}})),"unavailable");
    assert.equal(studioMotionAvailability(phone({innerWidth:width})),"prompt");
  }
  assert.equal(studioMotionAvailability(phone({navigator:{userAgent:"Macintosh",platform:"MacIntel",maxTouchPoints:5}})),"prompt");
  assert.equal(studioMotionAvailability(phone({navigator:{userAgent:"Android",maxTouchPoints:5},DeviceOrientationEvent:class {},DeviceMotionEvent:class {}})),"enabled");
  assert.equal(studioMotionAvailability(phone({DeviceOrientationEvent:undefined})),"unavailable");
  assert.equal(studioMotionAvailability(phone({isSecureContext:false})),"unavailable");
});
test("permission is called on tap; grant closes prompt, denial allows retry",async()=>{
  const calls=[];
  const win=phone({DeviceOrientationEvent:class {static requestPermission(){calls.push("orientation");return "granted";}},DeviceMotionEvent:class {static requestPermission(){calls.push("motion");return "granted";}}});
  const result=requestStudioMotionAccess(win);
  assert.deepEqual(calls,["orientation","motion"]);
  assert.equal(await result,"enabled");
  assert.equal(await requestStudioMotionAccess(phone({DeviceMotionEvent:class {static requestPermission(){return "denied";}}})),"denied");
  assert.equal(await requestStudioMotionAccess(phone({DeviceMotionEvent:class {static requestPermission(){throw Error();}}})),"denied");
  assert.equal(showStudioMotionAccess("enabled"),false);
  assert.equal(showStudioMotionAccess("unavailable"),false);
  assert.equal(showStudioMotionAccess("denied"),true);
});
test("inset animation moves both hero and camera and restores full stage on either dismissal or grant",()=>{
  const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
  const jsx=read("ar-harness.js"),css=read("ar.module.css"),preview=read("ar-desktop-preview.mjs");
  assert.match(jsx,/placed&&modelReady&&hudHidden&&!appearanceOpen&&!motionDismissed&&showStudioMotionAccess/);
  assert.match(jsx,/onClick=\{\(\)=>setMotionDismissed\(true\)\}/);
  assert.match(jsx,/Turn on motion access to move head/);
  assert.match(css,/--vayn-motion-inset: 0px/);
  assert.match(css,/transition: --vayn-motion-inset 360ms/);
  assert.match(css,/\.studioMotionAction:hover, \.studioMotionAction:active \{ background: transparent; color: inherit; \}/);
  assert.match(css,/url\("\/cli\/yes.svg"\)/);
  assert.match(css,/url\("\/cli\/no.svg"\)/);
  assert.match(css,/\.studioHero \{[^}]*inset: var\(--vayn-motion-inset\) 0 0/);
  assert.match(css,/\.arCanvas \{[^}]*height: calc\(100% - var\(--vayn-motion-inset\)\)/);
  assert.match(preview,/heroBottom-canvas.getBoundingClientRect\(\).top/);
});
