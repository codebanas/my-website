// Optional 3D accessories are independent of fur, rig clips and color settings.
// Fit once in the neutral head's local space; the existing joint does all animation.
import { Box3, BufferGeometry, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, TorusGeometry, Vector3, MathUtils } from "three";
import {makePlusOrbit} from "./ar-plus-orbit.mjs";
import { makeBackpack, makeWaistBag } from "./ar-backpack.mjs";

export const OBJECT_OPTIONS = Object.freeze([
  Object.freeze({id:"off", label:"Off"}),
  Object.freeze({id:"crown", label:"Crown"}),
  Object.freeze({id:"backpack", label:"Backpack"}),
  Object.freeze({id:"waistbag", label:"Waist bag"}),
]);
export const DEFAULT_OBJECT = "crown";
export const OBJECT_STORAGE_KEY = "vayn-studio-object";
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
  const gold=new MeshStandardMaterial({color:0xf6ab55,metalness:.7,roughness:.35,envMapIntensity:1.05});
  const rimGold=new MeshStandardMaterial({color:0xf6ab55,metalness:.58,roughness:.29,envMapIntensity:1.05});
  const wall=new Mesh(crownWall(radius,height),gold);
  wall.name="Crown_Wall";mount.add(wall);
  // Soft, rolled gold band. Match the round edges of Vayn's head and limbs.
  const band=new TorusGeometry(radius*.94,radius*.061,8,64);
  band.rotateX(Math.PI/2);band.translate(0,height*.20,0);
  const rim=new Mesh(band,rimGold);rim.name="Crown_Band";mount.add(rim);
  head.add(mount);
  return mount;
}
export function createVaynObjects(head,headMesh,chest=null) {
  const objects=new Map();
  let plus=null,plusOn=false;
  if(head&&headMesh?.geometry?.attributes?.position){
    const bounds=headBounds(head,headMesh);
    if(bounds){
      plus=makePlusOrbit(head,bounds);
      const crown=makeCrown(head,bounds);
      objects.set("crown",{mount:crown,scale:0,target:0});
      if(chest){
        const width=bounds.getSize(new Vector3()).x;
        if(chest.parent?.name==="Spine"){
          const waist=makeWaistBag(chest.parent,width);
          objects.set("waistbag",{mount:waist.mount,scale:0,target:0,setTheme:waist.setTheme});
        }
        const bag=makeBackpack(chest,width);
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
  for(const entry of objects.values())apply(entry);
  let selected=[],disposed=false,styleTier=null;
  // Preview the tier outfit without changing saved accessory selections.
  let current=null,wanted=null,scale=0,from=0,elapsed=0;
  function paintHead(){
    const crown=objects.get("crown");
    crown.scale=current==="pro"?scale:0;
    apply(crown);
    plus.setGrowth(current==="plus"?scale:0);
  }
  function syncHead(immediate=false){
    if(!plus)return;
    const next=styleTier??(plusOn?"plus":selected.includes("crown")?"pro":"free");
    if(!immediate&&wanted===next)return;
    wanted=next;
    if(immediate){
      current=wanted;
      scale=current==="free"?0:1;
      paintHead();
    }
    from=scale;
    elapsed=immediate ? .38 : 0;
  }
  function updateHead(dt){
    if(!plus||!wanted)return;
    if(current!==wanted&&scale===0){
      current=wanted;from=0;elapsed=0;
    }
    const entering=current===wanted;
    if(entering&&(current==="free"||scale===1&&elapsed>=.38))return;
    elapsed+=Math.max(0,dt);
    const t=Math.min(1,elapsed/(entering ? .38 : .14));
    const ease=t*t*(3-2*t);
    // Grow from the head, overshoot slightly, then land at the fitted size.
    const pop=1-(1-t)**3+1.45*t*(1-t)**2;
    scale=entering?from+(1-from)*pop:from*(1-ease);
    paintHead();
  }
  function select(value,{immediate=false}={}) {
    if(disposed)return;
    selected=normalizeObject(value);
    syncHead(immediate&&styleTier===null);
    syncBags(immediate);
  }
  function syncBags(immediate){
    const previewBag=styleTier==="plus"?"waistbag":styleTier==="pro"?"backpack":null;
    for(const id of wearableIds){
      const entry=objects.get(id);
      if(!entry||id==="crown")continue;
      entry.target=Number(styleTier===null?selected.includes(id):id===previewBag);
      if(immediate){entry.scale=entry.target;apply(entry);}
    }
  }
  function setTheme(appearance){for(const entry of objects.values())entry.setTheme?.(appearance);}
  function setPlus(on){
    if(disposed||!plus||plusOn===on)return;
    plusOn=on;
    if(styleTier===null)syncHead(true);
  }
  function setStyleTier(tier,reducedMotion=false){
    if(disposed)return;
    styleTier=tier;
    syncHead(reducedMotion);
    syncBags(reducedMotion);
  }
  function update(dt,camera) {
    if(disposed)return;
    updateHead(dt);
    plus?.update(dt,camera);
    for(const entry of objects.values()){
      if(entry===objects.get("crown")||entry.scale===entry.target)continue;
      const delta=entry.target-entry.scale;
      const next=MathUtils.damp(entry.scale,entry.target,23,Math.max(0,dt));
      entry.scale=Math.abs(delta)<.006?entry.target:next;
      apply(entry);
    }
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    plus?.dispose();
    for(const {mount} of objects.values()){
      mount.removeFromParent();
      mount.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    }
    objects.clear();
  }
  return {ready:objects.size>0,select,setTheme,setPlus,setStyleTier,update,dispose,get selected(){return selected;}};
}
