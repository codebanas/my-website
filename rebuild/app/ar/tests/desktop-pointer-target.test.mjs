import * as T from "three";
import assert from "node:assert/strict";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import fs from "node:fs";
import {pickRobotRegion,desktopCursorState} from "../ar-pointer-target.mjs";
import {createDesktopInteractionCamera,fitDesktopPreviewCamera} from "../ar-desktop-preview.mjs";
assert.deepEqual(desktopCursorState({ready:false,overCanvas:true,region:"head"}),{visible:false,hot:false});
assert.deepEqual(desktopCursorState({ready:true,overCanvas:true,region:"head"}),{visible:true,hot:true});
assert.deepEqual(desktopCursorState({ready:true,overCanvas:true,region:null}),{visible:true,hot:false});
assert.deepEqual(desktopCursorState({ready:true,overCanvas:false,region:"head"}),{visible:false,hot:false});
const css=fs.readFileSync(new URL("../ar.module.css",import.meta.url),"utf8");
for(let size=8;size<=16;size++){assert.match(css,new RegExp("--dot-"+size+": url"));for(const token of ["FAFAFA","000000"])assert.ok(css.includes("r=%27"+size/2+"%27 fill=%27%23"+token+"%27"));}
assert.match(css,/\.arCanvas:focus, \.arCanvas:focus-visible \{ outline: none; \}/);
assert.match(css,/dotGrow 160ms/);assert.match(css,/dotShrink 160ms/);
assert.doesNotMatch(css,/mix-blend-mode|--brand-blue/);
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
assert.doesNotMatch(harness,/desktopCursorRef|style\.cursor|dot\.style/);
const move=harness.slice(harness.indexOf("function handleDesktopPointerMove"),harness.indexOf("function handleDesktopPointerEnd"));
assert.doesNotMatch(move,/refreshDesktopCursor|getRobotRegionAt/);
assert.match(harness,/if\(desktop\)refreshDesktopCursor\(now\)/);
console.log("PASS native white 8–16px cursor with centered hotspot, no JS position or canvas outline");

const rect={left:24,top:16,width:960,height:600},camera=createDesktopInteractionCamera(),raycaster=new T.Raycaster();
fitDesktopPreviewCamera(camera,rect.width,rect.height,100);
const anchor=new T.Group(),model=new T.Group();anchor.add(model);
const mesh=new T.Mesh(new T.BoxGeometry(.08,.08,.08),new T.MeshBasicMaterial());
mesh.name="Head";mesh.position.y=.125;model.add(mesh);
const at=(x,y)=>pickRobotRegion({model,anchor,raycaster,camera,rect,x,y});
const screen=p=>{const v=p.clone().project(camera);return [rect.left+(1+v.x)*rect.width/2,rect.top+(1-v.y)*rect.height/2]};
assert.equal(at(...screen(new T.Vector3(0,.125,0))),"head");
assert.equal(at(rect.left+2,rect.top+2),null);
assert.equal(at(rect.left-1,rect.top),null);
mesh.visible=false;assert.equal(at(...screen(new T.Vector3(0,.125,0))),null);
mesh.visible=true;mesh.position.x=.11;
assert.equal(at(...screen(new T.Vector3(0,.125,0))),null);
assert.equal(at(...screen(new T.Vector3(.11,.125,0))),"head");

if(process.argv[2]){
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
 const bytes=fs.readFileSync(process.argv[2]),g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
 anchor.clear();anchor.add(g.scene);
 const box=new T.Box3().setFromObject(g.scene),size=box.getSize(new T.Vector3());
 g.scene.position.sub(box.getCenter(new T.Vector3()));g.scene.position.y+=size.y/2;
 anchor.scale.setScalar(.25/Math.max(...size.toArray()));anchor.updateMatrixWorld(true);
 const hit=(x,y)=>pickRobotRegion({model:g.scene,anchor,raycaster,camera,rect,x,y});
 for(const yaw of [0,Math.PI/2,Math.PI]){
   anchor.rotation.y=yaw;anchor.updateMatrixWorld(true);
   const head=g.scene.getObjectByName("Head");const p=head.getWorldPosition(new T.Vector3());
   assert.equal(hit(...screen(p)),"head");
   assert.equal(hit(rect.left+2,rect.top+2),null);
 }
 anchor.rotation.y=0;anchor.updateMatrixWorld(true);
 fitDesktopPreviewCamera(camera,rect.width,rect.height,100);
 const mixer=new T.AnimationMixer(g.scene);mixer.clipAction(g.animations.find(c=>c.name==="Fall_Back")).setLoop(T.LoopOnce,1).play();mixer.update(.7);anchor.updateMatrixWorld(true);
 const head=g.scene.getObjectByName("Head");assert.ok(hit(...screen(head.getWorldPosition(new T.Vector3()))),"falling silhouette is clickable even when another limb occludes the head");
 console.log("PASS decoded robot posed head hit and outside miss at front/side/back and falling");
}
console.log("PASS cursor state, exact hit, visibility, moving target, outside and offset canvas");
