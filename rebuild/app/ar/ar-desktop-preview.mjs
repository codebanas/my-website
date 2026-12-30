import * as THREE from "three";
import {isLargeStudioFrame,isCompactStudioFrame,studioContentFrame} from "./ar-studio-layout.mjs";
import {studioComposerAvatarFrame} from "./ar-studio-composer.mjs";
import {createDesktopQuality,desktopRenderRatio,lowEndDesktop} from "./ar-desktop-quality.mjs";
import {COMPACT_POSE_WIDTH,stageRails,heroWalkDepthRails,VAYN_SIDE_PADDING} from "./ar-stage-boundary.mjs";
export const DESKTOP_PREVIEW_QUERY="(min-width: 1024px) and (hover: hover) and (pointer: fine)";
export const DEFAULT_PREVIEW_ZOOM=100;
// The previous aerial camera settled at 68% of the original framing.
export const FIXED_PREVIEW_SCALE=.68;
export const DEFAULT_ORBIT_ELEVATION=Math.atan2(.08,.82);
// Just above the controller's 65° head-relative overhead reaction threshold.
export const MAX_ORBIT_ELEVATION=THREE.MathUtils.degToRad(70);
const ORBIT_RADIUS=Math.hypot(.08,.82);
export function positionDesktopInteractionCamera(camera,azimuth=0,elevation=DEFAULT_ORBIT_ELEVATION){
  const horizontal=ORBIT_RADIUS*Math.cos(elevation);
  camera.position.set(horizontal*Math.sin(azimuth),elevation===DEFAULT_ORBIT_ELEVATION?.205:.125+ORBIT_RADIUS*Math.sin(elevation),horizontal*Math.cos(azimuth));
  camera.up.set(0,1,0);camera.lookAt(0,.125,0);camera.updateMatrixWorld(true);
}
export function isDesktopPreviewViewport(win=globalThis.window){
  return !!win?.matchMedia?.(DESKTOP_PREVIEW_QUERY)?.matches;
}
// The viewport, not any HUD or panel, defines the camera frustum.
export function desktopPreviewFrame(width,height,zoom=DEFAULT_PREVIEW_ZOOM,layout=null){
  const w=Math.max(1,width),h=Math.max(1,height);
  const base=w<768&&h>w
    ? Math.min(h*.54,w*.78)
    : Math.min(h*.78,w*.77)*FIXED_PREVIEW_SCALE;
  const requested=base*THREE.MathUtils.clamp(zoom,75,120)/100;
  const sideTarget=Math.min(requested,.25*Math.max(1,w-2*(VAYN_SIDE_PADDING+1))/COMPACT_POSE_WIDTH);
  const {target,center}=layout?.avatar??(layout?studioContentFrame(h,layout.top,layout.bottom,sideTarget,layout.large??isLargeStudioFrame(w,h),layout.compactBalance??isCompactStudioFrame(w,h)):{target:sideTarget,center:h/2});
  const viewHeight=.25*h/Math.max(1,target),viewWidth=viewHeight*w/h;
  const shift=(center-h/2)*viewHeight/h;
  return {left:-viewWidth/2,right:viewWidth/2,top:viewHeight/2+shift,bottom:-viewHeight/2+shift,targetPixels:target,centerPixels:center};
}
export function createDesktopInteractionCamera(){
  const camera=new THREE.OrthographicCamera(-.5,.5,.5,-.5,.01,30);
  positionDesktopInteractionCamera(camera);
  return camera;
}
export function fitDesktopPreviewCamera(camera,width,height,zoom,layout=null){
  const {left,right,top,bottom,centerPixels}=desktopPreviewFrame(width,height,zoom,layout);
  Object.assign(camera,{left,right,top,bottom});
  // Move the orthographic render camera backwards along its optical axis.
  // Projection is unchanged, but every viewport ray now starts ABOVE the
  // floor (including the lower edge at minimum manual zoom).
  // A separate interaction camera retains the old virtual viewing distance.
  positionDesktopInteractionCamera(camera);
  const direction=camera.getWorldDirection(new THREE.Vector3());
  const halfSpan=Math.max(Math.abs(top),Math.abs(bottom));
  const retreat=Math.max(2.5,(halfSpan+.08-camera.position.y)/Math.abs(direction.y));
  camera.position.addScaledVector(direction,-retreat);
  camera.lookAt(0,.125,0);
  camera.far=Math.max(30,retreat+halfSpan/Math.abs(direction.y)+10);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  return centerPixels;
}
// Resolve the same inherited token that paints the site's body. The floor is
// deliberately unlit / not tone-mapped so studio lighting cannot turn black gray.
export function desktopDarkColor(canvas,readStyle=node=>window.getComputedStyle(node)){
  return readStyle(canvas).getPropertyValue("--dark").trim() || "#000000";
}
export function createDesktopEnvironment(scene,darkColor,{transparent=false}={}){
  scene.background=transparent?null:new THREE.Color(darkColor);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshBasicMaterial({color:darkColor,toneMapped:false}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.004;floor.visible=!transparent;scene.add(floor);
  return floor;
}
// Upper edge of the neutral launch shadow, measured from the original rig's
// contact blob (center y=.002m, half-depth=.04583m). It remains fixed while
// Vayn moves or changes pose and provides the same reference in dark mode.
export function studioLaunchShadowY(camera,height){
  return (1-new THREE.Vector3(0,.002,-.046).project(camera).y)*height/2;
}
// The fixed canvas is inset from the top by the animated motion access CTA.
// Keep its backing store sized to the full viewport (the canvas bottom stays
// fixed). CSS scales the transparent buffer to the current stage while the
// projection and hit coordinates continue to use the actual CSS dimensions.
// In particular, never clear/reallocate the WebGL buffer in ResizeObserver,
// which can run after RAF rendering but before Safari paints the frame.
export function createStudioDrawingBuffer(renderer){
  let pending=null,applied=null;
  return {
    fit(rect,tier,dpr){
      const width=Math.max(1,Math.round(rect.width));
      const height=Math.max(1,Math.round(rect.height),Math.round(Number.isFinite(rect.bottom)?rect.bottom:rect.height));
      pending={width,height,ratio:desktopRenderRatio(tier,width,height,dpr)};
    },
    apply(){
      if(!pending)return false;
      if(applied&&pending.width===applied.width&&pending.height===applied.height&&pending.ratio===applied.ratio)return false;
      renderer.setDrawingBufferSize(pending.width,pending.height,pending.ratio);
      applied=pending;
      return true;
    }
  };
}
export function createDesktopPreview(canvas){
  const lowEnd=lowEndDesktop();
  const quality=createDesktopQuality({lowEnd});
  const renderer=new THREE.WebGLRenderer({canvas,antialias:!lowEnd,alpha:true});
  // The themed DOM backdrop and hero sit behind the transparent studio canvas.
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  const scene=new THREE.Scene();
  const floor=createDesktopEnvironment(scene,desktopDarkColor(canvas),{transparent:true});
  function setTheme({background}) { if(!disposed){scene.background?.set(background);floor.material.color.set(background);} }
  const trackingCamera=createDesktopInteractionCamera();
  const camera=trackingCamera.clone();
  // Keep the original layout/walk rails independent of the compact presentation.
  const layoutCamera=trackingCamera.clone();
  const drawingBuffer=createStudioDrawingBuffer(renderer);
  let disposed=false,frame=0,zoom=DEFAULT_PREVIEW_ZOOM,width=0,height=0,layoutTop=NaN,layoutBottom=NaN,layoutLarge=false,layoutCompactBalance=false,launchCenter=0,avatarTarget=NaN,avatarCenter=NaN;
  function fit({zoom:nextZoom=zoom}={}){
    if(disposed)return;
    const rect=canvas.getBoundingClientRect(),w=Math.max(1,rect.width||window.innerWidth),h=Math.max(1,rect.height||window.innerHeight);
    drawingBuffer.fit({width:w,height:h,bottom:rect.height?rect.bottom:h},quality.tier,window.devicePixelRatio);
    const shell=canvas.parentElement;
    const legal=shell?.querySelector("[data-studio-legal]")?.getBoundingClientRect();
    const cta=shell?.querySelector("[data-studio-cta-reserve]")?.getBoundingClientRect();
    const top=legal?Math.max(0,legal.bottom-rect.top+8):24;
    const bottom=cta?Math.max(top,cta.top-rect.top-24):h-128;
    const large=isLargeStudioFrame(window.innerWidth,window.innerHeight);
    const compactBalance=isCompactStudioFrame(window.innerWidth,window.innerHeight);
    const layoutChanged=w!==width||h!==height||nextZoom!==zoom||top!==layoutTop||bottom!==layoutBottom||large!==layoutLarge||compactBalance!==layoutCompactBalance;
    if(layoutChanged){
      zoom=nextZoom;width=w;height=h;layoutTop=top;layoutBottom=bottom;layoutLarge=large;layoutCompactBalance=compactBalance;
      launchCenter=fitDesktopPreviewCamera(layoutCamera,w,h,zoom,{top,bottom,large,compactBalance});
      shell?.style.setProperty("--studio-launch-center-y",launchCenter+"px");
      shell?.style.setProperty("--studio-hero-shadow-y",studioLaunchShadowY(layoutCamera,h)+"px");
      shell?.dispatchEvent(new Event("vayn-studio-frame"));
    }
    // On larger screens (>= 1024px), shrink Vayn to cap height and shift the
    // group (heading + Vayn) down halfway to the typebox when focused.
    // On smaller screens (< 1024px), Vayn instantly lies on his back instead.
    const focusedComposer=!large&&!compactBalance?false:shell?.dataset.studioComposerFocused==="true"&&shell.dataset.studioResults!=="true"&&window.innerWidth>=1024;
    const capEl=focusedComposer?shell.querySelector('[data-composer-heading="ready"] [data-style-cap]'):null;
    const cap=capEl?.getBoundingClientRect()??null;
    const rawAvatar=studioComposerAvatarFrame(cap,rect);
    const typebox=focusedComposer?shell.querySelector('[data-studio="true"] form')?.getBoundingClientRect():null;
    const shiftY=rawAvatar&&typebox?Math.max(0,(typebox.top-(cap.bottom+16))/2):0;
    const avatar=rawAvatar?{target:rawAvatar.target,center:rawAvatar.center+shiftY}:null;
    shell?.style.setProperty("--studio-composer-shift-y",avatar?`${shiftY}px`:"0px");
    if(avatar){
      if(layoutChanged||avatar.target!==avatarTarget||avatar.center!==avatarCenter){
        fitDesktopPreviewCamera(camera,w,h,zoom,{avatar});
        avatarTarget=avatar.target;avatarCenter=avatar.center;
      }
    }else if(layoutChanged||Number.isFinite(avatarTarget)){
      camera.copy(layoutCamera);camera.updateMatrixWorld(true);
      avatarTarget=avatarCenter=NaN;
    }
  }
  let depthBottom=NaN,depthHeight=0,depthTop=NaN,depthRails=null;
  function walkingDepth(heroBottom){
    // Fall back to the identical centered title-box calculation until its
    // first DOM measurement arrives (including resize/initial mount).
    const bottom=Number.isFinite(heroBottom)?heroBottom-canvas.getBoundingClientRect().top:launchCenter+Math.max(36,2*(studioLaunchShadowY(layoutCamera,height)-launchCenter-24))/2;
    if(bottom!==depthBottom||height!==depthHeight||layoutCamera.top!==depthTop){
      depthBottom=bottom;depthHeight=height;depthTop=layoutCamera.top;
      depthRails=heroWalkDepthRails(layoutCamera,height,bottom);
    }
    return depthRails;
  }
  function resetView(){
    positionDesktopInteractionCamera(trackingCamera);
    fit({zoom:DEFAULT_PREVIEW_ZOOM});
  }
  function start(update,onError,{isReady=()=>true,onQuality=()=>{}}={}){
    // Only resize and manual zoom affect framing; the optical axis stays fixed.
    const tick=now=>{
      if(disposed)return;
      try{
        if(quality.sample(now,isReady()&&!document.hidden)){
          fit();onQuality(quality.tier);
        }
        update();
        // A genuine resize/quality change is committed immediately before
        // drawing, so no observer can clear an already-rendered frame.
        drawingBuffer.apply();
        renderer.render(scene,camera);
      }catch(error){onError(error);return;}
      if(!disposed)frame=requestAnimationFrame(tick);
    };
    fit();frame=requestAnimationFrame(tick);
  }
  function dispose(){
    if(disposed)return;disposed=true;cancelAnimationFrame(frame);
    const geometries=new Set(),materials=new Set(),textures=new Set();
    scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:o.material?[o.material]:[])){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
    for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();
    scene.environment?.dispose();renderer.dispose();
  }
  return {scene,camera,trackingCamera,renderer,fit,resetView,start,dispose,setTheme,walkingDepth,get rails(){return stageRails(layoutCamera,width);},get speakerRails(){return stageRails(layoutCamera,width);},get quality(){return quality.tier;},get disposed(){return disposed;}};
}
