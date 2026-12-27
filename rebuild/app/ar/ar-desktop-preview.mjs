import * as THREE from "three";
export const DESKTOP_PREVIEW_QUERY="(min-width: 1024px) and (hover: hover) and (pointer: fine)";
export const DEFAULT_PREVIEW_ZOOM=100;
export function isDesktopPreviewViewport(win=globalThis.window){
  return !!win?.matchMedia?.(DESKTOP_PREVIEW_QUERY)?.matches;
}
// The viewport, not any HUD or panel, defines the camera frustum.
export function desktopPreviewFrame(width,height,zoom=100,actionScale=1){
  const w=Math.max(1,width),h=Math.max(1,height);
  const target=Math.min(h*.78,w*.77)*THREE.MathUtils.clamp(zoom,75,120)/100*actionScale;
  const viewHeight=.25*h/Math.max(1,target),viewWidth=viewHeight*w/h;
  return {left:-viewWidth/2,right:viewWidth/2,top:viewHeight/2,bottom:-viewHeight/2,targetPixels:target};
}
export function createDesktopInteractionCamera(){
  const camera=new THREE.OrthographicCamera(-.5,.5,.5,-.5,.01,30);
  camera.position.set(0,.205,.82);camera.lookAt(0,.125,0);camera.updateMatrixWorld(true);
  return camera;
}
export function fitDesktopPreviewCamera(camera,width,height,zoom,actionScale=1){
  const {left,right,top,bottom}=desktopPreviewFrame(width,height,zoom,actionScale);
  Object.assign(camera,{left,right,top,bottom});
  // Move the orthographic render camera backwards along its optical axis.
  // Projection is unchanged, but every viewport ray now starts ABOVE the
  // floor (including the lower edge at minimum zoom / aerial zoom-out).
  // A separate interaction camera retains the old virtual viewing distance.
  const direction=new THREE.Vector3(0,-.08,-.82).normalize();
  const retreat=Math.max(2.5,(top+.08-.205)/Math.abs(direction.y));
  camera.position.set(0,.205,.82).addScaledVector(direction,-retreat);
  camera.lookAt(0,.125,0);
  camera.far=Math.max(30,retreat+top/Math.abs(direction.y)+10);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
export function createDesktopPreview(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x07080b);
  const trackingCamera=createDesktopInteractionCamera();
  const camera=trackingCamera.clone();
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({color:0x11131a,roughness:1,metalness:0}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.004;scene.add(floor);
  let disposed=false,frame=0,zoom=100,width=0,height=0,actionScale=1,lastFrame=0;
  function fit({zoom:nextZoom=zoom}={}){
    if(disposed)return;
    const rect=canvas.getBoundingClientRect(),w=Math.max(1,rect.width||window.innerWidth),h=Math.max(1,rect.height||window.innerHeight);
    zoom=nextZoom;
    if(w!==width||h!==height){renderer.setSize(w,h,false);width=w;height=h;}
    fitDesktopPreviewCamera(camera,w,h,zoom,actionScale);
  }
  function start(update,onError,getAction=()=>null){
    const tick=now=>{
      if(disposed)return;
      try{
        update();
        const aerial=["Jump_360","Front_Flip","Back_Flip"].includes(getAction());
        const target=aerial?Math.min(1,68/zoom):1;
        const dt=lastFrame?Math.min(.05,(now-lastFrame)/1000):.016;lastFrame=now;
        const next=THREE.MathUtils.lerp(actionScale,target,1-Math.exp(-dt*(aerial?18:5)));
        if(Math.abs(next-actionScale)>.0001){actionScale=next;fit();}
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
  return {scene,camera,trackingCamera,renderer,fit,start,dispose,get disposed(){return disposed;}};
}
