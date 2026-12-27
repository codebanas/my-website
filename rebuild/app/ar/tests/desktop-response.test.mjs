import * as T from "three";
import assert from "node:assert/strict";
import {createTapBurst} from "../ar-limb-poke.mjs";
import {createMobileRobotLook} from "../ar-mobile-realism.mjs";
function simulate(options){
 let clock=0,next=0,timers=new Map(),events=[];
 const burst=createTapBurst({...options,onSingle:r=>events.push([clock,r]),onDouble:()=>events.push([clock,"front"]),onTriple:()=>events.push([clock,"back"]),
 setTimer:(fn,ms)=>{timers.set(++next,{fn,at:clock+ms});return next;},clearTimer:id=>timers.delete(id)});
 const advance=ms=>{
  const end=clock+ms;
  for(;;){const next=[...timers.entries()].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;clock=next[1].at;timers.delete(next[0]);next[1].fn();}
  clock=end;
 };
 return {burst,advance,events};
}
{
 const {burst,advance,events}=simulate({delay:220,immediateSingle:true,immediateTriple:true});
 burst.tap("arm_L");assert.deepEqual(events,[[0,"arm_L"]]);advance(300);assert.equal(events.length,1);
 burst.tap("body");advance(100);burst.tap("body");advance(219);assert.equal(events.length,1);advance(1);assert.deepEqual(events.at(-1),[620,"front"]);
 burst.tap("leg_R");assert.deepEqual(events.at(-1),[620,"leg_R"]);advance(100);burst.tap("body");advance(100);burst.tap("body");
 assert.deepEqual(events.at(-1),[820,"back"]);advance(1000);assert.equal(events.length,4);
 burst.tap("body");burst.cancel();advance(300);assert.equal(events.length,4);
}
{
 const {burst,advance,events}=simulate({});
 burst.tap("arm_R");advance(319);assert.equal(events.length,0);advance(1);assert.deepEqual(events,[[320,"arm_R"]]);
 burst.tap("leg_L");advance(100);burst.tap("body");advance(100);burst.tap("body");advance(319);assert.equal(events.length,1);advance(1);assert.deepEqual(events.at(-1),[840,"back"]);
}
for(const contactShadows of [false,true]){
 const scene=new T.Scene(),anchor=new T.Group(),model=new T.Group(),env=new T.Texture();scene.environment=env;scene.add(anchor);anchor.add(model);
 for(const name of ["LowerLeg_L","LowerLeg_R","Spine","Head"]){const b=new T.Bone();b.name=name;model.add(b);}
 const look=createMobileRobotLook({scene,reflection:false,contactShadows});
 assert.equal(look.shadows.length,contactShadows?3:0);
 assert.equal(scene.children.filter(o=>o.isMesh).length,contactShadows?3:0);
 look.bind(model,anchor);look.update(1/60,{placed:true});
 assert.equal(look.lights.hemi.intensity,.85);assert.equal(look.lights.key.intensity,1.8);assert.equal(scene.environment,env);
 assert.ok(look.shadows.every(o=>o.visible));look.update(1/60,{placed:false});assert.ok(look.shadows.every(o=>!o.visible));
 look.dispose();assert.equal(scene.children.filter(o=>o.isMesh||o.isLight).length,0);assert.equal(scene.environment,env);env.dispose();
}
console.log("PASS immediate desktop limb/triple, shortened double, original mobile timing, shadow allocation, lights and disposal");

if(process.argv[2]){
 const {GLTFLoader}=await import("three/examples/jsm/loaders/GLTFLoader.js");
 const {readFileSync}=await import("node:fs");
 const {createPersonalityController}=await import("../ar-personality-controller.mjs");
 const {createDesktopInteractionCamera}=await import("../ar-desktop-preview.mjs");
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}});
 const bytes=readFileSync(process.argv[2]),g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
 const scene=new T.Scene(),anchor=new T.Group(),heading=new T.Group(),model=g.scene;scene.add(anchor);anchor.add(heading);heading.add(model);
 const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());model.position.sub(box.getCenter(new T.Vector3()));model.position.y+=size.y/2;anchor.scale.setScalar(.25/Math.max(...size.toArray()));scene.updateMatrixWorld(true);
 const camera=createDesktopInteractionCamera(),ctl=createPersonalityController({model,heading,anchor,clips:g.animations,desktopOrbitRecovery:true,random:()=>.2});
 ctl.placedAt(camera);const step=n=>{for(let i=0;i<n;i++){ctl.update(1/60,camera);scene.updateMatrixWorld(true);}};
 let pending=null;
 const burst=createTapBurst({delay:220,immediateSingle:true,immediateTriple:true,setTimer:fn=>{pending=fn;return 1},clearTimer:()=>{pending=null},
   onSingle:r=>ctl.requestPoke(r),onDouble:()=>ctl.request("Front_Flip"),onTriple:()=>ctl.request("Back_Flip")});
 step(30);burst.tap("arm_L");assert.ok(ctl.isPoking,"single must start immediately");step(6);burst.tap("body");pending();assert.equal(ctl.activeName,"Front_Flip");assert.ok(!ctl.isPoking);step(400);assert.equal(ctl.state,"idle");
 burst.tap("leg_R");assert.ok(ctl.isPoking);step(6);burst.tap("body");step(6);burst.tap("body");assert.equal(ctl.activeName,"Back_Flip");assert.ok(!ctl.isPoking);assert.equal(pending,null);step(400);assert.equal(ctl.state,"idle");
 ctl.dispose();console.log("PASS actual decoded robot immediate poke and safe double/triple flip takeover");
}
