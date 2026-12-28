import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {createDesktopKeyboard} from '../ar-desktop-input.mjs';
import {createPersonalityController} from '../ar-personality-controller.mjs';
import {createDesktopInteractionCamera} from '../ar-desktop-preview.mjs';
const evt=(code,extra={})=>({code,preventDefault(){this.prevented=true;},...extra});
const calls=[];const mock=Object.fromEntries(['noteActivity','keyboardMove','keyboardSit','keyboardSpace','keyboardFall','request'].map(n=>[n,(...a)=>calls.push([n,...a])]));const kb=createDesktopKeyboard(()=>mock);
kb.down(evt('KeyW'));kb.update(.1);kb.up(evt('KeyW'));assert.deepEqual(calls.filter(x=>x[0]==='keyboardMove'),[['keyboardMove','back'],['keyboardMove',null]]);
kb.down(evt('KeyA'));kb.update(.26);kb.down(evt('KeyA',{repeat:true}));kb.down(evt('KeyD'));kb.up(evt('KeyD'));kb.clear();assert.deepEqual(calls.filter(x=>x[0]==='keyboardMove').slice(-4),[['keyboardMove','left'],['keyboardMove','right'],['keyboardMove','left'],['keyboardMove',null]]);
kb.down(evt('ControlLeft'));kb.update(.26);kb.clear();assert.deepEqual(calls.filter(x=>x[0]==='keyboardFall').slice(-2),[['keyboardFall',true],['keyboardFall',false]]);
assert.equal(kb.down(evt('KeyD',{target:{closest:()=>({})}})),false);assert.equal(kb.down(evt('KeyC',{ctrlKey:true})),false);kb.down(evt('Space'));kb.up(evt('Space'));assert.deepEqual(calls.at(-1),['keyboardSpace']);kb.down(evt('KeyC'));kb.up(evt('KeyC'));assert.deepEqual(calls.at(-1),['keyboardSit']);console.log('PASS WASD press/release, overlap, key-repeat, focus, shortcuts, blur and other keys');
const button={closest:selector=>selector==='button'?{}:null};const before=calls.length;assert.ok(kb.down(evt('KeyW',{target:button})));kb.up(evt('KeyW'));assert.ok(calls.slice(before).some(x=>x[0]==='keyboardMove'&&x[1]==='back'));assert.equal(kb.down(evt('Space',{target:button})),false);const blocked=createDesktopKeyboard(()=>mock,()=>false);assert.equal(blocked.down(evt('KeyW')),false);
const harness=fs.readFileSync(new URL('../ar-harness.js',import.meta.url),'utf8');assert.match(harness,/desktopPreview&&mode==="slam"&&placed&&!appearanceOpen\)canvasRef.current\?\.focus/);assert.match(harness,/window.addEventListener\("keydown",down,true\)/);console.log('PASS keyboard available on focused eye/button, native space button activation preserved, dialog blocked, automatic canvas focus');
const bytes=fs.readFileSync(process.argv[2]);globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
async function fixture(){const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');const scene=new T.Scene(),anchor=new T.Group(),heading=new T.Group(),model=g.scene;scene.add(anchor);anchor.add(heading);heading.add(model);const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3());model.position.sub(b.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));scene.updateMatrixWorld(true);return {scene,anchor,heading,model,clips:g.animations};}
const camera=createDesktopInteractionCamera();
for(const [code,dir,angle] of [['KeyW','back',Math.PI],['KeyA','left',-Math.PI/2],['KeyS','front',0],['KeyD','right',Math.PI/2]]){
 const f=await fixture(),ctl=createPersonalityController({...f,desktopOrbitRecovery:true,idlePersonality:true,random:()=>.3});ctl.placedAt(camera);const key=createDesktopKeyboard(()=>ctl);
 const step=n=>{for(let i=0;i<n;i++){key.update(1/60);ctl.update(1/60,camera);f.scene.updateMatrixWorld(true);}};step(30);
 key.down(evt(code));assert.equal(ctl.state,'walking');step(1);key.up(evt(code));step(210);assert.equal(ctl.state,'idle');assert.ok(Math.abs(Math.atan2(Math.sin(f.heading.rotation.y-angle),Math.cos(f.heading.rotation.y-angle)))<.01);const d=new T.Vector3(Math.sin(angle),0,Math.cos(angle)),tap=f.anchor.position.clone();assert.ok(tap.dot(d)>.025,`${dir} tap should walk, not merely turn: ${tap.toArray()}`);
 key.down(evt(code));step(75);const early=f.anchor.position.clone();step(45);assert.ok(f.anchor.position.clone().sub(early).dot(d)>.02,'hold keeps walking');key.up(evt(code));step(100);assert.equal(ctl.state,'idle');const v=f.anchor.position.clone();step(60);assert.ok(f.anchor.position.distanceTo(v)<1e-7,'release stops');assert.ok(v.clone().sub(tap).dot(d)>.09);assert.ok(Math.abs(Math.atan2(Math.sin(f.heading.rotation.y-angle),Math.cos(f.heading.rotation.y-angle)))<.01);ctl.dispose();console.log('PASS',dir,'tap takes step, hold continues, release settles',v.toArray());
}
const f=await fixture(),ctl=createPersonalityController({...f,desktopOrbitRecovery:true,idlePersonality:true,idleRandom:()=>0,random:()=>.3});ctl.placedAt(camera);const key=createDesktopKeyboard(()=>ctl);const step=n=>{for(let i=0;i<n;i++){key.update(1/60);ctl.update(1/60,camera);f.scene.updateMatrixWorld(true);}};step(30);key.down(evt('KeyS'));step(60);key.down(evt('KeyD'));step(120);assert.ok(f.anchor.position.x>.025);assert.ok(Math.abs(f.heading.rotation.y-Math.PI/2)<.01);key.up(evt('KeyS'));key.up(evt('KeyD'));step(120);assert.equal(ctl.state,'idle');console.log('PASS changing held direction steers the existing gait');
ctl.keyboardTurn('front');step(120);const head=f.model.getObjectByName('Head');ctl.setPointerAim(null);step(30);const neutral=head.quaternion.clone();ctl.setPointerAim({x:1,y:0});step(45);assert.ok(head.quaternion.angleTo(neutral)>.15);ctl.setPointerAim(null);step(45);assert.ok(head.quaternion.angleTo(neutral)<.1);ctl.keyboardTurn('back');step(240);ctl.setPointerAim(null);step(60);const back=head.quaternion.clone();ctl.setPointerAim({x:1,y:0});step(60);assert.ok(head.quaternion.angleTo(back)<.1);ctl.keyboardTurn('front');step(240);key.down(evt('KeyC'));key.up(evt('KeyC'));step(10);assert.equal(ctl.activeName,'Sit');
key.down(evt('KeyC'));key.up(evt('KeyC'));step(180);assert.equal(ctl.state,'seated');
key.down(evt('KeyC'));step(60);key.up(evt('KeyC'));assert.equal(ctl.state,'seated');
// The same normalized aim is supplied by mouse, touch hold-drag and device tilt.
ctl.setPointerAim(null);step(60);const seatedNeutral=head.quaternion.clone();
const seatedAnchor=f.anchor.position.clone(),seatedHeading=f.heading.quaternion.clone(),body=f.model.getObjectByName('Chest').quaternion.clone();
ctl.setPointerAim({x:1,y:0});step(45);const seatedRight=head.quaternion.clone();assert.ok(seatedRight.angleTo(seatedNeutral)>.15,'seated Vayn must follow horizontal pointer');
ctl.setPointerAim({x:-1,y:0});step(45);assert.ok(head.quaternion.angleTo(seatedRight)>.3,'seated head follows opposite direction');
ctl.setPointerAim({x:0,y:1});step(45);assert.ok(head.quaternion.angleTo(seatedNeutral)>.12,'seated Vayn must follow vertical pointer');
ctl.setPointerAim(null);step(45);assert.ok(head.quaternion.angleTo(seatedNeutral)<.02,'seated head smoothly settles');
assert.equal(ctl.state,'seated');assert.ok(f.anchor.position.distanceTo(seatedAnchor)<1e-7);assert.ok(f.heading.quaternion.angleTo(seatedHeading)<1e-7);assert.ok(f.model.getObjectByName('Chest').quaternion.angleTo(body)<1e-6);
console.log('PASS seated pointer/touch/tilt follows both axes, settles, and keeps body stationary');
key.down(evt('Space'));assert.equal(ctl.state,'standingUp');step(1);key.up(evt('Space'));
key.down(evt('Space'));key.up(evt('Space'));step(180);assert.equal(ctl.state,'idle');assert.notEqual(ctl.activeName,'Jump_360');
key.down(evt('KeyC'));key.up(evt('KeyC'));step(5);key.down(evt('Space'));key.up(evt('Space'));step(360);assert.equal(ctl.state,'idle');assert.notEqual(ctl.activeName,'Jump_360');
key.down(evt('Space'));key.up(evt('Space'));assert.equal(ctl.activeName,'Jump_360');step(240);ctl.keyboardFall(true);step(240);assert.equal(ctl.state,'lying');ctl.keyboardFall(false);step(300);assert.equal(ctl.state,'idle');ctl.dispose();console.log('PASS front-only pointer, sit-only C, stand-only first Space, jump on a new press, held fall and recovery');
// Seated tracking must retain the same facing and manual-head restrictions.
const seated=await fixture();let manualSelected=false;
const seatedCtl=createPersonalityController({...seated,desktopOrbitRecovery:true,manualHead:{isSelected:()=>manualSelected,beforeMixer(){},afterMixer(){}},random:()=>.3});
const tick=n=>{for(let i=0;i<n;i++)seatedCtl.update(1/60,camera);};
seatedCtl.placedAt(camera);seatedCtl.keyboardTurn('right');tick(240);seatedCtl.keyboardSit();tick(240);assert.equal(seatedCtl.state,'seated');
const seatedHead=seated.model.getObjectByName('Head'),side=seatedHead.quaternion.clone();seatedCtl.setPointerAim({x:1,y:1});tick(60);assert.ok(seatedHead.quaternion.angleTo(side)<.04,'side-facing seated head ignores aim');
seatedCtl.keyboardSpace();tick(240);seatedCtl.keyboardTurn('front');tick(240);seatedCtl.setPointerAim(null);seatedCtl.keyboardSit();tick(240);assert.equal(seatedCtl.state,'seated');
manualSelected=true;tick(60);const selectedHead=seatedHead.quaternion.clone();seatedCtl.setPointerAim({x:1,y:1});tick(60);assert.ok(seatedHead.quaternion.angleTo(selectedHead)<.04,'manual head controls win when seated');seatedCtl.dispose();
console.log('PASS seated facing and manual-head restrictions');

// Aliases share a single held direction; releasing one alias does not stop
// its still-held counterpart or restart the planted gait.
const aliasCalls=[],pageCalls=[];
const aliasCtl={...mock,keyboardMove:d=>aliasCalls.push(d),noteActivity(){}};
const aliasKey=createDesktopKeyboard(()=>aliasCtl,()=>true,d=>{pageCalls.push(d);return true;});
for(const [arrow,key,dir] of [['ArrowUp','KeyW','back'],['ArrowLeft','KeyA','left'],['ArrowDown','KeyS','front'],['ArrowRight','KeyD','right']]){
 aliasKey.down(evt(key));aliasKey.down(evt(arrow));aliasKey.down(evt(arrow,{repeat:true}));aliasKey.up(evt(arrow));aliasKey.up(evt(key));
 assert.deepEqual(aliasCalls.splice(0),[dir,null]);
}
aliasKey.down(evt('ArrowLeft'));aliasKey.down(evt('KeyD'));aliasKey.up(evt('KeyD'));aliasKey.up(evt('ArrowLeft'));assert.deepEqual(aliasCalls.splice(0),['left','right','left',null]);
aliasKey.down(evt('PageUp'));aliasKey.down(evt('PageUp',{repeat:true}));aliasKey.update(.8);aliasKey.up(evt('PageUp'));aliasKey.down(evt('PageDown'));aliasKey.up(evt('PageDown'));assert.deepEqual(pageCalls,[1,-1]);
assert.equal(aliasKey.down(evt('PageUp',{target:{closest:()=>({})}})),false);assert.equal(aliasKey.down(evt('PageDown',{shiftKey:true})),false);
assert.match(harness,/createDesktopWheel\(requestDesktopStep\)/);assert.match(harness,/\(\)=>!settingsOpenRef\.current&&!musicActiveRef\.current,requestDesktopStep,randomizeColors,\(\)=>!settingsOpenRef\.current\)/);
console.log('PASS arrow/WASD aliases, mixed held direction, one Page Up/Down pulse per key press, same wheel callback, editable/shortcut protection');

