import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {createDesktopInteractionCamera,fitDesktopPreviewCamera,studioLaunchShadowY} from "../ar-desktop-preview.mjs";
import {heroWalkDepthRails,depthCorrection,limitDepthStride} from "../ar-stage-boundary.mjs";
import {createPersonalityController} from "../ar-personality-controller.mjs";
const cam=createDesktopInteractionCamera(),tracking=createDesktopInteractionCamera();
for(const [w,h] of [[320,568],[390,844],[768,1024],[844,390],[1024,768],[1440,900],[1920,1080],[3840,2160]]){
  for(const zoom of [75,100,120]){
    fitDesktopPreviewCamera(cam,w,h,zoom);
    const bottom=h/2+Math.max(36,2*(studioLaunchShadowY(cam,h)-h/2-24))/2;
    const r=heroWalkDepthRails(cam,h,bottom);
    const px=z=>(1-new T.Vector3(0,.002,z-.046).project(cam).y)*h/2;
    assert.ok(Math.abs(px(r.back)-bottom-16)<1e-7);
    assert.ok(Math.abs(px(r.front)-bottom-48)<1e-7);
    assert.ok(r.back<=0&&r.front>=0,"launch in walking lane");
    assert.equal(limitDepthStride({z:r.back},r,{z:-1},1,.1),0);
    assert.equal(limitDepthStride({z:r.front},r,{z:1},1,.1),0);
    assert.equal(limitDepthStride({z:r.back},r,{z:0},1,.1),.1);
    assert.ok(Math.abs(depthCorrection(r.back-.1,r)-.1)<1e-7);
    assert.ok(Math.abs(depthCorrection(r.front+.1,r)+.1)<1e-7);
  }
}
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
const bytes=fs.readFileSync(process.argv[2]);
const {scene:model,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
const scene=new T.Scene(),anchor=new T.Group(),heading=new T.Group();
scene.add(anchor);anchor.add(heading);heading.add(model);
const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
model.position.sub(box.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));scene.updateMatrixWorld(true);
let rails;
const c=createPersonalityController({model,heading,anchor,clips:animations,desktopOrbitRecovery:true,limitStride:(at,dir,sign,stride)=>limitDepthStride(at,rails,dir,sign,stride)});
function tick(){
  const before=anchor.position.z;
  c.update(1/60,tracking);
  const dz=depthCorrection(anchor.position.z,rails);
  if(dz){anchor.position.z+=dz;c.translateWalkZ(dz);anchor.updateMatrixWorld(true);}
  assert.ok(anchor.position.z>=rails.back-1e-8&&anchor.position.z<=rails.front+1e-8);
  assert.ok(Math.abs(anchor.position.z-before)<.025,"no frame teleport");
}
for(const [w,h] of [[390,844],[844,390],[1920,1080]]){
  fitDesktopPreviewCamera(cam,w,h,100);
  const bottom=studioLaunchShadowY(cam,h)-24;
  rails=heroWalkDepthRails(cam,h,bottom);
  c.reset();anchor.position.set(0,0,0);c.placedAt(tracking);
  c.keyboardMove("back");
  for(let i=0;i<360;i++)tick();
  assert.ok(anchor.position.z<-.005,"backwards walking travels");
  assert.equal(c.state,"idle","back rail settles");
  c.keyboardMove(null);
  const back=anchor.position.z;
  c.keyboardMove("front");
  for(let i=0;i<360;i++)tick();
  assert.ok(anchor.position.z>back+.015,"frontwards walk away from back rail");
  assert.equal(c.state,"idle","front rail settles");
  c.keyboardMove(null);
}
console.log("PASS 16px/32px projected lane at eight screen sizes and zooms; actual rig front/back gait settles and reverses");
