import {Shape,ExtrudeGeometry,Mesh,MeshStandardMaterial,Quaternion,Vector3,Euler} from "three";
import {BADGE_SILVER} from "./ar-verified-badge.mjs";

export function makePlusOrbit(head,bounds){
  const width=bounds.max.x-bounds.min.x;
  const origin=bounds.getCenter(new Vector3());
  origin.y=bounds.max.y;
  // Equal arms in a single solid, with small corner radii and a rolled bevel.
  const shape=new Shape();
  const corners=[[-1,3],[1,3],[1,1],[3,1],[3,-1],[1,-1],[1,-3],[-1,-3],[-1,-1],[-3,-1],[-3,1],[-1,1]];
  const inset=(a,b)=>a+Math.sign(b-a)*.32;
  corners.forEach(([x,y],i)=>{
    const [px,py]=corners[(i+11)%12],[nx,ny]=corners[(i+1)%12];
    shape[i?"lineTo":"moveTo"](inset(x,px),inset(y,py));
    shape.quadraticCurveTo(x,y,inset(x,nx),inset(y,ny));
  });
  shape.closePath();
  const geometry=new ExtrudeGeometry(shape,{depth:1.22,curveSegments:4,
    bevelEnabled:true,bevelSize:.15,bevelThickness:.16,bevelSegments:3});
  const unit=width*.21/6.3;
  geometry.center().scale(unit,unit,unit);
  geometry.computeBoundingBox();
  const material=new MeshStandardMaterial({color:BADGE_SILVER,metalness:.85,roughness:.26,
    emissive:BADGE_SILVER,emissiveIntensity:.14});
  const mesh=new Mesh(geometry,material);
  mesh.name="VaynPlus";
  mesh.raycast=()=>{};
  mesh.visible=false;
  head.add(mesh);
  const local=new Quaternion(),view=new Quaternion(),offset=new Vector3();
  const tilt=new Quaternion().setFromEuler(new Euler(-.09,-.16,0));
  let phase=0;
  function update(dt,camera){
    if(!mesh.visible)return;
    phase=(phase+Math.max(0,dt)*Math.PI/3)%(2*Math.PI);
    head.getWorldQuaternion(local).invert();
    if(camera)camera.getWorldQuaternion(view);
    local.multiply(view);
    // Move in a tilted circle, keeping the face fixed relative to the viewer.
    const near=Math.sin(phase);
    offset.set(.39*Math.cos(phase),.205-.065*near,.385*near);
    mesh.position.copy(origin).add(offset.multiplyScalar(width).applyQuaternion(local));
    mesh.quaternion.copy(local).multiply(tilt);
    mesh.scale.setScalar(1+.06*near);
  }
  return {update,show(on){mesh.visible=on;update(0);},dispose(){
    mesh.removeFromParent();geometry.dispose();material.dispose();
  }};
}
