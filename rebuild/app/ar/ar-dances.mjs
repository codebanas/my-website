import {AnimationClip,QuaternionKeyframeTrack,VectorKeyframeTrack,Quaternion,Vector3,MathUtils} from "three";

export const DANCE_OPTIONS=Object.freeze([
  {name:"Dance",label:"Original"},
  {name:"Dance_Groove",label:"Groove"},
  {name:"Dance_Disco",label:"Disco"},
  {name:"Dance_RobotPop",label:"Robot pop"},
  {name:"Dance_Shuffle",label:"Shuffle"},
  {name:"Dance_Bounce",label:"Bounce"},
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
  {name:"Dance_Groove",duration:4.8,kind:"groove"},
  {name:"Dance_Disco",duration:4.8,kind:"disco"},
  {name:"Dance_RobotPop",duration:4.0,kind:"robot"},
  {name:"Dance_Shuffle",duration:4.0,kind:"shuffle",footwork:true},
  {name:"Dance_Bounce",duration:5.2,kind:"bounce",footwork:true},
];

// Generate original upper-body choreography against the existing rig's exact
// neutral joint transforms. The two footwork dances reuse the user's baked,
// grounded lower-body dance cycle, with independent rhythm and arm patterns.
// No new rig/model assets, per-frame IK, or runtime render-loop allocations.
export function createDanceClips(model,source){
  const bones={};model.traverse(o=>{if(o.isBone)bones[o.name]=o;});
  const names=[...legs,...upper];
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
  function reset(){
    for(const n of names){bones[n].position.copy(neutral[n].p);bones[n].quaternion.copy(neutral[n].q);}
  }
  try{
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
        if(kind==="groove"){
          const sway=Math.sin(phase*2);
          turn("Spine",Z,8*sway*w);turn("Chest",Y,11*sway*w);turn("Head",Z,-7*sway*w);
          for(const s of sides){const sign=s==="L"?-1:1,beat=(1+sign*sway)/2;arms(s,[sign*.44,-.85,.18],[sign*.48,.16+.6*beat,.76],w*(.6+.4*beat));}
        }else if(kind==="disco"){
          const reach=Math.sin(phase*2);
          turn("Chest",Y,15*reach*w);turn("Spine",Z,7*reach*w);turn("Head",Z,-6*reach*w);
          for(const s of sides){const sign=s==="L"?-1:1,high=smooth((1+sign*reach)/2);arms(s,[sign*.88,-.42+1.08*high,.28],[sign*.72,-.15+.95*high,.46],w);turn("Hand_"+s,Z,sign*8*w*high);}
        }else if(kind==="robot"){
          // Alternating angular forearm locks, with smooth short moves and holds.
          const beat=u*8,index=Math.floor(beat),blend=smooth((beat-index)/.38);
          const sequence=[-1,1,1,-1,-1,1,1,-1,-1];
          const pop=MathUtils.lerp(sequence[Math.min(7,index)],sequence[Math.min(8,index+1)],blend);
          turn("Chest",Y,14*pop*w);turn("Head",Y,-12*pop*w);
          for(const s of sides){const sign=s==="L"?-1:1,high=(1+sign*pop)/2;arms(s,[sign*.92,-.22,.25],[sign*.12,-.75+1.5*high,.72],w);turn("Hand_"+s,X,18*pop*w);}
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
