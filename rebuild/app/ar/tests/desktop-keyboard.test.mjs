import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {createDesktopKeyboard} from '../ar-desktop-input.mjs';
import {createWalkController} from '../ar-walk-controller.mjs';
import {createPersonalityController} from '../ar-personality-controller.mjs';
import {createDesktopInteractionCamera} from '../ar-desktop-preview.mjs';
const evt=(code,extra={})=>({code,preventDefault(){this.prevented=true;},...extra});
const calls=[];const mock=Object.fromEntries(['noteActivity','keyboardTurn','keyboardWalk','keyboardSit','keyboardFall','request'].map(n=>[n,(...a)=>calls.push([n,...a])]));
const kb=createDesktopKeyboard(()=>mock);
kb.down(evt('KeyW'));kb.update(.1);kb.up(evt('KeyW'));assert.deepEqual(calls.filter(x=>x[0]!=='noteActivity'),[['keyboardTurn','back']]);
kb.down(evt('KeyA'));kb.update(.26);kb.down(evt('KeyA',{repeat:true}));kb.update(2);kb.up(evt('KeyA'));assert.equal(calls.filter(x=>x[0]==='keyboardWalk').length,1);assert.deepEqual(calls.filter(x=>x[0]==='keyboardWalk').at(-1),['keyboardWalk','left']);
kb.down(evt('ControlLeft'));kb.update(.26);kb.clear();assert.deepEqual(calls.filter(x=>x[0]==='keyboardFall').slice(-2),[['keyboardFall',true],['keyboardFall',false]]);
assert.equal(kb.down(evt('KeyD',{target:{closest:()=>({})}})),false);assert.equal(kb.down(evt('KeyC',{ctrlKey:true})),false);
kb.down(evt('Space'));kb.up(evt('Space'));assert.deepEqual(calls.at(-1),['request','Jump_360']);kb.down(evt('KeyC'));kb.up(evt('KeyC'));assert.deepEqual(calls.at(-1),['keyboardSit']);
console.log('PASS keyboard short/hold, one-shot, repeats, focus, shortcuts, blur and release');
const bytes=fs.readFileSync(process.argv[2]);globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
async function fixture(){
 const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');const scene=new T.Scene(),anchor=new T.Group(),heading=new T.Group(),model=g.scene;scene.add(anchor);anchor.add(heading);heading.add(model);
 const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3());model.position.sub(b.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));scene.updateMatrixWorld(true);return {scene,anchor,heading,model,clips:g.animations};
}
const camera=createDesktopInteractionCamera();
const gait=await fixture(),steps=[];const walk=createWalkController({...gait,onStep:s=>steps.push(s)});walk.rememberPlacement();walk.setIntent(1);walk.start({fixedSteps:3});for(let i=0;i<180;i++){walk.restore();walk.update(1/60,camera);}assert.deepEqual(steps,[{number:1,final:false},{number:2,final:false},{number:3,final:true}]);assert.equal(walk.active,false);console.log('PASS exactly three footfalls, finishing with a planted stance');
const direct=await fixture();const directCtl=createPersonalityController({...direct,desktopOrbitRecovery:true,idlePersonality:true});directCtl.placedAt(camera);const directKey=createDesktopKeyboard(()=>directCtl);directKey.down(evt('KeyW'));for(let i=0;i<440;i++){directKey.update(1/60);directCtl.update(1/60,camera);direct.scene.updateMatrixWorld(true);if(directCtl.state==='walking')assert.ok(Math.abs(Math.abs(direct.heading.rotation.y)-Math.PI)<.01,'must finish 180° turn before walking');}assert.ok(direct.anchor.position.z<-.025);directKey.up(evt('KeyW'));directCtl.dispose();console.log('PASS fresh hold turns fully before walking');
for(const [code,dir,angle] of [['KeyW','back',Math.PI],['KeyA','left',-Math.PI/2],['KeyS','front',0],['KeyD','right',Math.PI/2]]){
 const f=await fixture();const ctl=createPersonalityController({...f,desktopOrbitRecovery:true,idlePersonality:true,random:()=>.3});ctl.placedAt(camera);const key=createDesktopKeyboard(()=>ctl);
 const step=n=>{for(let i=0;i<n;i++){key.update(1/60);ctl.update(1/60,camera);f.scene.updateMatrixWorld(true);}};
 key.down(evt(code));step(1);key.up(evt(code));step(240);assert.equal(ctl.state,'idle');assert.ok(Math.abs(Math.atan2(Math.sin(f.heading.rotation.y-angle),Math.cos(f.heading.rotation.y-angle)))<.01);assert.ok(f.anchor.position.length()<1e-7,'tap must not move');
 key.down(evt(code));step(240);assert.equal(ctl.state,'idle');const v=f.anchor.position.clone();assert.ok(v.length()>.025,`${dir} walk displacement ${v.length()}`);assert.ok(v.dot(new T.Vector3(Math.sin(angle),0,Math.cos(angle)))>v.length()*.95);step(120);key.up(evt(code));assert.ok(f.anchor.position.distanceTo(v)<1e-7,'hold must not repeat');assert.ok(Math.abs(Math.atan2(Math.sin(f.heading.rotation.y-angle),Math.cos(f.heading.rotation.y-angle)))<.01);ctl.dispose();console.log('PASS',dir,'tap orientation, fixed walk displacement',v.toArray());
}
const f=await fixture();const ctl=createPersonalityController({...f,desktopOrbitRecovery:true,idlePersonality:true,idleRandom:()=>0,random:()=>.3});ctl.placedAt(camera);
const step=n=>{for(let i=0;i<n;i++){ctl.update(1/60,camera);f.scene.updateMatrixWorld(true);}};
const head=f.model.getObjectByName('Head');ctl.setPointerAim(null);step(30);const neutral=head.quaternion.clone();ctl.setPointerAim({x:1,y:0});step(45);assert.ok(head.quaternion.angleTo(neutral)>.15);assert.ok(Math.abs(f.heading.rotation.y)<.001);ctl.setPointerAim(null);step(45);assert.ok(head.quaternion.angleTo(neutral)<.1);
ctl.keyboardTurn('back');step(240);ctl.setPointerAim(null);step(60);const back=head.quaternion.clone();ctl.setPointerAim({x:1,y:0});step(60);assert.ok(head.quaternion.angleTo(back)<.1);ctl.keyboardTurn('front');step(240);
ctl.keyboardSit();step(180);assert.equal(ctl.state,'seated');ctl.keyboardSit();step(180);assert.equal(ctl.state,'idle');ctl.request('Jump_360');assert.equal(ctl.activeName,'Jump_360');step(240);
ctl.keyboardFall(true);step(240);assert.equal(ctl.state,'lying');ctl.keyboardFall(false);step(300);assert.equal(ctl.state,'idle');ctl.dispose();console.log('PASS front-only mouse head motion, sit toggle, jump and held fall/recovery');
