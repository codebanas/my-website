// Project the photo onto the existing rounded visor in head-local space.
export function createPhotoVisor(THREE, visor, eyes){
  const original=visor.geometry, base=visor.material;
  const visibility=eyes.map(eye=>eye.visible);
  let geometry, material, texture, wanted=false, loading=false, disposed=false;
  function display(active){
    visor.geometry=active?geometry:original;
    visor.material=active?material:base;
    eyes.forEach((eye,i)=>{eye.visible=active?false:visibility[i];});
  }
  function show(active){
    if(disposed)return;
    wanted=active;
    if(!active||material){display(active);return;}
    if(loading)return;
    loading=true;
    new THREE.TextureLoader().load("/vayn/visor-eyes.webp",map=>{
      loading=false;
      if(disposed){map.dispose();return;}
      texture=map;
      map.colorSpace=THREE.SRGBColorSpace;
      geometry=original.clone();
      geometry.computeBoundingBox();
      const {min,max}=geometry.boundingBox;
      const w=max.x-min.x,h=max.y-min.y;
      const ratio=(w/h)/(map.image.width/map.image.height);
      const pos=geometry.getAttribute("position");
      const uv=new THREE.BufferAttribute(new Float32Array(pos.count*2),2);
      for(let i=0;i<pos.count;i++){
        const u=(pos.getX(i)-min.x)/w,v=(pos.getY(i)-min.y)/h;
        uv.setXY(i,.5+(u-.5)*Math.min(1,ratio),.5+(v-.5)*Math.min(1,1/ratio));
      }
      geometry.setAttribute("uv",uv);
      material=new THREE.MeshBasicMaterial({map,toneMapped:false});
      if(wanted)display(true);
    },undefined,()=>{loading=false;});
  }
  return {show,dispose(){
    disposed=true;
    display(false);
    geometry?.dispose();material?.dispose();texture?.dispose();
  }};
}
