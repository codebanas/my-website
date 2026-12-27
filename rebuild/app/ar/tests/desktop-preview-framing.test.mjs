import * as T from "three";
import assert from "node:assert/strict";
import {desktopPreviewFrame,fitDesktopPreviewCamera,createDesktopInteractionCamera,isDesktopPreviewViewport,DESKTOP_PREVIEW_QUERY,FIXED_PREVIEW_SCALE} from "../ar-desktop-preview.mjs";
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
