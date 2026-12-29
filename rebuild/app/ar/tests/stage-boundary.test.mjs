import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {createPersonalityController} from "../ar-personality-controller.mjs";
import {DANCE_OPTIONS} from "../ar-dances.mjs";
import {createDesktopInteractionCamera,fitDesktopPreviewCamera} from "../ar-desktop-preview.mjs";
import {createRobotHorizontalBounds,stageRails,stageCorrection,limitStageStride,COMPACT_POSE_WIDTH} from "../ar-stage-boundary.mjs";
import {createVaynObjects} from "../ar-objects.mjs";
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
const bytes=fs.readFileSync(process.argv[2]);
const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
const scene=new T.Scene(),anchor=new T.Group(),heading=new T.Group(),model=g.scene;scene.add(anchor);anchor.add(heading);heading.add(model);
const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());model.position.sub(box.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));scene.updateMatrixWorld(true);
let head,headMesh;model.traverse(o=>{if(o.isBone&&o.name==="Head"&&o.parent.name==="Neck")head=o;if(o.isMesh&&o.name==="Head_1")headMesh=o;});
const objects=createVaynObjects(head,headMesh,model.getObjectByName("Chest"));
assert.ok(objects.ready);objects.select(["crown","backpack"],{immediate:true});
const bounds=createRobotHorizontalBounds(model);
const cam=createDesktopInteractionCamera(),tracking=createDesktopInteractionCamera();
let maxWidth=0;
const railsFor=(w,h,z)=>{fitDesktopPreviewCamera(cam,w,h,z);return stageRails(cam,w);};
let rails=railsFor(320,568,120),cached=null;
const correct=()=>{
 const b=bounds.sample();maxWidth=Math.max(maxWidth,b.max-b.min);assert.ok(b.max-b.min<=COMPACT_POSE_WIDTH,"pose must fit maximum safe width");
 const dx=stageCorrection(b,rails);
 if(dx){anchor.position.x+=dx;c.translateWalkX(dx);anchor.updateMatrixWorld(true);}
 cached={min:b.min+dx,max:b.max+dx};
 assert.ok(cached.min>=rails.left-1e-7&&cached.max<=rails.right+1e-7,JSON.stringify({cached,rails}));
 return dx;
};
const c=createPersonalityController({model,heading,anchor,clips:g.animations,desktopOrbitRecovery:true,random:()=>.2,danceRandom:()=>.2,limitStride:(_at,dir,sign,stride)=>limitStageStride(cached,rails,dir,sign,stride)});
c.placedAt(tracking);
for(const [w,h] of [[320,568],[390,844],[768,1024],[844,390],[1024,2000],[1280,720],[1920,1080],[3840,2160]]){
 for(const zoom of [75,100,120]){
  rails=railsFor(w,h,zoom);
  assert.ok(rails.right-rails.left>=COMPACT_POSE_WIDTH-1e-7);
  assert.ok(Math.abs((rails.left-cam.left)/(cam.right-cam.left)*w-25)<1e-6);
 }
}
assert.ok(stageRails(cam,1920,false),"desktop rails must not be disabled");
rails=railsFor(320,568,120);
for(const dir of ["left","right"]){
 c.reset();anchor.position.set(0,0,0);c.placedAt(tracking);correct();
 c.keyboardMove(dir);let peak=0,maxFrame=0;
 for(let i=0;i<420;i++){const before=anchor.position.x;c.update(1/60,tracking);correct();peak=Math.max(peak,Math.abs(anchor.position.x));maxFrame=Math.max(maxFrame,Math.abs(anchor.position.x-before));}
 assert.equal(c.state,"idle","held outward walk must settle at rail");assert.ok(peak>.025,"Vayn can actually travel");
 assert.ok(maxFrame<.016,"no teleport in held walk");
 c.keyboardMove(null);
 const at=anchor.position.x;c.keyboardMove(dir==="left"?"right":"left");for(let i=0;i<90;i++){c.update(1/60,tracking);correct();}
 c.keyboardMove(null);assert.ok(dir==="left"?anchor.position.x>at+.02:anchor.position.x<at-.02,"walk away from edge");
 console.log("PASS",dir,"bounded walking and reverse",peak,maxFrame);
}
// Each action starts at a rail rather than relying on the center position.
// Exercise all facing directions, both edges and all dances/actions, then
// check complete rendered bounds after every pose/transition.
for(const [w,h] of [[320,568],[1920,1080]]){
rails=railsFor(w,h,120);
for(const dir of ["front","left","right","back"]){
 for(const name of ["Jump_360","Front_Flip","Back_Flip","Sit","Fall_Back",...DANCE_OPTIONS.map(x=>x.name)]){
  c.reset();anchor.position.set(0,0,0);c.placedAt(tracking);c.request(dir);
  for(let i=0;i<100;i++)c.update(1/60,tracking);
  const b=bounds.sample();anchor.position.x+=dir==="left"||dir==="back"?rails.left-b.min:rails.right-b.max;anchor.updateMatrixWorld(true);correct();
  c.request(name);
  for(let i=0;i<290;i++){c.update(1/60,tracking);correct();}
  if(name==="Sit"||name==="Fall_Back"){
   c.request(name==="Sit"?"Stand_Up":"Get_Up");
   for(let i=0;i<240;i++){c.update(1/60,tracking);correct();}
  }
 }
 console.log("PASS all actions and dances near edge facing",dir,w,h);
}
}
// Validate that packed support contains exact currently posed source geometry
// (including active morphs) as computed by Three, independent of fur margin.
model.updateWorldMatrix(true,true);model.updateMatrixWorld(true);const b=bounds.sample(),point=new T.Vector3();
model.traverse(mesh=>{
 if(!mesh.isMesh||mesh.userData.cgFurShell)return;
 for(let i=0;i<mesh.geometry.attributes.position.count;i++){
  mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld);
  assert.ok(point.x>=b.min&&point.x<=b.max,"posed vertex escaped packed bounds");
 }
});
console.log("PASS stage margins, actual rig mesh support, all animations and rail fit; max posed width",maxWidth);
