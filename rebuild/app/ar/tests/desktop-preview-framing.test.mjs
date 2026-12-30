import * as T from "three";
import assert from "node:assert/strict";
import {desktopPreviewFrame,fitDesktopPreviewCamera,createDesktopInteractionCamera,isDesktopPreviewViewport,DESKTOP_PREVIEW_QUERY,FIXED_PREVIEW_SCALE,createStudioDrawingBuffer} from "../ar-desktop-preview.mjs";
assert.ok(isDesktopPreviewViewport({matchMedia:q=>({matches:q===DESKTOP_PREVIEW_QUERY})}));
assert.equal(isDesktopPreviewViewport({matchMedia:()=>({matches:false})}),false);
assert.equal(FIXED_PREVIEW_SCALE,.68);
const floor=new T.Plane(new T.Vector3(0,1,0),.004);
const tracking=createDesktopInteractionCamera();
for(const [w,h] of [[1920,936],[1964,921],[1440,900],[1280,720],[1024,600],[2560,1440],[1024,1600]]){
 const c=tracking.clone(),px=y=>(1-y)*h/2;
 fitDesktopPreviewCamera(c,w,h,100);
 const top=new T.Vector3(0,.25,0).project(c),bottom=new T.Vector3(0,0,0).project(c);
 const span=px(bottom.y)-px(top.y);
 // New 100% is exactly the old aerial framing at 68%.
 assert.ok(Math.abs(desktopPreviewFrame(w,h).targetPixels-Math.min(h*.78,w*.77)*.68)<1e-10);
 assert.ok(Math.abs(span-desktopPreviewFrame(w,h).targetPixels*Math.cos(Math.atan2(.08,.82)))<.01);
 assert.ok(Math.abs((px(top.y)+px(bottom.y))/2-h/2)<.00001);
 assert.ok(top.y<1&&bottom.y>-1);
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(top.x,top.y),c);
 assert.ok(ray.ray.distanceSqToPoint(new T.Vector3(0,.25,0))<1e-10);
 for(const zoom of [75,100,120]){
   fitDesktopPreviewCamera(c,w,h,zoom);
   for(const x of [-1,1])for(const y of [-1,1]){
     ray.setFromCamera(new T.Vector2(x,y),c);
     const hit=ray.ray.intersectPlane(floor,new T.Vector3());
     assert.ok(hit,"Every screen corner must see the floor");
     assert.ok(Math.abs(hit.x)<50&&Math.abs(hit.z)<50,"Floor covers viewport");
     assert.ok(Math.abs(hit.clone().project(c).z)<=1,"Floor within clip range");
   }
 }
 assert.deepEqual(tracking.position.toArray(),[0,.205,.82]);
 console.log(w,h,"centered standing height",span.toFixed(1),"all floor corners pass");
}
console.log("PASS full viewport coverage, centered projection, independent tracking, zoom, fixed aerial baseline and hit rays");

// A 360ms CTA slide at 60/120Hz used to resize the GPU buffer on virtually
// every frame. The full backing viewport now remains unchanged, while the
// on-screen orthographic projection follows the actual inset stage.
const allocations=[];
const buffer=createStudioDrawingBuffer({setDrawingBufferSize:(...a)=>allocations.push(a)});
const tier={maxDpr:1.5,pixels:2000000};
const mobile=createDesktopInteractionCamera();
const dimensions={width:430,height:932};
let prior=null;
for(const direction of [1,-1]){
  for(let i=0;i<=44;i++){
    const inset=(direction===1?i:44-i)*111/44;
    const h=dimensions.height-inset;
    buffer.fit({width:430,height:h,top:inset,bottom:inset+h},tier,3);
    assert.equal(allocations.length,prior===null?0:1,"fit must never resize the GPU");
    buffer.apply();
    fitDesktopPreviewCamera(mobile,430,h,100);
    const head=new T.Vector3(0,.25,0).project(mobile);
    const foot=new T.Vector3(0,0,0).project(mobile);
    const y=inset+(1-(head.y+foot.y)/2)*h/2;
    assert.ok(Math.abs(y-(inset+h/2))<.01,"Vayn stays centered in the animated visible stage");
    if(prior!==null)assert.ok(Math.abs(y-prior)<2,"no projection jump");
    prior=y;
  }
}
assert.equal(allocations.length,1,"opening and dismissing CTA must not reallocate");
buffer.fit({width:932,height:430,bottom:430},tier,3);
assert.equal(allocations.length,1,"real resize is deferred to render");
assert.equal(buffer.apply(),true);
assert.deepEqual(allocations.at(-1).slice(0,2),[932,430]);
assert.equal(buffer.apply(),false);
buffer.fit({width:932,height:430,bottom:430},{maxDpr:1,pixels:2000000},3);
assert.equal(buffer.apply(),true,"quality changes still update backing resolution");
console.log("PASS motion CTA round-trip: consistent backing store and continuous framing, deferred genuine resize/quality changes");

// Live studio reserves measured terms and the raised CTA but leaves tracking
// camera and horizontal side rails unchanged. Check the actual projection.
for(const [w,h,top,bottom] of [[390,844,84,642],[430,672,84,472],[1024,768,64,532],[1920,900,64,660],[844,390,64,204]]){
  const c=tracking.clone();
  const center=fitDesktopPreviewCamera(c,w,h,100,{top,bottom});
  const head=new T.Vector3(0,.25,0).project(c),foot=new T.Vector3(0,0,0).project(c);
  const px=y=>(1-y)*h/2;
  assert.ok(Math.abs((px(head.y)+px(foot.y))/2-center)<.001);
  if(w>=1024||h<=480)assert.ok(center<h/2);
  else assert.ok(Math.abs(bottom+52-px(foot.y)-74)<3);
  assert.ok(px(head.y)>=top&&px(foot.y)<=bottom);
  assert.equal(c.left,-c.right);
}
