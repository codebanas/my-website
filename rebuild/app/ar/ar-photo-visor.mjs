export const HOME_FACES=["face.webp","face-2.webp","face-3.webp","face-4.webp"].map(name=>"/vayn/"+name);
export const FACE_MS=4000;
// Project the photo onto the existing rounded visor in head-local space.
export function createPhotoVisor(THREE, visor, eyes, personal=""){
  const faces=personal?[personal]:HOME_FACES;
  const original=visor.geometry, base=visor.material;
  const visibility=eyes.map(eye=>eye.visible);
  let geometry, material, wanted=false, disposed=false, index=0, since=null;
  const maps=new Map(),pending=new Set(),failed=new Set();
  function display(active){
    visor.geometry=active?geometry:original;
    visor.material=active?material:base;
    eyes.forEach((eye,i)=>{eye.visible=active?false:visibility[i];});
  }
  function present(i){
    const map=maps.get(i);
    index=i;
    since=null;
    if(!geometry){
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
    }else material.map=map;
    display(true);
  }
  function next(i){
    for(let n=1;n<faces.length;n++){
      const candidate=(i+n)%faces.length;
      if(!failed.has(candidate))return candidate;
    }
    return i;
  }
  function load(i){
    if(disposed||pending.has(i)||maps.has(i)||failed.has(i))return;
    pending.add(i);
    new THREE.TextureLoader().load(faces[i],map=>{
      pending.delete(i);
      if(disposed){map.dispose();return;}
      // Bound the four resident textures to about 2.7 MiB including mipmaps.
      if(map.image.width>512&&typeof document!=="undefined"){
        const canvas=document.createElement("canvas");
        canvas.width=512;canvas.height=252;
        const context=canvas.getContext("2d");
        if(context){
          context.drawImage(map.image,0,0,512,252);
          map.image=canvas;
        }
      }
      map.colorSpace=THREE.SRGBColorSpace;
      maps.set(i,map);
      if(wanted&&!material)present(i);
    },undefined,()=>{
      pending.delete(i);failed.add(i);
      if(!disposed&&wanted&&!material&&failed.size<faces.length){
        index=next(i);load(index);
      }
    });
  }
  function show(active){
    if(disposed)return;
    wanted=active;since=null;
    if(!active){display(false);return;}
    if(maps.has(index))present(index);
    else load(index);
  }
  function update(now,visible){
    if(!visible||faces.length===1||!wanted||!material||disposed){since=null;return;}
    since??=now;
    const i=next(index);
    if(i===index)return;
    if(!maps.has(i))load(i);
    else if(now-since>=FACE_MS){present(i);since=now;}
  }
  return {show,update,dispose(){
    disposed=true;
    display(false);
    geometry?.dispose();material?.dispose();
    for(const map of maps.values())map.dispose();
    maps.clear();
  }};
}
