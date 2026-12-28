// Optional 3D accessories are independent of fur, rig clips and color settings.
// Fit once in the neutral head's local space; the existing joint does all animation.
import { Box3, BufferGeometry, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, TorusGeometry, Vector3, MathUtils } from "three";

export const OBJECT_OPTIONS = Object.freeze([
  Object.freeze({id:"off", label:"Off"}),
  Object.freeze({id:"crown", label:"Crown"}),
]);
export const DEFAULT_OBJECT = "crown";
export const OBJECT_STORAGE_KEY = "vayn-studio-object";
export function normalizeObject(value) {
  return OBJECT_OPTIONS.some(option=>option.id===value) ? value : DEFAULT_OBJECT;
}

// Rounded five-point open crown, with a closed, beveled wall rather than a cone
// or flat cutout. The low segment count keeps this cheap on mobile.
function crownWall(radius, height) {
  const segments=80, positions=[], indices=[];
  const thickness=radius*.105, bevel=radius*.033, base=height*.025;
  const phase=Math.PI/2; // center one peak at the front (+Z)
  for(let i=0;i<segments;i++){
    const a=2*Math.PI*i/segments;
    const peak=Math.pow((1+Math.cos(5*(a-phase)))/2,1.45);
    const top=height*(.49+.51*peak);
    const outerTop=radius*(.96+.13*top/height);
    const outerBottom=radius*.94;
    // Bottom bevel / outside / upper bevel / inside / bottom closure.
    for(const [r,y] of [
      [outerBottom-bevel,base],[outerBottom,base+bevel],
      [outerTop,top-bevel],[outerTop-bevel,top],
      [outerTop-thickness+bevel,top],[outerTop-thickness,top-bevel],
      [outerBottom-thickness,base+bevel],[outerBottom-thickness+bevel,base],
    ]) positions.push(r*Math.cos(a),y,r*Math.sin(a));
  }
  const stride=8;
  for(let i=0;i<segments;i++){
    const n=(i+1)%segments;
    for(let j=0;j<stride;j++){
      const k=(j+1)%stride,a=i*stride+j,b=n*stride+j,c=n*stride+k,d=i*stride+k;
      indices.push(a,d,b,b,d,c);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}
function makeCrown(head,headMesh) {
  const bounds=new Box3(),v=new Vector3();
  head.updateWorldMatrix(true,true);
  const p=headMesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    headMesh.getVertexPosition(i,v);
    headMesh.localToWorld(v);
    bounds.expandByPoint(head.worldToLocal(v));
  }
  if(bounds.isEmpty())return null;
  const size=bounds.getSize(new Vector3()), center=bounds.getCenter(new Vector3());
  const radius=Math.min(size.x,size.z)*.38, height=size.y*.33;
  const mount=new Group();
  mount.name="VaynObject_Crown";
  mount.position.set(center.x,bounds.max.y-size.y*.045,center.z);
  const gold=new MeshStandardMaterial({color:0xeab74d,metalness:.7,roughness:.35,envMapIntensity:1.05});
  const rimGold=new MeshStandardMaterial({color:0xffd77e,metalness:.58,roughness:.29,envMapIntensity:1.05});
  const wall=new Mesh(crownWall(radius,height),gold);
  wall.name="Crown_Wall";mount.add(wall);
  // Soft, rolled gold band. Match the round edges of Vayn's head and limbs.
  const band=new TorusGeometry(radius*.94,radius*.061,8,64);
  band.rotateX(Math.PI/2);band.translate(0,height*.20,0);
  const rim=new Mesh(band,rimGold);rim.name="Crown_Band";mount.add(rim);
  head.add(mount);
  return mount;
}
export function createVaynObjects(head,headMesh) {
  const objects=new Map();
  if(head&&headMesh?.geometry?.attributes?.position){
    const mount=makeCrown(head,headMesh);
    if(mount)objects.set("crown",{mount,scale:0,target:0});
  }
  function apply(entry) {
    const {mount,scale}=entry;
    // Both parent and meshes must be hidden for the existing CPU stage bounds.
    const visible=scale>0;
    mount.visible=visible;
    mount.scale.setScalar(Math.max(.0001,scale));
    for(const child of mount.children)child.visible=visible;
  }
  for(const entry of objects.values())apply(entry);
  let selected="off",disposed=false;
  function select(value,{immediate=false}={}) {
    if(disposed)return;
    selected=normalizeObject(value);
    for(const [id,entry] of objects){
      entry.target=Number(id===selected);
      if(immediate){entry.scale=entry.target;apply(entry);}
    }
  }
  function update(dt) {
    if(disposed)return;
    for(const entry of objects.values()){
      if(entry.scale===entry.target)continue;
      const delta=entry.target-entry.scale;
      const next=MathUtils.damp(entry.scale,entry.target,23,Math.max(0,dt));
      entry.scale=Math.abs(delta)<.006?entry.target:next;
      apply(entry);
    }
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    for(const {mount} of objects.values()){
      mount.removeFromParent();
      mount.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    }
    objects.clear();
  }
  return {ready:objects.size>0,select,update,dispose,get selected(){return selected;}};
}
