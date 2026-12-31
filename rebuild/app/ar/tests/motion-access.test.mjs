import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {studioMotionAvailability,requestStudioMotionAccess,showStudioMotionAccess,watchStudioMotionAccess} from "../ar-motion-access.mjs";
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
test("permission is called on release; grant closes prompt, denial allows retry",async()=>{
  const calls=[];
  const win=phone({DeviceOrientationEvent:class {static requestPermission(){calls.push("orientation");return "granted";}},DeviceMotionEvent:class {static requestPermission(){calls.push("motion");return "granted";}}});
  const result=requestStudioMotionAccess(win);
  assert.deepEqual(calls,["orientation"]);
  assert.equal(await result,"enabled");
  assert.deepEqual(calls,["orientation","motion"]);
  assert.equal(await requestStudioMotionAccess(phone({DeviceMotionEvent:class {static requestPermission(){return "denied";}}})),"denied");
  assert.equal(await requestStudioMotionAccess(phone({DeviceMotionEvent:class {static requestPermission(){throw Error();}}})),"retry");
  assert.equal(showStudioMotionAccess("enabled"),false);
  assert.equal(showStudioMotionAccess("unavailable"),false);
  assert.equal(showStudioMotionAccess("denied"),true);
});

test("motion banner slides over the terms without resizing the hero or canvas",()=>{
  const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
  const jsx=read("ar-harness.js"),css=read("ar.module.css");
  assert.match(jsx,/!appearanceOpen&&!composerOpen&&!motionDismissed/);
  assert.match(jsx,/onClick=\{\(\)=>setMotionDismissed\(true\)\}/);
  assert.match(jsx,/Turn on motion access to move head/);
  assert.match(jsx,/className=\{styles.studioLegalLayer\}[\s\S]*?studioLegalNote[\s\S]*?studioMotionAccess/);
  assert.match(jsx,/motionPermission==="requesting"\|\|showStudioMotionAccess/);
  assert.match(css,/\.studioLegalLayer \{[^}]*position: fixed;/);
  assert.match(css,/\.studioMotionAccess \{[^}]*position: absolute;[^}]*height: 100%;[^}]*background: var\(--brand-blue\)/);
  assert.match(css,/translateY\(-100%\)/);
  assert.match(css,/\.studioHero \{[^}]*inset: 0;/);
  assert.match(css,/\.arCanvas \{[^}]*height: 100%;/);
  assert.doesNotMatch(jsx+css,/--vayn-motion-inset|motionTap:|motionHold:|studioMotionLink|motionFeedback/);
  assert.doesNotMatch(read("ar-interaction-hints.mjs"),/2-FINGER|MOTION ACCESS/);
});

test("motion CTA uses direct icon-only buttons with balanced screen padding and no icon containers",()=>{
  const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
  const jsx=read("ar-harness.js"),css=read("ar.module.css");
  const banner=jsx.match(/className=\{styles\.studioMotionAccess\}[\s\S]*?<\/div>/)[0];
  assert.equal((banner.match(/<button /g)||[]).length,2);
  assert.equal((banner.match(/<span>/g)||[]).length,1);
  assert.doesNotMatch(banner,/studioMotionActions|<button[^>]*>\s*<span/);
  assert.doesNotMatch(css,/\.studioMotionActions/);
  assert.match(css,/\.studioMotionAccess \{[^}]*padding: env\(safe-area-inset-top, 0px\) max\(24px, env\(safe-area-inset-right, 0px\)\) 0 max\(24px, env\(safe-area-inset-left, 0px\)\)/);
  assert.match(css,/grid-template-columns: minmax\(0, 1fr\) 32px 32px/);
  assert.match(css,/\.studioMotionClose \{[^}]*--motion-icon-position: 4px center;[^}]*justify-items: end;/);
  assert.match(css,/\.studioMotionAction::before \{[^}]*mask: var\(--motion-icon\)/);
});

