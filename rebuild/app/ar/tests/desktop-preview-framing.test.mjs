import * as T from "three";
import assert from "node:assert/strict";
import {desktopPreviewFrame,fitDesktopPreviewCamera,isDesktopPreviewViewport,DESKTOP_PREVIEW_QUERY} from "../ar-desktop-preview.mjs";
assert.ok(isDesktopPreviewViewport({matchMedia:q=>({matches:q===DESKTOP_PREVIEW_QUERY})}));
assert.equal(isDesktopPreviewViewport({matchMedia:()=>({matches:false})}),false);
for(const [w,h,stage] of [[1920,936,673],[1440,900,640],[1280,720,490],[1024,600,400],[2560,1440,1100]]){
 const c=new T.OrthographicCamera();c.position.set(0,.205,.82);c.lookAt(0,.125,0);
 fitDesktopPreviewCamera(c,w,h,stage,100);
 const top=new T.Vector3(0,.25,0).project(c),bottom=new T.Vector3(0,0,0).project(c);
 const px=y=>(1-y)*h/2;
 const topPx=px(top.y),bottomPx=px(bottom.y),span=bottomPx-topPx;
 console.log(w,h,"visible standing height",span.toFixed(1),"top",topPx.toFixed(1),"bottom",bottomPx.toFixed(1),"stage bottom",stage);
 assert.ok(span>stage*.76&&span<stage*.80);assert.ok(topPx>=0&&bottomPx<=stage);
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(top.x,top.y),c);
 assert.ok(ray.ray.distanceSqToPoint(new T.Vector3(0,.25,0))<1e-10);
 fitDesktopPreviewCamera(c,w,h,stage,75);
 assert.ok(px(new T.Vector3(0,0,0).project(c).y)-px(new T.Vector3(0,.25,0).project(c).y)<span*.76);
}
console.log("PASS desktop framing, resizing, zoom and hit ray math; mobile detection false on nonmatching viewport");
