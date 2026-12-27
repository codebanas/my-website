import * as THREE from "three";
export const DESKTOP_PREVIEW_QUERY="(min-width: 1024px) and (hover: hover) and (pointer: fine)";
export const DEFAULT_PREVIEW_ZOOM=100;
// The previous aerial camera settled at 68% of the original framing.
export const FIXED_PREVIEW_SCALE=.68;
export const DEFAULT_ORBIT_ELEVATION=Math.atan2(.08,.82);
// Just above the controller's 65° head-relative overhead reaction threshold.
export const MAX_ORBIT_ELEVATION=THREE.MathUtils.degToRad(70);
const ORBIT_RADIUS=Math.hypot(.08,.82);
const ORBIT_SPEED=THREE.MathUtils.degToRad(.3);
export function desktopOrbitAngles(azimuth,elevation,dx,dy){
  return {
    azimuth:THREE.MathUtils.euclideanModulo(azimuth-dx*ORBIT_SPEED+Math.PI,2*Math.PI)-Math.PI,
    elevation:THREE.MathUtils.clamp(elevation+dy*ORBIT_SPEED,DEFAULT_ORBIT_ELEVATION,MAX_ORBIT_ELEVATION),
  };
}
export function positionDesktopInteractionCamera(camera,azimuth=0,elevation=DEFAULT_ORBIT_ELEVATION){
  const horizontal=ORBIT_RADIUS*Math.cos(elevation);
  camera.position.set(horizontal*Math.sin(azimuth),elevation===DEFAULT_ORBIT_ELEVATION?.205:.125+ORBIT_RADIUS*Math.sin(elevation),horizontal*Math.cos(azimuth));
  camera.up.set(0,1,0);camera.lookAt(0,.125,0);camera.updateMatrixWorld(true);
}
export function isDesktopPreviewViewport(win=globalThis.window){
  return !!win?.matchMedia?.(DESKTOP_PREVIEW_QUERY)?.matches;
}
// The viewport, not any HUD or panel, defines the camera frustum.
export function desktopPreviewFrame(width,height,zoom=DEFAULT_PREVIEW_ZOOM){
  const w=Math.max(1,width),h=Math.max(1,height);
  const target=Math.min(h*.78,w*.77)*THREE.MathUtils.clamp(zoom,75,120)/100*FIXED_PREVIEW_SCALE;
  const viewHeight=.25*h/Math.max(1,target),viewWidth=viewHeight*w/h;
  return {left:-viewWidth/2,right:viewWidth/2,top:viewHeight/2,bottom:-viewHeight/2,targetPixels:target};
}
export function createDesktopInteractionCamera(){
  const camera=new THREE.OrthographicCamera(-.5,.5,.5,-.5,.01,30);
  positionDesktopInteractionCamera(camera);
  return camera;
}
export function fitDesktopPreviewCamera(camera,width,height,zoom,azimuth=0,elevation=DEFAULT_ORBIT_ELEVATION){
  const {left,right,top,bottom}=desktopPreviewFrame(width,height,zoom);
  Object.assign(camera,{left,right,top,bottom});
  // Move the orthographic render camera backwards along its optical axis.
  // Projection is unchanged, but every viewport ray now starts ABOVE the
  // floor (including the lower edge at minimum manual zoom).
  // A separate interaction camera retains the old virtual viewing distance.
  positionDesktopInteractionCamera(camera,azimuth,elevation);
  const direction=camera.getWorldDirection(new THREE.Vector3());
  const retreat=Math.max(2.5,(top+.08-camera.position.y)/Math.abs(direction.y));
  camera.position.addScaledVector(direction,-retreat);
  camera.lookAt(0,.125,0);
  camera.far=Math.max(30,retreat+top/Math.abs(direction.y)+10);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
// Resolve the same inherited token that paints the site's body. The floor is
// deliberately unlit / not tone-mapped so studio lighting cannot turn black gray.
export function desktopDarkColor(canvas,readStyle=node=>window.getComputedStyle(node)){
  return readStyle(canvas).getPropertyValue("--dark").trim() || "#000000";
}
export function createDesktopEnvironment(scene,darkColor){
  scene.background=new THREE.Color(darkColor);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshBasicMaterial({color:darkColor,toneMapped:false}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.004;scene.add(floor);
  return floor;
}
export function createDesktopPreview(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  const scene=new THREE.Scene();
  createDesktopEnvironment(scene,desktopDarkColor(canvas));
  const trackingCamera=createDesktopInteractionCamera();
  const camera=trackingCamera.clone();
  let disposed=false,frame=0,zoom=DEFAULT_PREVIEW_ZOOM,width=0,height=0;
  let azimuth=0,elevation=DEFAULT_ORBIT_ELEVATION;
  function fit({zoom:nextZoom=zoom}={}){
    if(disposed)return;
    const rect=canvas.getBoundingClientRect(),w=Math.max(1,rect.width||window.innerWidth),h=Math.max(1,rect.height||window.innerHeight);
    zoom=nextZoom;
    if(w!==width||h!==height){renderer.setSize(w,h,false);width=w;height=h;}
    fitDesktopPreviewCamera(camera,w,h,zoom,azimuth,elevation);
  }
  function orbit(dx,dy){
    if(disposed)return;
    ({azimuth,elevation}=desktopOrbitAngles(azimuth,elevation,dx,dy));
    positionDesktopInteractionCamera(trackingCamera,azimuth,elevation);
    fit();
  }
  function resetOrbit(){
    azimuth=0;elevation=DEFAULT_ORBIT_ELEVATION;
    positionDesktopInteractionCamera(trackingCamera,azimuth,elevation);
    fit({zoom:DEFAULT_PREVIEW_ZOOM});
  }
  function start(update,onError){
    // Only user orbit, resize and manual zoom affect framing; never animation.
    const tick=()=>{
      if(disposed)return;
      try{
        update();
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
  return {scene,camera,trackingCamera,renderer,fit,orbit,resetOrbit,start,dispose,get disposed(){return disposed;}};
}
