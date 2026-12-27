// CG: additive limb reactions. Never writes the GLB, the placement anchor,
// heading transform, mixer clips or corrective morph weights.
import { Vector3, Quaternion, Matrix4, MathUtils } from "three";
const {clamp,lerp}=MathUtils;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const ramp=(t,a,b)=>smooth((t-a)/(b-a));
const bell=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
const SIDES=["L","R"];
const Y=new Vector3(0,1,0), X=new Vector3(1,0,0), Z=new Vector3(0,0,1);
const limbRE=/^(arm|leg)_([LR])$/;
const boneRegion=n=>{
  const m=/^(Shoulder|UpperArm|ForeArm|Hand|Hip|UpperLeg|LowerLeg)_([LR])$/.exec(n);
  return m ? (/Arm|Hand|Shoulder/.test(m[1])?"arm_":"leg_")+m[2] : n==="Head"||n==="Neck"?"head":"body";
};
// Classify the actual nearest visible triangle, not a broad bone-center hitbox.
// Skin weights are interpolated at the intersection on the continuous rubber mesh.
export function classifyRobotHit(hit) {
  const o=hit?.object;if(!o)return null;
  for(let p=o;p;p=p.parent)if(!p.visible)return null;
  if(!o.isSkinnedMesh){
    for(let p=o;p;p=p.parent)if(p.name==="Head"||/^Eye_|^Visor|^Back_Hole/i.test(p.name))return "head";
    return "body";
  }
  const {skinIndex:si,skinWeight:sw}=o.geometry.attributes;
  if(!si||!sw||!hit.face)return "body";
  const bary=hit.barycoord || new Vector3(1/3,1/3,1/3);
  const score={body:0,head:0,arm_L:0,arm_R:0,leg_L:0,leg_R:0};
  [hit.face.a,hit.face.b,hit.face.c].forEach((i,k)=>{
    for(let j=0;j<4;j++){
      const name=o.skeleton.bones[si.getComponent(i,j)]?.name;
      score[boneRegion(name)||"body"]+=sw.getComponent(i,j)*bary.getComponent(k);
    }
  });
  const key=Object.keys(score).sort((a,b)=>score[b]-score[a])[0];
  return score[key]>.40?key:"body";
}
// Mobile retains the original delayed, exclusive burst. Desktop can start a
// provisional limb reaction at once; a later combo replaces it with the flip.
export function createTapBurst({onSingle,onDouble,onTriple,delay=320,immediateSingle=false,immediateTriple=false,setTimer=setTimeout,clearTimer=clearTimeout}){
  let count=0,first=null,timer=null;
  function cancel(){if(timer!==null)clearTimer(timer);timer=null;count=0;first=null;}
  function tap(region){
    if(!count)first=region;
    count++;
    if(timer!==null)clearTimer(timer);
    if(count===1&&immediateSingle&&limbRE.test(region||""))onSingle(region);
    if(count>=3&&immediateTriple){cancel();onTriple();return;}
    timer=setTimer(()=>{
      const n=count,r=first;cancel();
      if(n>=3)onTriple();else if(n===2)onDouble();else if(!immediateSingle&&limbRE.test(r||""))onSingle(r);
    },delay);
  }
  return {tap,cancel};
}
export function createLimbPokeLayer({model,heading,anchor}){
  const bones={};let skin;
  model.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh&&o.name==="Body_Suit")skin=o;});
  const names=["Root","Spine","Chest","Head",...SIDES.flatMap(s=>["Hip","UpperLeg","LowerLeg","Shoulder","UpperArm","ForeArm","Hand"].map(n=>n+"_"+s))];
  if(!skin||names.some(n=>!bones[n]))return {start:()=>false,advance(){},restore(){},cancel(){},get active(){return false;},get look(){return null;}};
  const root=bones.Root;
  const snapshots=new Map(),q=new Quaternion(),pq=new Quaternion(),hq=new Quaternion();
  const p=new Vector3(),a=new Vector3(),b=new Vector3(),contactMatrix=new Matrix4();
  const footInfo={},tmp=new Quaternion(),identity=new Quaternion();
  let reaction=null;
  const point=(o,out=new Vector3())=>heading.worldToLocal(o.getWorldPosition(out));
  const localPoint=(o,pt,out=new Vector3())=>heading.worldToLocal(o.localToWorld(out.copy(pt)));
  function setRootPoint(pos){root.position.copy(root.parent.worldToLocal(heading.localToWorld(p.copy(pos))));root.updateWorldMatrix(true,true);}
  function save(o){if(!snapshots.has(o))snapshots.set(o,{q:o.quaternion.clone(),p:o.position.clone()});}
  function restore(){for(const [o,s] of snapshots){o.quaternion.copy(s.q);o.position.copy(s.p);}snapshots.clear();}
  function cancel(){restore();reaction=null;}
  function rotateLocal(o,ax,angle){save(o);o.quaternion.multiply(tmp.setFromAxisAngle(ax,angle)).normalize();o.updateWorldMatrix(true,true);}
  function rotateHeading(o,ax,angle){
    save(o);heading.getWorldQuaternion(hq);o.parent.getWorldQuaternion(pq).invert();
    a.copy(ax).applyQuaternion(hq).applyQuaternion(pq).normalize();
    o.quaternion.premultiply(tmp.setFromAxisAngle(a,angle)).normalize();o.updateWorldMatrix(true,true);
  }
  // Aim along a vector expressed in heading coordinates, keeping the bone's
  // pre-existing twist as much as possible. Works when the AR anchor rotates/scales.
  function aim(o,localAxis,dir,amount=1){
    save(o);o.parent.getWorldQuaternion(pq).invert();heading.getWorldQuaternion(hq);
    a.copy(localAxis).applyQuaternion(o.quaternion).normalize();
    b.copy(dir).applyQuaternion(hq).applyQuaternion(pq).normalize();
    q.setFromUnitVectors(a,b);q.slerp(identity,1-amount);
    o.quaternion.premultiply(q).normalize();o.updateWorldMatrix(true,true);
  }
  // Build a small list of actual sole vertices, only once per model.
  // Vertices with almost all their weights on the lower leg move rigidly with it.
  anchor.updateMatrixWorld(true);
  const attrs=skin.geometry.attributes;
  for(const s of SIDES){
    const lower=bones["LowerLeg_"+s],idx=skin.skeleton.bones.indexOf(lower),candidates=[];
    for(let i=0;i<attrs.position.count;i++){
      let w=0;for(let j=0;j<4;j++)if(attrs.skinIndex.getComponent(i,j)===idx)w+=attrs.skinWeight.getComponent(i,j);
      if(w<.98)continue;
      skin.getVertexPosition(i,p).applyMatrix4(skin.matrixWorld);
      const local=heading.worldToLocal(p.clone());
      candidates.push([i,local.y]);
    }
    candidates.sort((a,b)=>a[1]-b[1]);
    const base=candidates[0]?.[1]??0;
    footInfo[s]={indices:candidates.filter(x=>x[1]<base+.10).slice(0,300).map(x=>x[0]),lower,upper:bones["UpperLeg_"+s],hip:bones["Hip_"+s]};
  }
  function captureFoot(s){
    const f=footInfo[s];const pts=f.indices.map(i=>f.lower.worldToLocal(skin.getVertexPosition(i,new Vector3()).applyMatrix4(skin.matrixWorld)));
    const sorted=pts.map(pt=>({pt,y:localPoint(f.lower,pt).y})).sort((a,b)=>a.y-b.y);
    const center=new Vector3();const low=sorted.slice(0,Math.min(12,sorted.length));
    for(const x of low)center.add(x.pt);
    if(low.length)center.multiplyScalar(1/low.length);else center.set(0,.39,0);
    return {...f,center,pts:pts.length?pts:[center.clone()],target:localPoint(f.lower,center),
      lowY:sorted[0]?.y??localPoint(f.lower,center).y};
  }
  function contact(f){
    f.lower.updateWorldMatrix(true,false);heading.updateWorldMatrix(true,false);
    contactMatrix.copy(heading.matrixWorld).invert().multiply(f.lower.matrixWorld);
    const data=f.pts.map(pt=>pt.clone().applyMatrix4(contactMatrix));
    data.sort((a,b)=>a.y-b.y);
    const mean=new Vector3();const n=Math.min(12,data.length);
    for(let i=0;i<n;i++)mean.add(data[i]);
    return {y:data[0].y,mean:mean.multiplyScalar(1/n)};
  }
  function floorY(){return heading.worldToLocal(anchor.getWorldPosition(p)).y;}
  function start(region){
    const m=limbRE.exec(region);if(!m||reaction)return false;
    anchor.updateMatrixWorld(true);
    const kind=m[1],side=m[2],other=side==="L"?"R":"L";
    reaction={kind,side,other,time:0,duration:kind==="leg"?1.75:1.50,
      lookWeight:0,lookTarget:bones[(kind==="arm"?"Hand_":"LowerLeg_")+side]};
    if(kind==="leg"){reaction.feet={L:captureFoot("L"),R:captureFoot("R")};reaction.floor=floorY();}
    return true;
  }
  function solveLeg(f,target,bend,blend){
    const hip=point(f.upper),oldKnee=point(f.lower);
    const d=target.clone().sub(hip);const l1=f.lower.position.length(),l2=f.center.length();
    let len=clamp(d.length(),Math.abs(l2-l1)+.003,l1+l2-.002);
    d.normalize();const along=(l1*l1-l2*l2+len*len)/(2*len);
    const off=Math.sqrt(Math.max(0,l1*l1-along*along));
    const natural=oldKnee.clone().sub(hip);natural.addScaledVector(d,-natural.dot(d));
    if(natural.lengthSq()<1e-7)natural.copy(bend);natural.normalize();
    const pole=bend.clone().addScaledVector(d,-bend.dot(d)).normalize();
    natural.lerp(pole,blend).addScaledVector(d,-natural.dot(d)).normalize();
    const knee=hip.clone().addScaledVector(d,along).addScaledVector(natural,off);
    const end=hip.clone().addScaledVector(d,len);
    aim(f.upper,Y,knee.clone().sub(hip));
    aim(f.lower,f.center,end.sub(knee));
  }
  function lockFoot(f,target,ground,bend,blend){
    // A few small analytic IK refinements compensate for the rounded sole's
    // changing pitch so the visible surface, not an arbitrary joint, meets Y=0.
    const goal=target.clone();
    for(let i=0;i<4;i++){
      solveLeg(f,goal,bend,blend);
      const contactNow=contact(f);
      const err=ground-contactNow.y;
      const dx=target.x-contactNow.mean.x,dz=target.z-contactNow.mean.z;
      goal.x+=dx*.82;goal.y+=err;goal.z+=dz*.82;
      if(Math.max(Math.abs(err),Math.abs(dx),Math.abs(dz))<.0006)break;
    }
  }
  function legPose(r,t){
    const s=r.side,other=r.other,sign=s==="L"?-1:1;
    const free=r.feet[s],stand=r.feet[other];
    const shift=bell(t,.02,.44,1.27,1.72);
    const lift=bell(t,.21,.72,.98,1.32);
    const settle=bell(t,.02,.20,.32,.46)+.45*bell(t,1.22,1.38,1.48,1.65);
    // Shift HIPS over the loaded foot, not the AR placement/heading.
    // Both foot targets are fixed during preparation and recovery.
    const baseRoot=point(root);save(root);
    rotateLocal(bones.Spine,Z,sign*.035*shift);
    const hipDir=new Vector3(-sign*.27,-1,0).normalize();
    aim(stand.hip,Y,hipDir,shift*.88);
    aim(free.hip,Y,new Vector3(sign*.70,-.71,0).normalize(),lift*.30);
    const desired=baseRoot.clone();desired.x=lerp(baseRoot.x,stand.target.x*.92,shift);
    desired.y+=.075*shift-.021*settle;desired.z+=.018*shift;
    setRootPoint(desired);
    const freeTarget=free.target.clone();freeTarget.x-=sign*.045*lift;freeTarget.z+=.085*lift;freeTarget.y+=.205*lift;
    const standTarget=stand.target.clone();
    // Keep both chains reachable. Lower the pelvis during two-foot transfer;
    // at full lift the loaded leg can extend almost straight.
    let drop=0;
    for(const [f,target] of [[stand,standTarget],[free,freeTarget]]){
      const h=point(f.upper),dx=h.x-target.x,dz=h.z-target.z,max=f.lower.position.length()+f.center.length()-.009;
      const maxY=Math.sqrt(Math.max(.001,max*max-dx*dx-dz*dz));
      drop=Math.max(drop,h.y-target.y-maxY);
    }
    if(drop>0){desired.y-=drop;setRootPoint(desired);}
    const poleStand=new Vector3(-sign*.30,0,1),poleFree=new Vector3(sign*.33,0,1);
    const strength=clamp(shift*2+lift,0,1);
    lockFoot(stand,standTarget,r.floor,poleStand,.23*strength);
    // Residual position correction moves the ROOT bone only. The visible
    // contact patch is now fixed to its original floor coordinates, even when
    // IK reaches a limit. Never translate the heading/placement group.
    const planted=contact(stand);
    const corrected=point(root);
    corrected.x+=standTarget.x-planted.mean.x;corrected.z+=standTarget.z-planted.mean.z;
    corrected.y+=r.floor-planted.y;setRootPoint(corrected);
    lockFoot(free,freeTarget,r.floor+.205*lift,poleFree,.70*lift);
    // Gentle asymmetric counterbalance, with elbows alive, not stick arms.
    rotateLocal(bones.Chest,Z,-sign*.075*shift);
    rotateHeading(bones["UpperArm_"+other],Z,-sign*.29*shift);
    rotateHeading(bones["ForeArm_"+other],X,-.24*shift);
    rotateHeading(bones["UpperArm_"+s],X,-.12*shift);
  }
  function armPose(r,t){
    const s=r.side,sign=s==="L"?-1:1;
    const flinch=bell(t,.00,.13,.15,.30),swing=bell(t,.10,.40,.68,1.02),rebound=bell(t,.85,1.00,1.08,1.23);
    // Negative pitch in ROBOT heading coordinates is forward on BOTH mirrored
    // arms; their local X axes point in different directions.
    rotateHeading(bones["UpperArm_"+s],X,-(.12*flinch+.62*swing-.10*rebound));
    rotateHeading(bones["ForeArm_"+s],X,-(.14*flinch+.48*bell(t,.16,.45,.74,1.09)));
    rotateHeading(bones["UpperArm_"+s],Z,sign*.16*swing);
    rotateHeading(bones["Hand_"+s],X,-.13*bell(t,.25,.55,.80,1.15));
    rotateLocal(bones.Chest,Z,sign*.035*swing);
  }
  function advance(dt){
    if(!reaction)return;
    const r=reaction;r.time=Math.min(r.duration,r.time+Math.max(0,dt));
    if(r.time>=r.duration-1e-8){reaction=null;return;}
    if(r.kind==="leg")legPose(r,r.time);else armPose(r,r.time);
    r.lookWeight=ramp(r.time,0,.24)*(1-ramp(r.time,r.kind==="leg"?1.34:1.18,r.duration));
    model.updateWorldMatrix(true,true);
  }
  return {start,advance,restore,cancel,get active(){return !!reaction;},get look(){
    if(!reaction)return null;
    const r=reaction;const target=r.kind==="arm"?point(r.lookTarget):localPoint(r.feet[r.side].lower,r.feet[r.side].center);
    return {target:heading.localToWorld(target),weight:r.lookWeight,kind:r.kind};
  }};
}
