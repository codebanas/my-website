// CG locomotion: world-space planted footprints, analytic leg IK and a
// gesture-exclusive two-finger input. No changes to the GLB or its 11 clips.
import {Vector3,Quaternion,Matrix4,MathUtils} from "three";
const {clamp,lerp}=MathUtils;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1);
const SIDES=["L","R"],other=s=>s==="L"?"R":"L";
// Gesture is exclusive until ALL fingers lift. Sign convention: close = +,
// spread = -. A stationary pinch decays; no latent long-running command.
export function createWalkPinch(){
  let engaged=false,blocked=false,previous=0,last=0,lastSignal=0,strength=0,carry=0;
  const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  function start(t,now){
    if(t.length>=2){
      if(!engaged){engaged=true;blocked=t.length!==2;previous=distance(t);last=lastSignal=now;strength=carry=0;}
      if(t.length!==2){blocked=true;strength=0;}
      return true;
    }
    return engaged;
  }
  function move(t,now){
    if(!engaged&&t.length>=2)start(t,now);
    if(!engaged)return false;
    if(t.length!==2){blocked=true;strength=0;return true;}
    if(blocked)return true;
    const d=distance(t),delta=previous-d,dt=clamp((now-last)/1000,.008,.12);
    previous=d;last=now;carry+=delta;
    if(Math.abs(carry)>=3){
      const v=clamp(carry/(dt*220),-1,1);
      strength=Math.sign(v)===Math.sign(strength)?lerp(strength,v,.64):v;
      if(Math.abs(strength)<.23)strength=Math.sign(v)*.23;
      carry=0;lastSignal=now;
    }
    return true;
  }
  function end(t){if(!engaged)return false;strength=carry=0;blocked=true;if(!t.length){engaged=false;blocked=false;}return true;}
  function cancel(){strength=carry=0;engaged=blocked=false;}
  function sample(now){if(!engaged||blocked||now-lastSignal>180)return 0;return strength*(1-smooth((now-lastSignal-65)/115));}
  return {start,move,end,cancel,sample,get engaged(){return engaged;}};
}

