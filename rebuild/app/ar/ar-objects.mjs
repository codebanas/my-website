// Optional 3D accessories are independent of fur, rig clips and color settings.
// Fit once in the neutral head's local space; the existing joint does all animation.
import { Box3, BufferGeometry, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, TorusGeometry, Vector3, MathUtils, Shape, ExtrudeGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { makeBackpack } from "./ar-backpack.mjs";

export const OBJECT_OPTIONS = Object.freeze([
  Object.freeze({id:"off", label:"Off"}),
  Object.freeze({id:"crown", label:"Crown"}),
  Object.freeze({id:"backpack", label:"Backpack"}),
]);
export const DEFAULT_OBJECT = "crown";
export const OBJECT_STORAGE_KEY = "vayn-studio-object";
export function musicHeadsetVisible(previous,state){
  return state==="loading"?previous:state==="playing";
}
const wearableIds=OBJECT_OPTIONS.filter(o=>o.id!=="off").map(o=>o.id);
// Migrate the original single-string browser setting without losing Off.
export function normalizeObject(value){
  if(typeof value==="string"&&value.startsWith("[")){
    try {value=JSON.parse(value);} catch {value=null;}
  }
  if(Array.isArray(value))return wearableIds.filter(id=>value.includes(id));
  if(value==="off")return [];
  return wearableIds.includes(value)?[value]:[DEFAULT_OBJECT];
}
export function objectOptionActive(selection,id){
  return id==="off"?selection.length===0:selection.includes(id);
}
export function toggleObjectSelection(selection,id){
  if(id==="off")return [];
  if(!wearableIds.includes(id))return selection;
  return selection.includes(id)?selection.filter(item=>item!==id):normalizeObject([...selection,id]);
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
function headBounds(head,headMesh) {
  const bounds=new Box3(),v=new Vector3();
  head.updateWorldMatrix(true,true);
  const p=headMesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    headMesh.getVertexPosition(i,v);
    headMesh.localToWorld(v);
    bounds.expandByPoint(head.worldToLocal(v));
  }
  return bounds.isEmpty()?null:bounds;
}
function makeCrown(head,bounds) {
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
// A shallow rounded-rectangle U, not a tall semicircular arch. Its flat
// top rests just over the fur; the broad, soft ear cups hug the two sides.
function makeHeadset(head,bounds) {
  const size=bounds.getSize(new Vector3()), center=bounds.getCenter(new Vector3());
  const w=size.x,h=size.y,d=size.z;
  const mount=new Group();mount.name="VaynObject_Headset";mount.position.copy(center);
  // Full shaggy fur extends ~0.15 head widths beyond the base mesh.
  // Keep the ear cups and side faces beyond that envelope; nest the top
  // slightly into the tips of the fur for a low, snug silhouette.
  const outerX=w*.678, outerY=h*.634, corner=w*.224;
  const thickness=w*.044, endY=h*.005;
  const innerX=outerX-thickness,innerY=outerY-thickness,innerCorner=corner-thickness;
  const shape=new Shape();
  shape.moveTo(-outerX,endY);
  shape.lineTo(-outerX,outerY-corner);
  shape.quadraticCurveTo(-outerX,outerY,-outerX+corner,outerY);
  shape.lineTo(outerX-corner,outerY);
  shape.quadraticCurveTo(outerX,outerY,outerX,outerY-corner);
  shape.lineTo(outerX,endY);
  shape.lineTo(innerX,endY);
  shape.lineTo(innerX,innerY-innerCorner);
  shape.quadraticCurveTo(innerX,innerY,innerX-innerCorner,innerY);
  shape.lineTo(-innerX+innerCorner,innerY);
  shape.quadraticCurveTo(-innerX,innerY,-innerX,innerY-innerCorner);
  shape.lineTo(-innerX,endY);shape.closePath();
  const bevel=w*.006, bandDepth=d*.235;
  const bandGeometry=new ExtrudeGeometry(shape,{depth:bandDepth,bevelEnabled:true,
    bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1,curveSegments:12});
  bandGeometry.translate(0,0,-bandDepth*.5);
  const shellMaterial=()=>new MeshStandardMaterial({color:0x73777c,metalness:.26,roughness:.5});
  const cushionMaterial=()=>new MeshStandardMaterial({color:0x414449,metalness:.02,roughness:.85});
  const band=new Mesh(bandGeometry,shellMaterial());band.name="Headset_Band";mount.add(band);
  for(const side of [-1,1]){
    const name=side<0?"L":"R";
    // Slim cushioned inner pad plus a rounded gray outer shell.
    const cushion=new Mesh(new RoundedBoxGeometry(w*.065,h*.30,d*.37,3,w*.024),cushionMaterial());
    cushion.position.set(side*w*.655,-h*.007,0);cushion.name="Headset_Cushion_"+name;mount.add(cushion);
    const cup=new Mesh(new RoundedBoxGeometry(w*.079,h*.278,d*.35,3,w*.03),shellMaterial());
    cup.position.set(side*w*.716,-h*.007,0);cup.name="Headset_Cup_"+name;mount.add(cup);
  }
  head.add(mount);
  return {mount,crownLift:h*.135};
}
export function createVaynObjects(head,headMesh,chest=null) {
  const objects=new Map();
  let crownRestY=0,crownLift=0;
  if(head&&headMesh?.geometry?.attributes?.position){
    const bounds=headBounds(head,headMesh);
    if(bounds){
      const crown=makeCrown(head,bounds);
      objects.set("crown",{mount:crown,scale:0,target:0});
      crownRestY=crown.position.y;
      const headset=makeHeadset(head,bounds);
      objects.set("headset",{mount:headset.mount,scale:0,target:0});
      crownLift=headset.crownLift;
      if(chest){
        const bag=makeBackpack(chest,bounds.getSize(new Vector3()).x);
        objects.set("backpack",{mount:bag.mount,scale:0,target:0,setTheme:bag.setTheme});
      }
    }
  }
  function apply(entry) {
    const {mount,scale}=entry;
    // Both parent and meshes must be hidden for the existing CPU stage bounds.
    const visible=scale>0;
    mount.visible=visible;
    mount.scale.setScalar(Math.max(.0001,scale));
    for(const child of mount.children)child.visible=visible;
  }
  function stackCrown(){
    const crown=objects.get("crown"),headset=objects.get("headset");
    if(crown&&headset)crown.mount.position.y=crownRestY+crownLift*MathUtils.smoothstep(headset.scale,.8,1);
  }
  for(const entry of objects.values())apply(entry);
  let selected=[],disposed=false;
  function select(value,{immediate=false}={}) {
    if(disposed)return;
    selected=normalizeObject(value);
    for(const id of wearableIds){
      const entry=objects.get(id);
      if(!entry)continue;
      entry.target=Number(selected.includes(id));
      if(immediate){entry.scale=entry.target;apply(entry);}
    }
  }
  // The music accessory is independent of the user's persistent crown choice.
  function setMusicPlaying(playing,{immediate=false}={}){
    if(disposed)return;
    const headset=objects.get("headset");
    if(!headset)return;
    headset.target=Number(!!playing);
    if(immediate){headset.scale=headset.target;apply(headset);stackCrown();}
  }
  function setTheme(appearance){objects.get("backpack")?.setTheme(appearance);}
  function update(dt) {
    if(disposed)return;
    for(const entry of objects.values()){
      if(entry.scale===entry.target)continue;
      const delta=entry.target-entry.scale;
      const next=MathUtils.damp(entry.scale,entry.target,23,Math.max(0,dt));
      entry.scale=Math.abs(delta)<.006?entry.target:next;
      apply(entry);
    }
    stackCrown();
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
  return {ready:objects.size>0,select,setTheme,setMusicPlaying,update,dispose,get selected(){return selected;}};
}
