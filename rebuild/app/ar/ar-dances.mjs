import {AnimationClip,QuaternionKeyframeTrack,VectorKeyframeTrack,Quaternion,Vector3,Matrix4,MathUtils} from "three";

export const DANCE_OPTIONS=Object.freeze([
  {name:"Dance",label:"Original"},
  {name:"Dance_Shuffle",label:"Shuffle"},
  {name:"Dance_Bounce",label:"Bounce"},
  {name:"Dance_SideStep",label:"Side step"},
  {name:"Dance_KickStep",label:"Kick step"},
  {name:"Dance_HeelTap",label:"Heel tap"},
  {name:"Dance_DoubleHop",label:"Double hop"},
  {name:"Dance_Diagonal",label:"Diagonal step"},
]);
const DANCE_NAMES=new Set(DANCE_OPTIONS.map(d=>d.name));
export const isDanceClip=name=>DANCE_NAMES.has(name);
const smooth=x=>{x=MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
const TAU=Math.PI*2;
const rad=MathUtils.degToRad;
const sides=["L","R"];
const upper=["Spine","Chest","Neck","Head",...sides.flatMap(s=>["Shoulder","UpperArm","ForeArm","Hand"].map(n=>n+"_"+s))];
const legs=["Root",...sides.flatMap(s=>["Hip","UpperLeg","LowerLeg"].map(n=>n+"_"+s))];
const specs=[
  {name:"Dance_Shuffle",duration:4.0,kind:"shuffle",footwork:true},
  {name:"Dance_Bounce",duration:5.2,kind:"bounce",footwork:true},
  {name:"Dance_SideStep",duration:4.8,kind:"side",steps:true},
  {name:"Dance_KickStep",duration:4.4,kind:"kick",steps:true},
  {name:"Dance_HeelTap",duration:4.0,kind:"heel",steps:true},
  {name:"Dance_DoubleHop",duration:3.6,kind:"hop",steps:true},
  {name:"Dance_Diagonal",duration:5.0,kind:"diagonal",steps:true},
];

// Generate original choreography against the existing rig's exact neutral
// joint transforms. Shuffle/Bounce keep the user's baked footwork; the five
// replacement routines use separate authored foot targets and arm patterns.
// No new rig/model assets, per-frame IK, or runtime render-loop allocations.
export function createDanceClips(model,source){
  const bones={};model.traverse(o=>{if(o.isBone)bones[o.name]=o;});
  const names=[...legs,...upper];
  const skin=model.getObjectByName("Body_Suit");
  if(names.some(n=>!bones[n]))throw new Error("Dances: incompatible Vayn rig");
  const saved=Object.fromEntries(names.map(n=>[n,{p:bones[n].position.clone(),q:bones[n].quaternion.clone()}]));
  const tracks=new Map(source.tracks.map(t=>[t.name,t]));
  const neutral=Object.fromEntries(names.map(n=>{
    const p=tracks.get(n+".position"),q=tracks.get(n+".quaternion");
    return [n,{p:p?new Vector3().fromArray(p.values):saved[n].p.clone(),q:q?new Quaternion().fromArray(q.values):saved[n].q.clone()}];
  }));
  const lowerSamples=new Map();
  for(const n of legs)for(const prop of ["position","quaternion"]){const t=tracks.get(n+"."+prop);if(t)lowerSamples.set(n+"."+prop,t.createInterpolant());}
  const modelQ=new Quaternion(),parentQ=new Quaternion(),rot=new Quaternion(),q=new Quaternion();
  const a=new Vector3(),b=new Vector3();
  const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1);
  function turn(name,axis,degrees){
    if(!degrees)return;
    const bone=bones[name];bone.parent.getWorldQuaternion(parentQ).invert();
    a.copy(axis).applyQuaternion(modelQ).applyQuaternion(parentQ).normalize();
    bone.quaternion.premultiply(rot.setFromAxisAngle(a,rad(degrees))).normalize();bone.updateWorldMatrix(true,true);
  }
  function aim(name,child,x,y,z,w){
    if(w<=0)return;
    const bone=bones[name];bone.parent.getWorldQuaternion(parentQ).invert();
    a.copy(bones[child].position).applyQuaternion(bone.quaternion).normalize();
    b.set(x,y,z).normalize().applyQuaternion(modelQ).applyQuaternion(parentQ).normalize();
    q.setFromUnitVectors(a,b).multiply(bone.quaternion);
    bone.quaternion.slerp(q,MathUtils.clamp(w,0,1)).normalize();bone.updateWorldMatrix(true,true);
  }
  function arms(side,upperDir,foreDir,w){
    aim("UpperArm_"+side,"ForeArm_"+side,...upperDir,w);
    aim("ForeArm_"+side,"Hand_"+side,...foreDir,w);
  }
  // Cache neutral sole samples in local bone space. New step routines solve
  // these contact points offline; the regular mixer only evaluates keyframes.
  const feet={},inverseModel=new Matrix4(),soleMatrix=new Matrix4();
  function point(bone){return bone.getWorldPosition(new Vector3()).applyMatrix4(inverseModel);}
  function captureFeet(){
    if(!skin?.isSkinnedMesh)throw new Error("Dances: missing body skin");
    const attr=skin.geometry.attributes;
    model.updateWorldMatrix(true,true);inverseModel.copy(model.matrixWorld).invert();
    for(const side of sides){
      const lower=bones["LowerLeg_"+side],hip=bones["UpperLeg_"+side],idx=skin.skeleton.bones.indexOf(lower);
      const rows=[];
      for(let i=0;i<attr.position.count;i++){
        let weight=0;for(let j=0;j<4;j++)if(attr.skinIndex.getComponent(i,j)===idx)weight+=attr.skinWeight.getComponent(i,j);
        if(weight<.98)continue;
        const world=skin.getVertexPosition(i,new Vector3()).applyMatrix4(skin.matrixWorld);
        rows.push({p:lower.worldToLocal(world.clone()),y:model.worldToLocal(world).y});
      }
      rows.sort((a,b)=>a.y-b.y);
      const floor=rows[0]?.y??0,pts=rows.filter(r=>r.y<floor+.105).slice(0,96).map(r=>r.p);
      if(!pts.length)throw new Error("Dances: missing sole geometry "+side);
      const center=new Vector3(),n=Math.min(12,pts.length);for(let i=0;i<n;i++)center.add(pts[i]);center.multiplyScalar(1/n);
      const at=model.worldToLocal(lower.localToWorld(center.clone()));
      feet[side]={hip,lower,pts,center,at,floor,scratch:pts.map(()=>new Vector3())};
    }
  }
  function aimAxis(bone,axis,direction){
    bone.parent.getWorldQuaternion(parentQ).invert();
    a.copy(axis).applyQuaternion(bone.quaternion).normalize();
    b.copy(direction).applyQuaternion(modelQ).applyQuaternion(parentQ).normalize();
    bone.quaternion.premultiply(q.setFromUnitVectors(a,b)).normalize();bone.updateWorldMatrix(true,true);
  }
  function solveFoot(side,target,ground){
    const f=feet[side],goal=target.clone(),sign=side==="L"?-1:1;
    for(let j=0;j<5;j++){
      const hip=point(f.hip),old=point(f.lower),d=goal.clone().sub(hip),l1=f.lower.position.length(),l2=f.center.length();
      const len=MathUtils.clamp(d.length(),Math.abs(l2-l1)+.004,l1+l2-.002);d.normalize();
      const along=(l1*l1-l2*l2+len*len)/(2*len),off=Math.sqrt(Math.max(0,l1*l1-along*along));
      const pole=new Vector3(sign*.32,0,1);pole.addScaledVector(d,-pole.dot(d)).normalize();
      const kneeDir=old.sub(hip);kneeDir.addScaledVector(d,-kneeDir.dot(d)).normalize();
      if(kneeDir.lengthSq()<1e-6)kneeDir.copy(pole);
      kneeDir.lerp(pole,.35).addScaledVector(d,-kneeDir.dot(d)).normalize();
      const knee=hip.clone().addScaledVector(d,along).addScaledVector(kneeDir,off),end=hip.clone().addScaledVector(d,len);
      aimAxis(f.hip,Y,knee.clone().sub(hip));aimAxis(f.lower,f.center,end.sub(knee));
      soleMatrix.multiplyMatrices(inverseModel,f.lower.matrixWorld);
      const samples=f.scratch;for(let i=0;i<f.pts.length;i++)samples[i].copy(f.pts[i]).applyMatrix4(soleMatrix);
      samples.sort((a,b)=>a.y-b.y);
      const mean=new Vector3(),n=Math.min(12,samples.length);for(let k=0;k<n;k++)mean.add(samples[k]);mean.multiplyScalar(1/n);
      const dx=target.x-mean.x,dz=target.z-mean.z,dy=ground-samples[0].y;
      goal.x+=dx*.85;goal.z+=dz*.85;goal.y+=dy;
      if(Math.max(Math.abs(dx),Math.abs(dz),Math.abs(dy))<.0006)break;
    }
  }
  function stepPose(kind,u,w){
    if(w<=0)return;
    const cycles=4,beat=u*cycles,k=Math.floor(beat),t=beat-k;
    const side=k%2===0?"L":"R",sign=side==="L"?-1:1;
    const arc=Math.sin(Math.PI*t)**2,footSwing=Math.sin(Math.PI*smooth(t))**2;
    const dx=kind==="side"?.13:kind==="diagonal"?.065:0;
    const dz=kind==="kick"?.19:kind==="heel"?.12:kind==="diagonal"?(k<2?.09:-.09):0;
    const lift=kind==="kick"?.10:kind==="heel"?.045:kind==="side"?.06:kind==="diagonal"?.075:.11;
    const root=bones.Root;
    // Hops lift both feet and the body together; all other patterns preserve
    // the standing sole while the free foot taps, kicks or steps outward.
    if(kind==="hop"){
      const height=.085*arc*w;root.position.y+=height;
      root.updateWorldMatrix(true,true);
      return;
    }
    root.position.x-=sign*.040*arc*w;
    root.position.y-=.040*arc*w;
    root.updateWorldMatrix(true,true);
    for(const s of [side==="L"?"R":"L",side]){
      const f=feet[s],moving=s===side,d=f.at.clone(),height=moving?lift*arc*w:0;
      if(moving){d.x+=sign*dx*footSwing*w;d.z+=dz*footSwing*w;d.y+=height;}
      solveFoot(s,d,f.floor+height);
      // Fade solver offsets from and back to the precise neutral pose.
      if(w<1){for(const bone of [f.hip,f.lower])bone.quaternion.copy(neutral[bone.name].q.clone().slerp(bone.quaternion,w)).normalize();model.updateWorldMatrix(true,true);}
    }
  }
  function reset(){
    for(const n of names){bones[n].position.copy(neutral[n].p);bones[n].quaternion.copy(neutral[n].q);}
  }
  try{
    reset();model.updateWorldMatrix(true,true);model.getWorldQuaternion(modelQ);captureFeet();
    return specs.map(spec=>{
      const {duration,kind}=spec,frames=Math.ceil(duration*24),times=[],p=[],quats=Object.fromEntries(names.map(n=>[n,[]]));
      for(let i=0;i<=frames;i++){
        const t=duration*i/frames,u=i/frames,phase=TAU*u;
        const w=smooth(t/.36)*smooth((duration-t)/.36);
        reset();
        if(spec.footwork){
          // Shuffle doubles the footwork cadence; bounce has an eased,
          // syncopated single cycle. Both retain the original grounded soles.
          const v=kind==="shuffle"?(u*2)%1:u+.07*Math.sin(TAU*u);
          const sampleTime=(i===frames?1:v)*source.duration;
          for(const n of legs){
            const ip=lowerSamples.get(n+".position"),iq=lowerSamples.get(n+".quaternion");
            if(ip)bones[n].position.fromArray(ip.evaluate(sampleTime));
            if(iq)bones[n].quaternion.fromArray(iq.evaluate(sampleTime)).normalize();
          }
        }
        model.updateWorldMatrix(true,true);model.getWorldQuaternion(modelQ);
        if(spec.steps){
          stepPose(kind,u,w);
          const beat=Math.sin(phase*4),alt=Math.sin(phase*2),bump=(1-Math.cos(phase*4))/2;
          if(kind==="side"){
            turn("Spine",Z,9*alt*w);turn("Chest",Y,-12*alt*w);
            for(const s of sides){const sign=s==="L"?-1:1,pulse=(1+sign*alt)/2;arms(s,[sign*.85,-.32,.20],[sign*.48,.25+.48*pulse,.62],w);}
          }else if(kind==="kick"){
            turn("Chest",X,-9*bump*w);turn("Head",X,7*bump*w);
            for(const s of sides){const sign=s==="L"?-1:1,pulse=(1+sign*alt)/2;arms(s,[sign*.36,-.78,-.18+.72*pulse],[sign*.22,.22+.42*pulse,.78],w);}
          }else if(kind==="heel"){
            turn("Chest",Y,14*alt*w);turn("Head",Z,-7*alt*w);
            for(const s of sides){const sign=s==="L"?-1:1,pulse=(1+sign*alt)/2;arms(s,[sign*.65,-.62,.25],[sign*.48,-.22+.65*pulse,.64],w);}
          }else if(kind==="hop"){
            turn("Chest",X,8*beat*w);
            for(const s of sides){const sign=s==="L"?-1:1;arms(s,[sign*.70,-.55+.85*bump,.24],[sign*.42,.22+.55*bump,.65],w);}
          }else{
            turn("Spine",Z,-8*alt*w);turn("Chest",Y,17*alt*w);
            for(const s of sides){const sign=s==="L"?-1:1,pulse=(1+sign*alt)/2;arms(s,[sign*.55,-.65+.55*pulse,.32],[sign*.30,.12+.64*pulse,.8],w);}
          }
        }else if(kind==="shuffle"){
          const swing=Math.sin(phase*4);
          turn("Chest",Y,-10*swing*w);turn("Head",Z,5*swing*w);
          for(const s of sides){const sign=s==="L"?-1:1,kick=(1+sign*swing)/2;arms(s,[sign*.30,-.85,-.42+.73*kick],[sign*.28,-.10+.5*kick,.8],w);}
        }else{
          const lift=(1-Math.cos(phase*4))/2;
          turn("Chest",X,7*Math.sin(phase*4)*w);turn("Head",X,-8*Math.sin(phase*4)*w);
          for(const s of sides){const sign=s==="L"?-1:1;arms(s,[sign*.80,-.64+1.18*lift,.20],[sign*.58,.10+.76*lift,.48],w);}
        }
        times.push(t);p.push(...bones.Root.position.toArray());
        for(const n of names)quats[n].push(...bones[n].quaternion.toArray());
      }
      // Copy the user's neutral morph pose, avoiding deformation jumps and
      // keeping all existing fur shells synchronized to the body.
      const authored=[new VectorKeyframeTrack("Root.position",times,p),...names.map(n=>new QuaternionKeyframeTrack(n+".quaternion",times,quats[n]))];
      const morph=tracks.get("Body_Suit.morphTargetInfluences");
      if(morph){const n=morph.getValueSize(),first=Array.from(morph.values.slice(0,n));authored.push(new morph.constructor(morph.name,[0,duration],[...first,...first]));}
      return new AnimationClip(spec.name,duration,authored);
    });
  }finally{
    for(const n of names){bones[n].position.copy(saved[n].p);bones[n].quaternion.copy(saved[n].q);}
    model.updateWorldMatrix(true,true);
  }
}

// Rotate the whole root trajectory, not the placement/heading group. The
// existing outgoing-pose blend handles entry, side changes, and return.
export const DANCE_TURN_RADIANS=rad(35);
export function createAngledDanceClip(clip,side){
  const result=clip.clone(),yaw=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.sign(side)*DANCE_TURN_RADIANS);
  const q=new Quaternion(),p=new Vector3();
  for(const track of result.tracks){
    if(track.name==="Root.quaternion"){
      for(let i=0;i<track.values.length;i+=4)q.fromArray(track.values,i).premultiply(yaw).normalize().toArray(track.values,i);
    }else if(track.name==="Root.position"){
      const center=new Vector3().fromArray(track.values);
      for(let i=0;i<track.values.length;i+=3)p.fromArray(track.values,i).sub(center).applyQuaternion(yaw).add(center).toArray(track.values,i);
    }
  }
  return result;
}