// Both Shift keys share the same one-shot color shortcut; no repeat, motion
// request, or interception of editor/modified shortcuts.
let colorCount=0,allowed=true;
const colorCalls=[];
const colorKeyboard=createDesktopKeyboard(()=>({...mock,noteActivity:()=>colorCalls.push("activity"),keyboardMove:d=>colorCalls.push(d)}),()=>allowed,()=>false,()=>{colorCount++;return true;});
assert.ok(colorKeyboard.down(evt("ShiftLeft",{shiftKey:true})));
colorKeyboard.down(evt("ShiftLeft",{repeat:true,shiftKey:true}));colorKeyboard.update(.8);
colorKeyboard.down(evt("ShiftRight",{shiftKey:true}));colorKeyboard.up(evt("ShiftLeft"));colorKeyboard.up(evt("ShiftRight"));
assert.equal(colorCount,1);assert.deepEqual(colorCalls,[]);
colorKeyboard.down(evt("ShiftRight",{shiftKey:true}));colorKeyboard.up(evt("ShiftRight"));assert.equal(colorCount,2);
assert.equal(colorKeyboard.down(evt("ShiftLeft",{target:{closest:()=>({})}})),false);
assert.equal(colorKeyboard.down(evt("ShiftLeft",{ctrlKey:true})),false);
allowed=false;assert.equal(colorKeyboard.down(evt("ShiftLeft")),false);allowed=true;
colorKeyboard.down(evt("ShiftLeft"));colorKeyboard.clear();assert.equal(colorCount,3);
colorKeyboard.down(evt("KeyW"));colorKeyboard.down(evt("ShiftLeft"));colorKeyboard.up(evt("ShiftLeft"));colorKeyboard.up(evt("KeyW"));
assert.equal(colorCount,4);assert.deepEqual(colorCalls.filter(x=>x!=="activity"),["back",null]);
console.log("PASS one generated gradient per Shift gesture, input protection, and uninterrupted walking");

// AG's music gate blocks movement while the separate color gate remains usable.
let movementAllowed=false,colorsAllowed=true,colorDuringDance=0;
const musicGate=createDesktopKeyboard(()=>mock,()=>movementAllowed,()=>false,()=>{colorDuringDance++;return true;},()=>colorsAllowed);
assert.equal(musicGate.down(evt("KeyW")),false);
assert.equal(musicGate.down(evt("ShiftLeft",{shiftKey:true})),true);
musicGate.up(evt("ShiftLeft"));
assert.equal(colorDuringDance,1);
colorsAllowed=false;
assert.equal(musicGate.down(evt("ShiftLeft",{shiftKey:true})),false);
console.log("PASS music movement gate does not block allowed color shortcut");
