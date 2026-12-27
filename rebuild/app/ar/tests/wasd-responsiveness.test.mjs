import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {createPersonalityController} from '../ar-personality-controller.mjs';
import {createDesktopInteractionCamera} from '../ar-desktop-preview.mjs';
const bytes=fs.readFileSync(process.argv[2]);globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
const cam=createDesktopInteractionCamera();
async function fixture(){const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');const scene=new T.Scene(),anchor=new T.Group(),heading=new T.Group(),model=g.scene;scene.add(anchor);anchor.add(heading);heading.add(model);const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3());model.position.sub(b.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));scene.updateMatrixWorld(true);return {scene,anchor,heading,model,clips:g.animations};}
for(const [name,yaw] of [['front',0],['left',-Math.PI/2],['right',Math.PI/2],['back',Math.PI]]){
 const f=await fixture();const c=createPersonalityController({...f,desktopOrbitRecovery:true,idlePersonality:true,random:()=>.2});c.placedAt(cam);for(let i=0;i<30;i++)c.update(1/60,cam);
 const orig=f.anchor.position.clone(),root=f.model.getObjectByName('Root'),rootStart=root.getWorldPosition(new T.Vector3()),direction=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
 c.keyboardMove(name);let motion=0,directed=0,rootMotion=0,maxFrame=0,maxYaw=0;let prev=f.anchor.position.clone(),prevYaw=f.heading.rotation.y;
 for(let i=1;i<=65;i++){
  c.update(1/60,cam);f.scene.updateMatrixWorld(true);const pos=f.anchor.position.clone();const r=root.getWorldPosition(new T.Vector3());
  if(!motion&&(pos.distanceTo(orig)>.001||Math.abs(f.heading.rotation.y)>.015))motion=i;
  if(!directed&&pos.clone().sub(orig).dot(direction)>.003)directed=i;
  if(!rootMotion&&r.distanceTo(rootStart)>.001)rootMotion=i;
  maxFrame=Math.max(maxFrame,pos.distanceTo(prev));maxYaw=Math.max(maxYaw,Math.abs(Math.atan2(Math.sin(f.heading.rotation.y-prevYaw),Math.cos(f.heading.rotation.y-prevYaw))));prev=pos;prevYaw=f.heading.rotation.y;
 }
 console.log(name,'first motion ms',Math.round(motion*1000/60),'visible root ms',Math.round(rootMotion*1000/60),'directional ms',Math.round(directed*1000/60),'max frame',maxFrame.toFixed(4),'max yaw',maxYaw.toFixed(3));
 if(!process.env.BASELINE){assert.ok(motion>0&&motion<=5);assert.ok(rootMotion>0&&rootMotion<=7);assert.ok(directed>0&&directed<=(name==="back"?33:15));assert.ok(maxFrame<.012);assert.ok(maxYaw<.26);}
 c.keyboardMove(null);for(let i=0;i<90;i++)c.update(1/60,cam);assert.equal(c.state,'idle');c.dispose();
}
const harness=fs.readFileSync(new URL('../ar-harness.js',import.meta.url),'utf8');const css=fs.readFileSync(new URL('../ar.module.css',import.meta.url),'utf8');if(!process.env.BASELINE){assert.match(harness,/mode!=="idle"\|\|desktopAutoStartedRef.current/);assert.match(harness,/desktopAutoStartedRef.current=true;startAr\(\)/);assert.match(harness,/if \(!desktop\) \{\s*try \{await requestMotionPermissionIfNeeded\(\)/);assert.match(harness,/\{mode === "error" &&/);assert.match(harness,/const desktop = !CAMERA_AR_ENABLED \|\| isDesktopPreviewViewport\(\)/);assert.match(css,/\.centerCard\[data-auto-launch="true"\] \{ display: none; \}/);console.log('PASS desktop auto start, error retry, mobile permission guard, no start-card flash');}