export function createWalkController({model,heading,anchor,onStep=()=>{},limitStride=null}){
  let skin;const bones={};model.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh&&o.name==="Body_Suit")skin=o;});
  const required=["Root","Spine","Chest",...SIDES.flatMap(s=>["Hip","UpperLeg","LowerLeg","UpperArm","ForeArm","Hand"].map(n=>n+"_"+s))];
  if(!skin||required.some(n=>!bones[n]))return {start:()=>false,setIntent(){},stop(){},restore(){},reset(){},update(){},get active(){return false;}};
  const root=bones.Root,footInfo={},saved=new Map(),matrix=new Matrix4();
  const q=new Quaternion(),pq=new Quaternion(),hq=new Quaternion(),identity=new Quaternion(),a=new Vector3(),b=new Vector3(),v=new Vector3();
  const point=o=>heading.worldToLocal(o.getWorldPosition(new Vector3()));
  const worldPoint=(o,p)=>o.localToWorld(p.clone());
  const currentAnchor=()=>anchor.getWorldPosition(new Vector3());
  const scale=()=>Math.max(.0001,Math.abs(heading.getWorldScale(new Vector3()).x));
  const moveAnchor=p=>{anchor.position.copy(anchor.parent?anchor.parent.worldToLocal(p.clone()):p);anchor.updateMatrixWorld(true);};
  function save(o){if(!saved.has(o))saved.set(o,{p:o.position.clone(),q:o.quaternion.clone()});}
  function restore(){for(const [o,s] of saved){o.position.copy(s.p);o.quaternion.copy(s.q);}saved.clear();}
  function rootAt(p){save(root);root.position.copy(root.parent.worldToLocal(heading.localToWorld(p.clone())));root.updateWorldMatrix(true,true);}
  function rotate(o,axis,angle){
    save(o);heading.getWorldQuaternion(hq);o.parent.getWorldQuaternion(pq).invert();a.copy(axis).applyQuaternion(hq).applyQuaternion(pq).normalize();
    o.quaternion.premultiply(q.setFromAxisAngle(a,angle)).normalize();o.updateWorldMatrix(true,true);
  }
  function aim(o,localAxis,dir){
    save(o);heading.getWorldQuaternion(hq);o.parent.getWorldQuaternion(pq).invert();
    a.copy(localAxis).applyQuaternion(o.quaternion).normalize();b.copy(dir).applyQuaternion(hq).applyQuaternion(pq).normalize();
    o.quaternion.premultiply(q.setFromUnitVectors(a,b)).normalize();o.updateWorldMatrix(true,true);
  }
  // Cache rigid-weight sole candidates ONCE, not all vertices per frame.
  anchor.updateMatrixWorld(true);const attrs=skin.geometry.attributes;
  for(const side of SIDES){
    const lower=bones["LowerLeg_"+side],idx=skin.skeleton.bones.indexOf(lower),rows=[];
    for(let i=0;i<attrs.position.count;i++){
      let w=0;for(let j=0;j<4;j++)if(attrs.skinIndex.getComponent(i,j)===idx)w+=attrs.skinWeight.getComponent(i,j);
      if(w<.98)continue;
      skin.getVertexPosition(i,v).applyMatrix4(skin.matrixWorld);rows.push([i,heading.worldToLocal(v.clone()).y]);
    }
    rows.sort((a,b)=>a[1]-b[1]);const min=rows[0]?.[1]??0;
    footInfo[side]={lower,upper:bones["UpperLeg_"+side],indices:rows.filter(x=>x[1]<min+.105).slice(0,320).map(x=>x[0])};
  }
  function capture(side){
    const f=footInfo[side],pts=f.indices.map(i=>f.lower.worldToLocal(skin.getVertexPosition(i,new Vector3()).applyMatrix4(skin.matrixWorld)));
    const sorted=pts.map(p=>({p,y:heading.worldToLocal(worldPoint(f.lower,p)).y})).sort((a,b)=>a.y-b.y);
    const center=new Vector3();const n=Math.min(12,sorted.length);
    if(n){for(let i=0;i<n;i++)center.add(sorted[i].p);center.multiplyScalar(1/n);}else center.set(0,.39,0);
    const list=pts.length?pts:[center.clone()];
    return {...f,center,pts:list,scratch:list.map(()=>new Vector3())};
  }
  function contact(f){
    f.lower.updateWorldMatrix(true,false);heading.updateWorldMatrix(true,false);
    matrix.copy(heading.matrixWorld).invert().multiply(f.lower.matrixWorld);
    for(let i=0;i<f.pts.length;i++)f.scratch[i].copy(f.pts[i]).applyMatrix4(matrix);
    f.scratch.sort((a,b)=>a.y-b.y);
    const mean=new Vector3(),n=Math.min(12,f.scratch.length);
    for(let i=0;i<n;i++)mean.add(f.scratch[i]);return {y:f.scratch[0].y,mean:mean.multiplyScalar(1/n)};
  }
  function solve(f,target,side){
    const hip=point(f.upper),old=point(f.lower),d=target.clone().sub(hip),l1=f.lower.position.length(),l2=f.center.length();
    const len=clamp(d.length(),Math.abs(l2-l1)+.004,l1+l2-.002);d.normalize();
    const along=(l1*l1-l2*l2+len*len)/(2*len),off=Math.sqrt(Math.max(0,l1*l1-along*along));
    const natural=old.sub(hip);natural.addScaledVector(d,-natural.dot(d));
    const pole=new Vector3(side==="L"?-.32:.32,0,1);
    pole.addScaledVector(d,-pole.dot(d)).normalize();
    natural.addScaledVector(d,-natural.dot(d)).normalize();
    if(natural.lengthSq()<1e-6)natural.copy(pole);
    natural.lerp(pole,.35).addScaledVector(d,-natural.dot(d)).normalize();
    const knee=hip.clone().addScaledVector(d,along).addScaledVector(natural,off),end=hip.clone().addScaledVector(d,len);
    aim(f.upper,Y,knee.clone().sub(hip));aim(f.lower,f.center,end.sub(knee));
  }
  function lock(f,target,ground,side){
    const goal=target.clone();for(let i=0;i<5;i++){
      solve(f,goal,side);const c=contact(f),dx=target.x-c.mean.x,dz=target.z-c.mean.z,dy=ground-c.y;
      goal.x+=dx*.85;goal.z+=dz*.85;goal.y+=dy;
      if(Math.max(Math.abs(dx),Math.abs(dz),Math.abs(dy))<.0006)break;
    }
  }
  let run=null,intent=0,placement=null;
  function rememberPlacement(){placement=currentAnchor();}
  function start({fixedSteps=0,keyboardYaw=null,homeTarget=null}={}){
    if(run)return true;
    anchor.updateMatrixWorld(true);
    const floor=currentAnchor().y,feet={L:capture("L"),R:capture("R")},targets={},offsets={};
    for(const s of SIDES){const c=contact(feet[s]);offsets[s]=c.mean.clone();offsets[s].y=0;targets[s]=heading.localToWorld(c.mean.clone());targets[s].y=floor;}
    const center=offsets.L.clone().add(offsets.R).multiplyScalar(.5);
    for(const s of SIDES)offsets[s].sub(center);
    run={feet,targets,offsets,center,floor,side:"L",step:null,lead:keyboardYaw!==null||fixedSteps?0:.18,started:false,stop:false,direction:1,firstIntent:intent,fixedSteps,completedSteps:0,fixedYaw:heading.rotation.y,keyboardYaw,keyboardReleased:false,progressSteps:0,homeTarget,homeSettle:false,homeAlignedSteps:0};
    return true;
  }
  function setIntent(value){intent=clamp(Number.isFinite(value)?value:0,-1,1);if(run&&Math.abs(intent)>.08)run.stop=false;}
  function stop(){intent=0;if(run)run.stop=true;}
  function setKeyboardDirection(yaw){if(!run||run.keyboardYaw===null||(yaw!==null&&run.step?.final))return false;if(yaw===null)run.keyboardReleased=true;else{run.keyboardYaw=yaw;run.keyboardReleased=false;run.stop=false;intent=1;}return true;}
  function reset(){restore();run=null;intent=0;placement=null;}
  function cameraPlan(camera,r){
    const origin=currentAnchor(),cp=camera.getWorldPosition(new Vector3()),dir=cp.sub(origin);dir.y=0;
    const distance=dir.length();if(distance<.012)return {dir:new Vector3(),distance,desired:heading.rotation.y};
    dir.multiplyScalar(1/distance);
    // heading yaw is relative to the stable placement group, not the camera.
    anchor.getWorldQuaternion(hq).invert();const local=dir.clone().applyQuaternion(hq);
    return {dir,distance,desired:Math.atan2(local.x,local.z)};
  }
  function plan(camera,r){
    const s=r.side,k=other(s),p=cameraPlan(camera,r);
    const keyboard=r.keyboardYaw!==null,homing=!!r.homeTarget&&!r.stop;
    const kScale=scale(),at=currentAnchor();
    if(homing){
      p.dir.copy(r.homeTarget.position).sub(at);p.dir.y=0;p.distance=p.dir.length();
      if(p.distance<=Math.max(.045,kScale*.48))r.homeSettle=true;
      if(p.distance>1e-7)p.dir.multiplyScalar(1/p.distance);
      anchor.getWorldQuaternion(hq).invert();const local=p.dir.clone().applyQuaternion(hq);
      p.desired=r.homeSettle?r.homeTarget.heading:Math.atan2(local.x,local.z);
    }
    if(!homing&&(r.fixedSteps||keyboard)){p.desired=keyboard?r.keyboardYaw:r.fixedYaw;p.dir.set(Math.sin(p.desired),0,Math.cos(p.desired)).applyQuaternion(anchor.getWorldQuaternion(hq));}
    const command=!r.started&&!r.stop&&Math.abs(intent)<.08?r.firstIntent:intent;
    const amount=Math.abs(command),keyboardAligned=!keyboard||Math.abs(wrap(r.keyboardYaw-heading.rotation.y))<.055;
    const closing=r.stop||amount<.08||(r.fixedSteps>0&&r.completedSteps>=r.fixedSteps-1)||(keyboard&&r.keyboardReleased&&r.progressSteps>0&&keyboardAligned);
    if(closing&&!r.started){run=null;return;}
    const currentYaw=heading.rotation.y,dyaw=closing?0:wrap(p.desired-currentYaw);
    const yawDelta=clamp(dyaw,keyboard||homing?-1.05:-.51,keyboard||homing?1.05:.51),newYaw=wrap(currentYaw+yawDelta);
    const sign=command>=0?1:-1;
    // Keyboard steering advances during the pivot, rather than waiting for
    // several turn-only footfalls. Use a smaller stride at larger angles;
    // the planted foot and IK still constrain the movement. Other modes retain
    // their original pivot-first timing.
    const steer=keyboard?lerp(1,.28,smooth(Math.abs(dyaw)/Math.PI)):Math.abs(dyaw)<.48?1:0;
    let stride=!closing&&p.dir.lengthSq()>.5?(.20+.26*amount)*kScale*steer:0;
    const minDist=Math.max(.20,kScale*1.4);
    if(homing){stride=Math.min(stride,p.distance*.85);}
    else if(r.fixedSteps||keyboard){
      if(placement){const far=at.clone().sub(placement);far.y=0;if(far.length()>.32&&far.dot(p.dir)*sign>0)stride=0;}
    }else if(sign>0)stride=Math.min(stride,Math.max(0,p.distance-minDist));
    else stride=Math.min(stride,Math.max(0,2.0-p.distance));
    if(placement&&!homing){
      const far=at.clone().sub(placement);far.y=0;
      if(far.length()>1.15&&far.dot(p.dir)*sign>0)stride=0;
    }
    if(limitStride&&!homing&&!closing)stride=limitStride(at,p.dir,sign,stride);
    const limited=!homing&&!closing&&stride<.002&&Math.abs(dyaw)<.055;
    if(limited){
      if(!r.started){run=null;return;}
      r.stop=true;
    }
    const homeAligned=homing&&r.homeSettle&&Math.abs(wrap(r.homeTarget.heading-newYaw))<.001;
    const homeFinal=homeAligned&&r.homeAlignedSteps>=1;
    const final=closing||limited||homeFinal;
    const finalYaw=homeFinal?r.homeTarget.heading:final?currentYaw:newYaw;
    const qYaw=new Quaternion().setFromAxisAngle(Y,finalYaw);
    anchor.getWorldQuaternion(hq);qYaw.premultiply(hq);
    const delta=r.offsets[s].clone().sub(r.offsets[k]).multiplyScalar(kScale).applyQuaternion(qYaw);
    const end=r.targets[k].clone().add(delta);
    if(homing&&r.homeSettle){
      end.copy(r.homeTarget.position).add(r.offsets[s].clone().add(r.center).multiplyScalar(kScale).applyQuaternion(qYaw));
    }else if(!final)end.addScaledVector(p.dir,sign*stride);
    end.y=r.floor;
    const mid=end.clone().add(r.targets[k]).multiplyScalar(.5);
    // Neutral midpoint offset is usually within <1mm of the heading origin.
    mid.sub(r.center.clone().multiplyScalar(kScale).applyQuaternion(qYaw));mid.y=r.floor;
    if(homeFinal)mid.copy(r.homeTarget.position).setY(r.floor);
    r.step={side:s,stand:k,from:r.targets[s].clone(),to:end,anchorFrom:at,anchorTo:mid,yawFrom:currentYaw,yawTo:finalYaw,
      t:0,duration:keyboard?(final?.28:Math.abs(dyaw)>.48?.22:.31):r.fixedSteps?(final?.28:.33):final?.42:homing&&Math.abs(dyaw)>.48?.29:lerp(.59,.36,amount),final,limitStop:limited,stride,sign,homeAligned,homeFinal};
    r.started=true;r.direction=sign;
  }
  function pose(r,step,t){
    const f=step.side,k=step.stand,sign=f==="L"?-1:1,blend=smooth(t);
    // Midpoint transfer moves the *placement anchor* over the planted foot.
    // Its Y never changes; actual feet are solved against fixed world points.
    const anchorPos=step.anchorFrom.clone().lerp(step.anchorTo,blend);anchorPos.y=r.floor;
    moveAnchor(anchorPos);heading.rotation.y=wrap(step.yawFrom+wrap(step.yawTo-step.yawFrom)*blend);anchor.updateMatrixWorld(true);
    const swingT=smooth(clamp((t-.11)/.79,0,1));
    const lift=Math.sin(Math.PI*swingT)**1.35*(step.final?.065:.11);
    const freeWorld=step.from.clone().lerp(step.to,swingT);freeWorld.y=r.floor+lift*scale();
    const standTarget=heading.worldToLocal(r.targets[k].clone()),freeTarget=heading.worldToLocal(freeWorld);
    const floor=heading.worldToLocal(new Vector3(anchorPos.x,r.floor,anchorPos.z)).y;
    const arc=Math.sin(Math.PI*t),baseRoot=point(root);
    // Tiny weight shift and shoulder lead. Keep torso near upright and knees soft.
    const desired=baseRoot.clone();desired.x+=-sign*.035*arc;desired.y-=.020*arc;
    rootAt(desired);
    let drop=0;for(const [side,target] of [[k,standTarget],[f,freeTarget]]){
      const foot=r.feet[side],hip=point(foot.upper),dx=hip.x-target.x,dz=hip.z-target.z,max=foot.lower.position.length()+foot.center.length()-.014;
      const reachable=Math.sqrt(Math.max(.001,max*max-dx*dx-dz*dz));drop=Math.max(drop,hip.y-target.y-reachable);
    }
    if(drop>0){desired.y-=drop;rootAt(desired);}
    lock(r.feet[k],standTarget,floor,k);
    const c=contact(r.feet[k]),fix=point(root);
    fix.x+=standTarget.x-c.mean.x;fix.z+=standTarget.z-c.mean.z;fix.y+=floor-c.y;rootAt(fix);
    lock(r.feet[f],freeTarget,floor+lift,f);
    const sway=arc*(step.final?.55:1);
    rotate(bones.Chest,Z,sign*.025*sway);rotate(bones.Chest,Y,-sign*.07*sway*step.sign);
    rotate(bones["UpperArm_"+k],X,-.32*sway*step.sign);rotate(bones["ForeArm_"+k],X,-.19*sway);
    rotate(bones["UpperArm_"+f],X,.19*sway*step.sign);rotate(bones["ForeArm_"+f],X,-.10*sway);
    rotate(bones["Hand_"+k],X,-.06*sway);
    model.updateWorldMatrix(true,true);
  }
  function update(dt,camera){
    if(!run||!camera)return;const r=run;
    if(r.lead>0){r.lead-=dt;if(intent===0&&r.stop){run=null;return;}if(r.lead>0)return;}
    if(!r.step)plan(camera,r);
    if(!run||!r.step)return;
    const step=r.step;step.t=Math.min(step.duration,step.t+dt);pose(r,step,step.t/step.duration);
    if(step.t>=step.duration-1e-8){
      r.targets[step.side].copy(step.to);r.side=other(step.side);r.step=null;r.completedSteps++;if(step.homeAligned)r.homeAlignedSteps++;else r.homeAlignedSteps=0;if(!step.final&&step.stride>.002)r.progressSteps++;onStep({number:r.completedSteps,final:step.final});
      if(step.final&&(r.fixedSteps||r.keyboardYaw!==null||r.homeTarget||step.limitStop||Math.abs(intent)<.08)){run=null;if(r.fixedSteps||r.keyboardYaw!==null||r.homeTarget)intent=0;}
    }
  }
  function translateWalk(axis,delta){
    if(!run||!delta)return;
    for(const target of Object.values(run.targets))target[axis]+=delta;
    if(run.step)for(const key of ["from","to","anchorFrom","anchorTo"])run.step[key][axis]+=delta;
  }
  const translateX=dx=>translateWalk("x",dx),translateZ=dz=>translateWalk("z",dz);
  return {start,setIntent,setKeyboardDirection,stop,restore,reset,rememberPlacement,update,translateX,translateZ,get active(){return !!run;},get intent(){return intent;}};
}
