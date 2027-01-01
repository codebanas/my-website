import {Shape,ExtrudeGeometry,Mesh,MeshStandardMaterial,Quaternion,Vector3} from "three";
import {BADGE_SILVER} from "./ar-verified-badge.mjs";

export function makePlusOrbit(head,bounds){
  const width=bounds.max.x-bounds.min.x;
  const origin=bounds.getCenter(new Vector3());
  const headTop=bounds.max.y-origin.y;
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
  const unit=width*.34/6.3;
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
  const axis=new Vector3(),forward=new Vector3(0,0,1);
  const tilt=new Quaternion(),spin=new Quaternion();
  let phase=0,growth=0;
  function update(dt,camera){
    if(!mesh.visible)return;
    phase=(phase+Math.max(0,dt)*Math.PI/4)%(2*Math.PI);
    head.getWorldQuaternion(local).invert();
    if(camera)camera.getWorldQuaternion(view);
    local.multiply(view);
    // Lock the pivot to the projected head center even when the head leans.
    const lift=headTop+width*(.36*growth-.04);
    mesh.position.copy(origin).add(offset.set(0,lift,0).applyQuaternion(local));
    // The face spins clockwise while its normal traces two counterclockwise
    // circles per revolution. The pivot stays fixed once the pop settles.
    axis.set(-Math.sin(2*phase),Math.cos(2*phase),0);
    tilt.setFromAxisAngle(axis,Math.PI/6);
    spin.setFromAxisAngle(forward,-phase);
    mesh.quaternion.copy(local).multiply(tilt).multiply(spin);
  }
  function setGrowth(scale){
    growth=scale;
    mesh.visible=scale>0;
    mesh.scale.setScalar(Math.max(.0001,scale));
    update(0);
  }
  return {update,setGrowth,dispose(){
    mesh.removeFromParent();geometry.dispose();material.dispose();
  }};
}
