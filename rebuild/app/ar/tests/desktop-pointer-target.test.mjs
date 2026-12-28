import * as T from "three";
import assert from "node:assert/strict";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import fs from "node:fs";
import {cursorMode,createStudioCursor} from "../ar-studio-cursor.mjs";
import {pickRobotRegion,desktopCursorState} from "../ar-pointer-target.mjs";
import {createDesktopInteractionCamera,fitDesktopPreviewCamera} from "../ar-desktop-preview.mjs";
assert.deepEqual(desktopCursorState({ready:false,overCanvas:true,region:"head"}),{visible:false,hot:false});
assert.deepEqual(desktopCursorState({ready:true,overCanvas:true,region:"head"}),{visible:true,hot:true});
assert.deepEqual(desktopCursorState({ready:true,overCanvas:true,region:null}),{visible:true,hot:false});
assert.deepEqual(desktopCursorState({ready:true,overCanvas:false,region:"head"}),{visible:false,hot:false});
const css=fs.readFileSync(new URL("../ar.module.css",import.meta.url),"utf8");
assert.match(css,/\.arCanvas:focus, \.arCanvas:focus-visible \{ outline: none; \}/);
assert.match(css,/studioCursor\[data-mode="environment"\] \{ mix-blend-mode: difference; \}/);
assert.match(css,/studioCursor \{[^}]*mix-blend-mode: normal;/s);
assert.match(css,/studioCursor\[data-mode="nav"\] \{ mix-blend-mode: difference; \}/);
assert.match(css,/data-mode="nav"\] \.studioCursorDot \{[^}]*background: var\(--neutral-white\);[^}]*scale\(\.6666667\)/);
assert.match(css,/studioCursorDot \{[^}]*width: 24px;[^}]*height: 24px;[^}]*scale\(\.5\);[^}]*transition: transform 160ms/s);
assert.match(css,/data-mode="vayn"[^}]*scale\(1\)/);
assert.match(css,/data-mode="ui"[^}]*scale\(\.6666667\)/);
assert.doesNotMatch(css,/studioCursor \{[^}]*transition:/s);
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
const move=harness.slice(harness.indexOf("function handleDesktopPointerMove"),harness.indexOf("function handleDesktopPointerEnd"));
assert.doesNotMatch(move,/refreshDesktopCursor|getRobotRegionAt/);
assert.match(harness,/if\(desktop\)refreshDesktopCursor\(now\)/);
const cursorCanvas={closest:()=>null}, other={closest:()=>null};
const ui=selector=>({closest:selectors=>selectors.includes(selector)?{}:null});
for(const selector of ["[role=\"dialog\"]","button","[data-typebox]","[data-type-box]","[data-cta]","[data-vayn-cursor-solid]"]){
  assert.equal(cursorMode(ui(selector),cursorCanvas,true),"ui");
}
const navControl=(type,disabled=false,inNav=true)=>{
  const control={matches:selector=>disabled&&selector.includes(":disabled"),closest:selector=>inNav&&selector.includes('nav[aria-label="Main navigation"]')?{}:null};
  return {closest:selector=>selector.includes(type)?control:selector.includes("[data-vayn-cursor-solid]")?{}:null};
};
for(const type of ["button","a[href]",'[role="button"]','[role="link"]']){
  assert.equal(cursorMode(navControl(type),cursorCanvas,false),"nav");
  assert.equal(cursorMode(navControl(type,true),cursorCanvas,false),"ui");
  assert.equal(cursorMode(navControl(type,false,false),cursorCanvas,false),"ui");
}
assert.equal(cursorMode(ui("[data-vayn-cursor-solid]"),cursorCanvas,true),"ui"); // blank navbar
assert.equal(cursorMode(cursorCanvas,cursorCanvas,false),"environment");
assert.equal(cursorMode(cursorCanvas,cursorCanvas,true),"vayn");
assert.equal(cursorMode(other,cursorCanvas,true),"environment");
let ready=true,hot=false;
const surface={dataset:{},contains:target=>target!==null},dot={dataset:{},style:{},hidden:true};
const cursor=createStudioCursor({surface,dot,canvas:cursorCanvas,isReady:()=>ready,isHot:()=>hot});
const mouse=(target,x,y)=>cursor.move({target,clientX:x,clientY:y,pointerType:"mouse"});
mouse(cursorCanvas,12,34);
assert.equal(dot.style.transform,"translate3d(12px, 34px, 0)");
assert.equal(dot.dataset.mode,"environment");assert.equal(dot.hidden,false);assert.equal(surface.dataset.studioCursor,"active");
hot=true;cursor.refresh();
assert.equal(dot.dataset.mode,"vayn");assert.equal(dot.style.transform,"translate3d(12px, 34px, 0)");
mouse(ui("button"),99,88);assert.equal(dot.dataset.mode,"ui");assert.equal(dot.style.transform,"translate3d(99px, 88px, 0)");
mouse(navControl("button"),100,85);assert.equal(dot.dataset.mode,"nav");assert.equal(dot.style.transform,"translate3d(100px, 85px, 0)");
mouse(ui("[data-cta]"),101,86);assert.equal(dot.dataset.mode,"ui");
mouse(other,3,4);assert.equal(dot.dataset.mode,"environment");
cursor.move({pointerType:"touch",target:cursorCanvas,clientX:50,clientY:50});
assert.equal(dot.hidden,true);assert.equal(surface.dataset.studioCursor,undefined);
mouse(cursorCanvas,55,66);ready=false;cursor.refresh();assert.equal(dot.hidden,true);
ready=true;mouse(cursorCanvas,77,88);cursor.hide();assert.equal(dot.hidden,true);
console.log("PASS Difference environment and clickable navbar cursor; solid other UI and Vayn; immediate coordinates and 12/24/16px sizing");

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