function mockBrowser(overrides={}){
  const listeners=new Set(),timers=new Map();
  let id=0,requests=0;
  const win=phone({
    DeviceOrientationEvent:class {static requestPermission(){requests++;return "granted";}},
    DeviceMotionEvent:class {static requestPermission(){requests++;return "granted";}},
    addEventListener(type,fn){assert.equal(type,"deviceorientation");listeners.add(fn);},
    removeEventListener(type,fn){listeners.delete(fn);},
    setTimeout(fn){timers.set(++id,fn);return id;},
    clearTimeout(id){timers.delete(id);},
    ...overrides
  });
  return {win,listeners,timers,get requests(){return requests;},
    orientation(event){for(const fn of [...listeners])fn(event);},
    expire(){for(const [id,fn] of [...timers]){timers.delete(id);fn();}}
  };
}
test("retained browser permission or valid tilt skips the access hint",async()=>{
  const a=mockBrowser(),states=[];
  watchStudioMotionAccess(a.win,state=>states.push(state));
  assert.deepEqual(states,["checking"]);
  assert.equal(showStudioMotionAccess("checking"),false);
  a.orientation({beta:0,gamma:0,isTrusted:true});
  a.expire();
  assert.deepEqual(states,["checking","enabled"]);
  assert.equal(a.requests,0);
  assert.equal(a.listeners.size,0);
  const b=mockBrowser(),queried=[];
  b.win.navigator.permissions={query:async({name})=>{queried.push(name);return {state:"granted"};}};
  const next=[];
  watchStudioMotionAccess(b.win,state=>next.push(state));
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(queried,["accelerometer","gyroscope"]);
  assert.deepEqual(next,["checking","enabled"]);
  assert.equal(b.requests,0);
});
test("absent, null, denied or unsupported permission prompts only after grace period; late readings close it",async()=>{
  const b=mockBrowser(),states=[];
  b.win.navigator.permissions={query:async()=>{throw new TypeError("unsupported");}};
  const stop=watchStudioMotionAccess(b.win,state=>states.push(state));
  await new Promise(resolve=>setImmediate(resolve));
  b.orientation({beta:null,gamma:null});
  b.orientation({beta:2,gamma:2,isTrusted:false});
  assert.deepEqual(states,["checking"]);
  b.expire();
  assert.deepEqual(states,["checking","prompt"]);
  b.orientation({beta:0,gamma:15});
  assert.deepEqual(states,["checking","prompt","enabled"]);
  assert.equal(b.requests,0);
  stop();
  const c=mockBrowser(),denied=[];
  c.win.navigator.permissions={query:async({name})=>({state:name==="accelerometer"?"granted":"denied"})};
  watchStudioMotionAccess(c.win,state=>denied.push(state));
  await new Promise(resolve=>setImmediate(resolve));
  c.expire();
  assert.deepEqual(denied,["checking","prompt"]);
});
test("cleanup or intentional permission request cancels pending probe; no stale state after teardown",async()=>{
  const a=mockBrowser(),states=[];
  let granted;
  a.win.navigator.permissions={query:()=>new Promise(resolve=>{const old=granted;granted=()=>{old?.();resolve({state:"granted"});};})};
  const stop=watchStudioMotionAccess(a.win,state=>states.push(state));
  await new Promise(resolve=>setImmediate(resolve));
  stop();
  granted();
  a.expire();
  a.orientation({beta:1,gamma:1});
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(states,["checking"]);
  assert.equal(a.listeners.size,0);
  assert.equal(a.requests,0);
});

test("a direct tap resumes only the missing sensor after a gesture error",async()=>{
  const grants=new Set(),calls=[];
  const win=phone({
    DeviceOrientationEvent:class {static requestPermission(){calls.push("tilt");return "granted";}},
    DeviceMotionEvent:class {static requestPermission(){calls.push("shake");if(calls.length===2)throw new Error("activation required");return "granted";}},
  });
  assert.equal(await requestStudioMotionAccess(win,grants),"retry");
  assert.equal(showStudioMotionAccess("retry"),true);
  const retry=requestStudioMotionAccess(win,grants);
  assert.deepEqual(calls,["tilt","shake","shake"]);
  assert.equal(await retry,"enabled");
});
test("explicit denial stops the next request and stays distinct from a browser error",async()=>{
  let calls=0;
  const win=phone({
    DeviceOrientationEvent:class {static requestPermission(){return "denied";}},
    DeviceMotionEvent:class {static requestPermission(){calls++;return "granted";}},
  });
  assert.equal(await requestStudioMotionAccess(win),"denied");
  assert.equal(calls,0);
});

test("Chrome on iPhone requests shared motion access once during the first tap",async()=>{
  const navigator={userAgent:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/131.0 Mobile/15E148 Safari/604.1",maxTouchPoints:5};
  const calls=[];
  const win=phone({navigator,
    DeviceOrientationEvent:class {static requestPermission(){calls.push("orientation");return "granted";}},
    DeviceMotionEvent:class {static requestPermission(){calls.push("motion");return "granted";}},
  });
  const pending=requestStudioMotionAccess(win);
  assert.deepEqual(calls,["motion"]);
  assert.equal(await pending,"enabled");
  assert.deepEqual(calls,["motion"]);
  win.DeviceMotionEvent=class {static requestPermission(){return "denied";}};
  assert.equal(await requestStudioMotionAccess(win),"denied");
  assert.deepEqual(calls,["motion"]);
  win.DeviceMotionEvent=undefined;
  assert.equal(await requestStudioMotionAccess(win),"enabled");
  assert.deepEqual(calls,["motion","orientation"]);
});
