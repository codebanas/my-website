// Scene-mounted, unbranded compact portable speaker inspired by the user's
// reference. Separate from Vayn's rig, music tracks, and interaction meshes.
import {Group,Mesh,MeshStandardMaterial,LatheGeometry,Vector2,Vector3,MathUtils} from "three";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {HERO_WALK_DEPTH,HERO_WALK_CONTACT_BACK} from "./ar-stage-boundary.mjs";

export const SPEAKER_GAP_PX=8;
export const SPEAKER_TURN=MathUtils.degToRad(35);
export const randomSpeakerYaw=(random=Math.random)=>random()<.5?-SPEAKER_TURN:SPEAKER_TURN;
export const musicSpeakerVisible=(previous,state)=>state==="loading"?previous:state==="playing";
const W=.100,H=.101,D=.066;
export function speakerGroundFront(rails){
  return rails.back-HERO_WALK_CONTACT_BACK-(rails.front-rails.back)*SPEAKER_GAP_PX/HERO_WALK_DEPTH;
}

export function createVaynSpeaker(scene){
  const mount=new Group();mount.name="VaynMusicSpeaker";mount.visible=false;
  const materials=[];
  const material=(color,roughness=.7,metalness=0)=>{const m=new MeshStandardMaterial({color,roughness,metalness});materials.push(m);return m;};
  const cabinet=material(0x626262,.74),panel=material(0x4c4c4c,.78),
    edge=material(0x282828,.46,.12),cone=material(0x373737,.82),
    cap=material(0x555555,.53),handle=material(0x444444,.48,.14),indicator=material(0xbcbcbc,.35);
  function box(name,w,h,d,r,x,y,z,mat){
    const o=new Mesh(new RoundedBoxGeometry(w,h,d,2,r),mat);o.name=name;o.position.set(x,y,z);mount.add(o);return o;
  }
  box("SpeakerCabinet",W,H,D,.004,0,H/2,0,cabinet);
  box("SpeakerBaffle",W-.004,H-.004,.003,.0015,0,H/2,D/2,panel);
  // Portable carry handle: a soft-cornered rectangular loop.
  for(const x of [-.025,.025])box("SpeakerHandlePost",.005,.014,.006,.002,x,H+.005,0,handle);
  box("SpeakerHandleGrip",.055,.005,.006,.0025,0,H+.014,0,handle);
  // Lathed surrounds and recessed-profile cones, facing +Z.
  function radial(name,profile,x,y,mat){
    const g=new LatheGeometry(profile.map(([r,z])=>new Vector2(r,z)),28);
    g.rotateX(Math.PI/2);
    const o=new Mesh(g,mat);o.name=name;o.position.set(x,y,D/2+.0016);mount.add(o);
  }
  function driver(x,y,r,label){
    radial(label+"Surround",[[r*.91,0],[r,.0015],[r,.003],[r*.94,.004],[r*.83,.0038],[r*.78,.0015]],x,y,edge);
    radial(label+"Cone",[[0,.0003],[r*.22,.0003],[r*.55,.0009],[r*.78,.0022]].reverse(),x,y,cone);
    radial(label+"DustCap",[[0,.0032],[r*.12,.0031],[r*.23,.0024],[r*.30,.0005]].reverse(),x,y,cap);
  }
  driver(-.008,.043,.029,"Woofer");
  driver(.031,.079,.010,"Tweeter");
  box("SpeakerStatusDot",.0025,.0025,.001,.0005,.037,.013,D/2+.002,indicator);
  // Bounds support is packed once; no scene traversal during movement.
  const points=[],v=new Vector3();
  mount.updateMatrixWorld(true);
  mount.traverse(o=>{
    if(!o.isMesh)return;
    const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);points.push(v.x,v.z);}
  });
  let supportYaw=NaN,maxZ=0,scale=0,target=0,yaw=0,targetYaw=0,disposed=false;
  const shadow={x:0,z:0,width:0,depth:0,yaw:0,opacity:0};
  function frontSupport(angle){
    if(angle!==supportYaw){
      const sin=Math.sin(angle),cos=Math.cos(angle);
      maxZ=-Infinity;for(let i=0;i<points.length;i+=2)maxZ=Math.max(maxZ,-points[i]*sin+points[i+1]*cos);
      supportYaw=angle;
    }
    return maxZ;
  }
  scene.add(mount);
  function setPlayback(active,angle=targetYaw){
    if(disposed)return;
    target=Number(!!active);
    if(active){targetYaw=angle<0?-SPEAKER_TURN:SPEAKER_TURN;if(scale===0)yaw=targetYaw;}
  }
  function update(dt,{placed=true,rails=null}={}){
    if(disposed)return null;
    const t=MathUtils.clamp(dt||0,0,.1);
    scale=Math.abs(target-scale)<.006?target:MathUtils.damp(scale,target,20,t);
    yaw=Math.abs(targetYaw-yaw)<.002?targetYaw:MathUtils.damp(yaw,targetYaw,15,t);
    mount.visible=!!(placed&&rails&&scale>0);
    if(!mount.visible)return null;
    mount.rotation.y=yaw;mount.scale.setScalar(scale);
    mount.position.set(0,0,speakerGroundFront(rails)-frontSupport(yaw)*scale);
    // Contact patch uses the same soft texture/opacity as Vayn's floor blobs.
    Object.assign(shadow,{x:0,z:mount.position.z,width:W*1.5*scale,depth:D*1.55*scale,yaw,opacity:scale});
    return shadow;
  }
  function dispose(){
    if(disposed)return;disposed=true;mount.removeFromParent();
    mount.traverse(o=>o.geometry?.dispose());for(const m of materials)m.dispose();
  }
  return {mount,setPlayback,update,dispose};
}
