import {AnimationClip,QuaternionKeyframeTrack,VectorKeyframeTrack,Quaternion,Vector3,Matrix4,MathUtils} from "three";

export const DANCE_OPTIONS=Object.freeze([
  {name:"Dance",label:"Original"},
  {name:"Dance_Shuffle",label:"Shuffle"},
  {name:"Dance_Bounce",label:"Bounce"},
  {name:"Dance_SideStep",label:"Side step"},
  {name:"Dance_HeelTap",label:"Heel tap"},
  {name:"Dance_DoubleHop",label:"Double hop"},
  {name:"Dance_BootyShake",label:"Booty shake"},
  {name:"Dance_HeadBounce",label:"Head bounce"},
  {name:"Dance_ShoulderRoll",label:"Shoulder roll"},
  {name:"Dance_HipSway",label:"Hip sway"},
  {name:"Dance_ArmPump",label:"Arm pump"},
  {name:"Dance_BodyRoll",label:"Body roll"},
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
  {name:"Dance_SideStep",duration:6.0,kind:"side",steps:true},
  {name:"Dance_HeelTap",duration:5.0,kind:"heel",steps:true},
  {name:"Dance_DoubleHop",duration:3.6,kind:"hop",steps:true},
  {name:"Dance_BootyShake",duration:4.8,kind:"booty",planted:true},
  {name:"Dance_HeadBounce",duration:4.0,kind:"head",planted:true},
  {name:"Dance_ShoulderRoll",duration:4.8,kind:"shoulder",planted:true},
  {name:"Dance_HipSway",duration:5.0,kind:"hip",planted:true},
  {name:"Dance_ArmPump",duration:4.0,kind:"pump",planted:true},
  {name:"Dance_BodyRoll",duration:3.6,kind:"body",planted:true},
];

// Generate original choreography against the existing rig's exact neutral
// joint transforms. Shuffle/Bounce retain softened baked footwork; the
// stepping and planted routines use authored foot targets and arm patterns.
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
  // Fixed forward knee pole and neutral-relative aim prevent accumulated
  // twisting, near-straight knee flips and unstable low-vertex selection.
  function solveFoot(side,target,ground,weight=1){
    const f=feet[side],goal=target.clone(),sign=side==="L"?-1:1;
    for(let j=0;j<7;j++){
      f.hip.quaternion.copy(neutral[f.hip.name].q);
      f.lower.quaternion.copy(neutral[f.lower.name].q);
      f.hip.updateWorldMatrix(true,true);
      const hip=point(f.hip),d=goal.clone().sub(hip),l1=f.lower.position.length(),l2=f.center.length();
      const len=MathUtils.clamp(d.length(),Math.abs(l2-l1)+.012,l1+l2-.003);d.normalize();
      const along=(l1*l1-l2*l2+len*len)/(2*len),off=Math.sqrt(Math.max(0,l1*l1-along*along));
      const pole=new Vector3(sign*.18,0,1);pole.addScaledVector(d,-pole.dot(d)).normalize();
      const knee=hip.clone().addScaledVector(d,along).addScaledVector(pole,off),end=hip.clone().addScaledVector(d,len);
      aimAxis(f.hip,f.lower.position,knee.clone().sub(hip));aimAxis(f.lower,f.center,end.sub(knee));
      soleMatrix.multiplyMatrices(inverseModel,f.lower.matrixWorld);
      let low=Infinity;
      for(let i=0;i<f.pts.length;i++)low=Math.min(low,f.scratch[i].copy(f.pts[i]).applyMatrix4(soleMatrix).y);
      const center=f.center.clone().applyMatrix4(soleMatrix);
      const dx=target.x-center.x,dz=target.z-center.z,dy=ground-low;
      goal.x+=dx*.7;goal.z+=dz*.7;goal.y+=MathUtils.clamp(dy*.55,-.035,.035);
      if(Math.max(Math.abs(dx),Math.abs(dz),Math.abs(dy))<.0006)break;
    }
    if(weight<1){for(const bone of [f.hip,f.lower])bone.quaternion.copy(neutral[bone.name].q.clone().slerp(bone.quaternion,weight)).normalize();f.hip.updateWorldMatrix(true,true);}
  }
  // Remove residual floor penetration after the foot solves. The minimum
  // transformed sole sample belongs to the grounded/supporting foot unless
  // a deliberately airborne routine is running.
  function settleTravelFloor(w){
    let low=Infinity;
    for(const s of sides){
      const f=feet[s];soleMatrix.multiplyMatrices(inverseModel,f.lower.matrixWorld);
      for(let i=0;i<f.pts.length;i++)low=Math.min(low,f.scratch[i].copy(f.pts[i]).applyMatrix4(soleMatrix).y-f.floor);
    }
    bones.Root.position.y-=Math.min(0,low)*w;
    bones.Root.updateWorldMatrix(true,true);
  }
  // Eight distinct contact phases for travelling routines: lead, follow,
  // return, close, then repeat to the opposite side. A planted foot keeps
  // the same target through the entire adjacent step.
  function travelPose(u,w){
    const phase=u*8,k=Math.min(7,Math.floor(phase)),t=phase-k;
    const half=k<4?1:-1,step=k%4,lead=half===1?"R":"L",follow=lead==="R"?"L":"R";
    const mover=step===0||step===3?lead:follow;
    const ease=smooth(t),arc=Math.sin(Math.PI*t)**2;
    const dx=half*.12;
    const offsets={L:0,R:0};
    if(step===0)offsets[lead]=ease;
    if(step===1){offsets[lead]=1;offsets[follow]=ease;}
    if(step===2){offsets[lead]=1;offsets[follow]=1-ease;}
    if(step===3)offsets[lead]=1-ease;
    const root=bones.Root,center=(offsets.L+offsets.R)/2;
    const weight=smooth(Math.max(center,arc)*w/.25);
    root.position.x+=dx*center*w;
    root.position.y-=(.047*center+.027*arc+.02*Math.abs(offsets.L-offsets.R))*w;
    root.updateWorldMatrix(true,true);
    for(const s of sides){
      const f=feet[s],d=f.at.clone(),height=s===mover?.065*arc*w:0;
      d.x+=dx*offsets[s]*w;d.y+=height;
      solveFoot(s,d,f.floor+height,weight);
    }
    settleTravelFloor(w);
    return {travel:half*center};
  }
  function stepPose(kind,u,w){
    const root=bones.Root;
    if(kind==="side")return travelPose(u,w);
    if(kind==="hop"){
      root.position.y+=.085*Math.sin(Math.PI*(u*4%1))**2*w;
      root.updateWorldMatrix(true,true);
      return null;
    }
    // Four short low heel-presenting touches with a held contact and
    // small lift before the sole returns to the neutral stance.
    const phase=u*4,k=Math.floor(phase),t=phase-k;
    const moving=k%2===0?"L":"R",sign=moving==="L"?-1:1;
    const arc=Math.sin(Math.PI*t)**2;
    const reach=smooth(t/.30)*smooth((1-t)/.30);
    const lift=.045*(Math.sin(Math.PI*Math.min(1,t/.35))**2+Math.sin(Math.PI*Math.max(0,(t-.65)/.35))**2);
    const weight=smooth(Math.max(arc,reach)*w/.34);
    root.position.x-=sign*.016*arc*w;
    root.position.y-=.015*arc*w;
    root.position.z-=.025*reach*w;
    root.updateWorldMatrix(true,true);
    for(const s of sides){
      const f=feet[s],d=f.at.clone(),height=s===moving?lift*w:0;
      if(s===moving){d.z+=.105*reach*w;d.y+=height;}
      solveFoot(s,d,f.floor+height,weight);
    }
    settleTravelFloor(w);
    return null;
  }
  function plantedPose(kind,phase,w){
    const beat=Math.sin(phase*4),pulse=(1-Math.cos(phase*4))/2,side=Math.sin(phase*2);
    const root=bones.Root;
    if(kind==="booty"){
      root.position.x+=.045*beat*w;root.position.y-=(.130+.012*pulse)*w;root.position.z-=.080*w;
      turn("Root",Z,5*beat*w);turn("Spine",X,51*w);turn("Chest",X,12*w);turn("Head",X,-27*w);
    }else if(kind==="head"){
      root.position.y-=.014*pulse*w;turn("Spine",Z,2*side*w);turn("Chest",X,4*beat*w);turn("Head",X,21*beat*w);turn("Head",Z,5*side*w);
    }else if(kind==="shoulder"){
      root.position.y-=.018*pulse*w;turn("Spine",Z,5*side*w);turn("Chest",Y,13*side*w);turn("Head",Z,-6*side*w);
    }else if(kind==="hip"){
      root.position.x+=.057*side*w;root.position.y-=(.022+.013*pulse)*w;
      turn("Root",Z,-6*side*w);turn("Spine",Z,11*side*w);turn("Chest",Y,8*side*w);
    }else if(kind==="pump"){
      root.position.y-=.035*pulse*w;turn("Chest",X,6*beat*w);turn("Head",X,-6*beat*w);
    }else{
      root.position.y-=(.018+.025*pulse)*w;root.position.z+=.027*side*w;
      turn("Spine",X,12*Math.sin(phase*2)*w);turn("Chest",X,14*Math.sin(phase*2-.7)*w);turn("Head",X,10*Math.sin(phase*2-1.4)*w);
    }
    model.updateWorldMatrix(true,true);
    for(const s of sides){
      const f=feet[s],sign=s==="L"?-1:1;
      solveFoot(s,f.at,f.floor,smooth(w/.55));
      if(kind==="booty"){
        // The plush mitts extend well beyond the hand bones. Keep the
        // elbows out and the hands forward of the knee/upper-leg envelope
        // rather than targeting the center of a knee bone.
        arms(s,[sign*.95,-.20,.22],[sign*.24,-.74,.70],w);
      }else if(kind==="head"){
        arms(s,[sign*.38,-.87,.12],[sign*.15,-.88,.35],w*.45);
      }else if(kind==="shoulder"){
        const roll=Math.sin(phase*2+sign*Math.PI/2),raise=Math.cos(phase*2+sign*Math.PI/2);
        turn("Shoulder_"+s,Z,sign*10*raise*w);
        arms(s,[sign*.70,-.48+.28*raise,.25+.30*roll],[sign*.25,.10+.34*raise,.8],w);
      }else if(kind==="hip"){
        arms(s,[sign*.48,-.78,.1],[sign*.15,-.66,.55],w);
      }else if(kind==="pump"){
        const up=(1+sign*beat)/2;
        arms(s,[sign*.52,-.42+.98*up,.35],[sign*.28,.18+.72*up,.65],w);
      }else{
        arms(s,[sign*.45,-.74,.26+.30*side],[sign*.28,-.35+.4*side,.75],w);
      }
    }
  }
  function reset(){
    for(const n of names){bones[n].position.copy(neutral[n].p);bones[n].quaternion.copy(neutral[n].q);}
  }
  try{
    reset();model.updateWorldMatrix(true,true);model.getWorldQuaternion(modelQ);captureFeet();
    return specs.map(spec=>{
      const {duration,kind}=spec,frames=Math.ceil(duration*36),times=[],p=[],quats=Object.fromEntries(names.map(n=>[n,[]]));
      for(let i=0;i<=frames;i++){
        const t=duration*i/frames,u=i/frames,phase=TAU*u;
        // Dance cycles stay at full strength. Only the personality controller
        // blends into and out of an action; never fade to rest at a loop seam.
        const w=1;
        reset();
        if(spec.footwork){
          // Shuffle doubles the footwork cadence; bounce has an eased,
          // syncopated single cycle. Soften the baked leg excursions.
          const v=kind==="shuffle"?(u*2)%1:u+.045*Math.sin(TAU*u);
          const sampleTime=(i===frames?1:v)*source.duration;
          for(const n of legs){
            const ip=lowerSamples.get(n+".position"),iq=lowerSamples.get(n+".quaternion");
            const strength=kind==="shuffle"?.72:.85;
            if(ip)bones[n].position.fromArray(ip.evaluate(sampleTime)).lerp(neutral[n].p,1-strength*w);
            if(iq)bones[n].quaternion.fromArray(iq.evaluate(sampleTime)).normalize().slerp(neutral[n].q,1-strength*w);
          }
        }
        model.updateWorldMatrix(true,true);model.getWorldQuaternion(modelQ);
        if(spec.planted){
          plantedPose(kind,phase,w);
        }else if(spec.steps){
          const motion=stepPose(kind,u,w);
          const beat=Math.sin(phase*4),bump=(1-Math.cos(phase*4))/2;
          if(kind==="side"){
            // Chest is above the leg hierarchy; moving Spine here would undo foot placement.
            const swing=motion.travel;
            turn("Chest",Z,-13*swing*w);turn("Chest",Y,-7*swing*w);turn("Head",Z,5*swing*w);
            // Both arms swing toward the direction of the broad lateral
            // travel, with the trailing arm sweeping low.
            for(const s of sides){const sign=s==="L"?-1:1;
              const open=.5+.5*sign*swing;
              arms(s,[sign*(.40+.54*open),-.78+.68*open,.08],[sign*(.25+.63*open),-.62+.73*open,.37],w);
            }
          }else if(kind==="heel"){
            const twist=Math.sin(phase*4);
            turn("Chest",Z,8*twist*w);turn("Chest",Y,24*twist*w);turn("Head",Y,-12*twist*w);
            for(const s of sides){const sign=s==="L"?-1:1;
              arms(s,[sign*.53,-.70,.20],[sign*.14,.12+.36*(1+sign*twist),.85],w);
            }
          }else if(kind==="hop"){
            turn("Chest",X,8*beat*w);
            for(const s of sides){const sign=s==="L"?-1:1;arms(s,[sign*.70,-.55+.85*bump,.24],[sign*.42,.22+.55*bump,.65],w);}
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
