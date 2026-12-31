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
import {createStudioGestures,routeStudioTouches} from "../ar-touch-input.mjs";
import {studioInteractionHints} from "../ar-interaction-hints.mjs";

test("motion uses the touch hint without a banner or inset",()=>{
  const jsx=readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
  const css=readFileSync(new URL("../ar.module.css",import.meta.url),"utf8");
  assert.doesNotMatch(jsx+css,/studioMotionAccess|data-motion-access|motionBanner|motionFeedback|motionNotice|--vayn-motion-inset/);
  assert.match(jsx,/motionTap:.*enableStudioMotion/);
  assert.equal(showStudioMotionAccess("requesting"),false);
  const options={touch:true,motionPrompt:true};
  assert.deepEqual(studioInteractionHints(options)[0],["2-FINGER TAP","FOR MOTION ACCESS"]);
  for(const override of [{touch:false},{appearance:true},{music:true},{motionPrompt:false}]){
    assert.doesNotMatch(JSON.stringify(studioInteractionHints({...options,...override})),/MOTION ACCESS/);
  }
});
test("quick two-finger taps request motion, holds open controls once",()=>{
  const actions=[];
  const g=createStudioGestures({input:{down:(_,a)=>actions.push(a),clear(){}},aim(){},
    settings:()=>actions.push("settings"),motionTap:()=>actions.push("motion")});
  function pair(){
    g.down(1,0,0,null,0);
    g.down(2,80,0,null,100);
  }
  pair();g.update(710);assert.deepEqual(actions,["settings"]);
  g.up(1,0,0,710);g.up(2,80,0,720);assert.deepEqual(actions,["settings"]);
  pair();g.up(1,0,0,200);assert.deepEqual(actions,["settings"]);g.up(2,80,0,220);
  pair();g.up(1,0,0,450);g.up(2,80,0,900);
  pair();g.move(2,40,0,300);g.up(2,40,0,900);g.clear();
  pair();g.up(1,0,0,900,true);g.clear();
  pair();g.down(3,50,0,null,250);g.up(1,0,0,900);g.clear();
  pair();g.up(1,18,0,900);g.clear();
  pair();g.move(1,15,0,300);g.move(1,0,0,500);g.up(1,0,0,900);g.clear();
  assert.deepEqual(actions,["settings","motion","stepForward"]);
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

test("staggered native touches prompt synchronously on touchend, even during permission probing",async()=>{
  const browser=mockBrowser(),signals=[];
  const stop=watchStudioMotionAccess(browser.win,state=>signals.push(state));
  let result;
  const gestures=createStudioGestures({
    input:{clear(){},down(){}},aim(){},settings:()=>signals.push("settings"),
    motionTap:()=>{stop();result=requestStudioMotionAccess(browser.win);}
  });
  const send=(type,time,...ids)=>routeStudioTouches(gestures,{type,changedTouches:ids.map(identifier=>({identifier,clientX:identifier*60,clientY:10}))},time,()=>null);
  send("touchstart",0,1);
  send("touchstart",35,2);
  send("touchend",140,2);
  assert.deepEqual(signals,["checking"]);
  assert.equal(browser.requests,0);
  send("touchend",165,1);
  assert.equal(browser.requests,1);
  assert.equal(gestures.active,false);
  assert.equal(await result,"enabled");
  send("touchstart",1200,3,4);
  gestures.update(1300);
  send("touchcancel",1820,3,4);
  assert.deepEqual(signals,["checking"]);
  assert.equal(browser.requests,2);
});

test("controls open while held without a render frame, cancellation and pinch stop the timer",t=>{
  t.mock.timers.enable({apis:["setTimeout"]});
  const events=[];
  const g=createStudioGestures({input:{clear(){},down(){}},aim(){},
    settings:()=>events.push("panel"),motionTap:()=>events.push("request")});
  function pair(){g.down(1,0,0,null,0);g.down(2,60,0,null,10);}
  pair();
  t.mock.timers.tick(599);
  assert.deepEqual(events,[]);
  t.mock.timers.tick(1);
  assert.deepEqual(events,["panel"]);
  g.update(750);g.up(2,60,0,800);g.up(1,0,0,820);
  pair();g.clear();t.mock.timers.tick(900);
  pair();g.move(2,100,0,150);t.mock.timers.tick(900);g.clear();
  pair();g.up(1,0,0,150);t.mock.timers.tick(900);g.up(2,60,0,1050);
  assert.deepEqual(events,["panel"]);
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
