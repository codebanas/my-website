import {Vector3,Quaternion,Matrix4,MathUtils} from "three";

// Every clip and procedural state uses the same outgoing-pose blend. Snapshot
// the last displayed pose, not the old clip's start or the bind pose. Rebase the
// root across a committed heading change so the old turn yaw isn't added twice.
export function createPoseTransition(model,duration=.18){
 const bones=[],morphs=[];let root=null;
 model.traverse(node=>{
  if(node.isBone){const item={node,lastP:new Vector3(),lastQ:new Quaternion(),fromP:new Vector3(),fromQ:new Quaternion(),rawP:new Vector3(),rawQ:new Quaternion()};bones.push(item);if(node.name==="Root")root=item;}
  if(node.isSkinnedMesh&&node.morphTargetInfluences?.length){const n=node.morphTargetInfluences.length;morphs.push({node,last:new Float32Array(n),from:new Float32Array(n),raw:new Float32Array(n)});}
 });
 const lastRoot=new Matrix4(),localRoot=new Matrix4(),scale=new Vector3();
 let hasLast=false,marked=false,elapsed=duration,written=false,blendDuration=duration,pendingDuration=duration;
 function restore(){
  if(!written)return;
  for(const b of bones){b.node.position.copy(b.rawP);b.node.quaternion.copy(b.rawQ);}
  for(const m of morphs)for(let i=0;i<m.raw.length;i++)m.node.morphTargetInfluences[i]=m.raw[i];
  written=false;
 }
 function mark(seconds=duration){marked=true;pendingDuration=Math.max(.001,seconds); }
 function apply(dt){
  if(marked){
   marked=false;
   if(hasLast){
    for(const b of bones){b.fromP.copy(b.lastP);b.fromQ.copy(b.lastQ);}
    for(const m of morphs)m.from.set(m.last);
    if(root){root.node.parent.updateWorldMatrix(true,false);localRoot.copy(root.node.parent.matrixWorld).invert().multiply(lastRoot).decompose(root.fromP,root.fromQ,scale);}
    blendDuration=pendingDuration;elapsed=0;
   }
  }
  if(elapsed<blendDuration){
   const t=MathUtils.clamp(elapsed/blendDuration,0,1),w=t*t*(3-2*t);
   for(const b of bones){b.rawP.copy(b.node.position);b.rawQ.copy(b.node.quaternion);b.node.position.lerpVectors(b.fromP,b.rawP,w);b.node.quaternion.copy(b.fromQ).slerp(b.rawQ,w).normalize();}
   for(const m of morphs){m.raw.set(m.node.morphTargetInfluences);for(let i=0;i<m.raw.length;i++)m.node.morphTargetInfluences[i]=MathUtils.lerp(m.from[i],m.raw[i],w);}
   written=true;elapsed=Math.min(blendDuration,elapsed+dt);
  }
  model.updateWorldMatrix(true,true);
  for(const b of bones){b.lastP.copy(b.node.position);b.lastQ.copy(b.node.quaternion);}
  for(const m of morphs)m.last.set(m.node.morphTargetInfluences);
  if(root)lastRoot.copy(root.node.matrixWorld);
  hasLast=true;
 }
 function reset(){restore();hasLast=false;marked=false;elapsed=duration;blendDuration=pendingDuration=duration;}
 return {restore,mark,apply,reset,get active(){return marked||elapsed<blendDuration;}};
}
