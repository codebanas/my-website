import {AnimationClip,QuaternionKeyframeTrack,Quaternion,Vector3,MathUtils} from "three";

export const IDLE_CHOICES=["waveOne","waveBoth","turnLeft","turnRight","lookAround","yoga","sit"];
export const IDLE_INITIAL_DELAY=15,IDLE_REPEAT_DELAY=5;
export const IDLE_SIT_SPREAD=.25;
const seatAxis=new Vector3(),seatModelQ=new Quaternion(),seatParentQ=new Quaternion(),seatRotation=new Quaternion();
// Yaw each upper arm around the model's vertical axis at its shoulder.
// Preserves hand height while fanning the hands out behind the seated body.
export function spreadSeatedArm(arm,model,side,weight){
 if(!arm||!model)return;
 model.getWorldQuaternion(seatModelQ);
 arm.parent.getWorldQuaternion(seatParentQ).invert();
 seatAxis.set(0,1,0).applyQuaternion(seatModelQ).applyQuaternion(seatParentQ).normalize();
 arm.quaternion.premultiply(seatRotation.setFromAxisAngle(seatAxis,(side==="L"?1:-1)*IDLE_SIT_SPREAD*weight)).normalize();
}
const rad=MathUtils.degToRad;
const smooth=x=>{x=MathUtils.clamp(x,0,1);return x*x*(3-2*x);};

// Generate original motion on the existing rig, from the first neutral idle
// sample. Only torso/arm/head rotations are authored; feet and anchor never move.
export function createIdleGestureClips(model,idleClip){
 const bones={};model.traverse(o=>{if(o.isBone)bones[o.name]=o;});
 const names=["UpperArm_L","ForeArm_L","Hand_L","UpperArm_R","ForeArm_R","Hand_R","Head","Spine"];
 if(names.some(n=>!bones[n]))throw Error("Idle gestures: missing rig bones");
 const originals=Object.fromEntries(names.map(n=>[n,bones[n].quaternion.clone()]));
 const neutral={...originals};
 for(const name of names){
  const track=idleClip.tracks.find(t=>t.name===name+".quaternion");
  if(track)neutral[name]=new Quaternion().fromArray(track.values);
 }
 const q=new Quaternion(),parentQ=new Quaternion(),worldQ=new Quaternion(),rot=new Quaternion();
 const target=new Vector3(),from=new Vector3();
 const xAxis=new Vector3(1,0,0),yAxis=new Vector3(0,1,0),zAxis=new Vector3(0,0,1);
 function resetPose(){for(const n of names)bones[n].quaternion.copy(neutral[n]);model.updateWorldMatrix(true,true);}
 function aim(name,child,dir,weight){
  const b=bones[name];b.updateWorldMatrix(true,true);
  b.parent.getWorldQuaternion(parentQ).invert();
  // Child joint offset transformed by current local quaternion is the actual bone direction.
  from.copy(bones[child].position).applyQuaternion(b.quaternion).normalize();
  model.getWorldQuaternion(worldQ);
  target.copy(dir).normalize().applyQuaternion(worldQ).applyQuaternion(parentQ).normalize();
  q.setFromUnitVectors(from,target).multiply(b.quaternion);
  b.quaternion.slerp(q,weight).normalize();b.updateWorldMatrix(true,true);
 }
 const specs=[
  ["Idle_Wave_Left",3.2,"wave",["L"]],
  ["Idle_Wave_Right",3.2,"wave",["R"]],
  ["Idle_Wave_Both",3.2,"wave",["L","R"]],
  ["Idle_Look_Around",3.6,"look",[]],
  ["Idle_Yoga",4.8,"yoga",["L","R"]],
 ];
 try{
  return specs.map(([name,duration,kind,sides])=>{
   const frames=Math.ceil(duration*24),times=[],values=Object.fromEntries(names.map(n=>[n,[]]));
   for(let i=0;i<=frames;i++){
    const t=duration*i/frames;
    const w=smooth(t/.65)*smooth((duration-t)/.65);
    resetPose();
    if(kind==="wave"){
     for(const s of sides){
      const sign=s==="L"?-1:1;
      aim("UpperArm_"+s,"ForeArm_"+s,new Vector3(sign*.92,.24,.18),w);
      const phase=Math.sin((t-.65)*Math.PI*2*1.65);
      aim("ForeArm_"+s,"Hand_"+s,new Vector3(sign*(.34+.23*phase),.9,.24),w);
      bones["Hand_"+s].quaternion.multiply(rot.setFromAxisAngle(zAxis,sign*rad(9)*phase*w));
     }
     bones.Head.quaternion.multiply(rot.setFromAxisAngle(yAxis,rad(sides.length===1?(sides[0]==="L"?-8:8):0)*w));
    }else if(kind==="look"){
     const yaw=rad(28)*Math.sin((t-.35)*Math.PI*2/2.8)*w;
     bones.Head.quaternion.multiply(rot.setFromAxisAngle(yAxis,yaw)).multiply(rot.setFromAxisAngle(xAxis,rad(6)*Math.sin(t*2.4)*w));
    }else{
     const lean=rad(9)*Math.sin((t-.65)*Math.PI*2/3.7)*w;
     bones.Spine.quaternion.multiply(rot.setFromAxisAngle(zAxis,lean));
     model.updateWorldMatrix(true,true);
     // Standing yoga stretch: arms rise diagonally overhead, then a gentle side stretch.
     for(const s of sides){
      const sign=s==="L"?-1:1;
      aim("UpperArm_"+s,"ForeArm_"+s,new Vector3(sign*.78,.62,.12),w);
      aim("ForeArm_"+s,"Hand_"+s,new Vector3(sign*.58,.8,.12),w);
     }
     bones.Head.quaternion.multiply(rot.setFromAxisAngle(zAxis,-lean*.45));
    }
    times.push(t);
    for(const n of names)values[n].push(...bones[n].quaternion.toArray());
   }
   return new AnimationClip(name,duration,names.map(n=>new QuaternionKeyframeTrack(n+".quaternion",times,values[n])));
  });
 }finally{for(const n of names)bones[n].quaternion.copy(originals[n]);model.updateWorldMatrix(true,true);}
}
