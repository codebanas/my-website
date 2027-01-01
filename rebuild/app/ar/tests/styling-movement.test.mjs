import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createDesktopKeyboard,createDesktopWheel} from "../ar-desktop-input.mjs";
import {createStudioGestures,createTouchInput} from "../ar-touch-input.mjs";

function controls(){
  const events=[];
  const step=d=>{events.push(d);return true;};
  const robot={noteActivity(){},keyboardMove:d=>events.push(d),keyboardSpace:()=>events.push("jump"),
    keyboardSit:()=>events.push("sit"),keyboardFall:v=>events.push(v)};
  const keyboard=createDesktopKeyboard(()=>robot,()=>true,step,()=>events.push("color"),()=>false);
  const gestures=createStudioGestures({input:createTouchInput(keyboard,step),aim(){},tap:()=>events.push("style"),settings(){}});
  return {events,keyboard,gestures,wheel:createDesktopWheel(step)};
}

test("movement respects color handles, button activation and Shift",()=>{
  const {events,keyboard,wheel}=controls();
  const press=(code,target)=>{const e={code,target,preventDefault(){}};keyboard.down(e);keyboard.up(e);};
  const slider={closest:s=>s.includes('role="slider"')||s==="button"};
  for(const code of ["ArrowLeft","ArrowRight","PageUp","PageDown","Space"])press(code,slider);
  press("Space",{closest:s=>s==="button"});
  press("ShiftLeft");
  assert.deepEqual(events,[]);
  press("KeyA",slider);
  for(const code of ["ArrowRight","Space","KeyC","PageDown"])press(code);
  wheel.wheel({deltaX:0,deltaY:-30,deltaMode:0},500);
  assert.deepEqual(events,["left",null,"right",null,"jump","sit",-1,1]);
});

test("touch tap selects style, swipe moves, pinch steps and cancellation releases movement",()=>{
  const {events,gestures:g,keyboard}=controls();
  const start=()=>g.down(1,0,0,"body",0);
  start();g.up(1,2,0,80);
  start();g.move(1,45,0,50);g.up(1,45,0,90,true);
  start();g.up(1,0,-40,60);
  start();g.up(1,0,40,60);
  start();g.down(2,100,0,null,10);g.move(2,50,0,50);g.up(2,50,0,80);g.up(1,0,0,95);
  start();g.update(300);keyboard.update(.26);g.clear();
  assert.deepEqual(events,["style","right",null,"jump","sit",1,true,false]);
});

test("the studio keeps movement separate from editing and composer input",()=>{
  const source=readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
  assert.match(source,/createDesktopKeyboard.*!composerGateRef.current.*randomizeColors.*!settingsOpenRef.current/);
  assert.match(source,/setSettingsOpen\(.*appearanceOpen&&!composerBlocked/);
  assert.match(source,/gestureTapRef.current=.*appearanceOpen.*randomizeStyle/);
  assert.match(source,/if\(composerGateRef.current\)return/);
});
