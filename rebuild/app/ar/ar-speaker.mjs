// Scene-mounted, unbranded compact portable speaker inspired by the user's
// reference. Separate from Vayn's rig, music tracks, and interaction meshes.
import {Group,Mesh,MeshStandardMaterial,LatheGeometry,Vector2,Vector3,MathUtils} from "three";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {HERO_WALK_DEPTH,HERO_WALK_CONTACT_BACK} from "./ar-stage-boundary.mjs";

export const SPEAKER_GAP_PX=8;
export const SPEAKER_TURN=MathUtils.degToRad(35);
export const randomSpeakerSide=(random=Math.random)=>random()<.5?-1:1;
export const randomSpeakerYaw=(random=Math.random)=>random()<.5?-SPEAKER_TURN:SPEAKER_TURN;
export const musicSpeakerVisible=(previous,state)=>state==="loading"?previous:state==="playing";
const W=.100,H=.101,D=.066;
// Offset relative to the .25m robot, matching the partially overlapping
// side silhouette in the reference; never shift the robot itself.
export const SPEAKER_SIDE_OFFSET=.080;
export function speakerGroundFront(rails){
  return rails.back-HERO_WALK_CONTACT_BACK-(rails.front-rails.back)*SPEAKER_GAP_PX/HERO_WALK_DEPTH;
}

// Prefer a full-size speaker on the selected side. If it will cross a
// horizontal rail, use the opposite side before considering any downsizing.
export function fitSpeakerSide(robotX,preferred,screen,support){
  if(!screen||!(screen.right>screen.left))return null;
  const leftSpace=robotX-screen.left,rightSpace=screen.right-robotX;
  const span=screen.right-screen.left,spanScale=span/Math.max(.0001,support.maxX-support.minX);
  function capacity(side){
    const available=side<0?leftSpace:rightSpace;
    const extent=side<0?-support.minX:support.maxX;
    return MathUtils.clamp(Math.min(spanScale,available/(SPEAKER_SIDE_OFFSET+extent)),0,1);
  }
  const first=preferred<0?-1:1,other=-first;
  const a=capacity(first),b=capacity(other);
  const side=a>=1-1e-8?first:b>=1-1e-8?other:a>=b?first:other;
  const scale=side===first?a:b;
  if(scale<=0)return null;
  const lo=screen.left-support.minX*scale,hi=screen.right-support.maxX*scale;
  return {side,scale,x:MathUtils.clamp(robotX+side*SPEAKER_SIDE_OFFSET*scale,lo,hi)};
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
  let supportYaw=NaN,scale=0,target=0,yaw=0,targetYaw=0,side=1,disposed=false;
  const support={minX:0,maxX:0,maxZ:0};
  const shadow={x:0,z:0,width:0,depth:0,yaw:0,opacity:0};
  function rotatedSupport(angle){
    if(angle!==supportYaw){
      const sin=Math.sin(angle),cos=Math.cos(angle);
      support.minX=Infinity;support.maxX=support.maxZ=-Infinity;
      for(let i=0;i<points.length;i+=2){
        const x=points[i]*cos+points[i+1]*sin,z=-points[i]*sin+points[i+1]*cos;
        support.minX=Math.min(support.minX,x);support.maxX=Math.max(support.maxX,x);support.maxZ=Math.max(support.maxZ,z);
      }
      supportYaw=angle;
    }
    return support;
  }
  scene.add(mount);
  function setPlayback(active,angle=targetYaw,preferredSide=side){
    if(disposed)return;
    if(active&&!target)side=preferredSide<0?-1:1;
    target=Number(!!active);
    if(active){targetYaw=angle<0?-SPEAKER_TURN:SPEAKER_TURN;if(scale===0)yaw=targetYaw;}
  }
  function update(dt,{placed=true,rails=null,screen=null,robotX=0}={}){
    if(disposed)return null;
    const t=MathUtils.clamp(dt||0,0,.1);
    scale=Math.abs(target-scale)<.006?target:MathUtils.damp(scale,target,20,t);
    yaw=Math.abs(targetYaw-yaw)<.002?targetYaw:MathUtils.damp(yaw,targetYaw,15,t);
    const wasVisible=mount.visible;
    if(!placed||!rails||!screen||scale<=0){mount.visible=false;return null;}
    const bounds=rotatedSupport(yaw),fit=fitSpeakerSide(robotX,side,screen,bounds);
    if(!fit){mount.visible=false;return null;}
    // Once forced to the other side, retain it until a new playback or
    // another boundary conflict. No random reroll on each frame/track.
    side=fit.side;
    const actualScale=scale*fit.scale;
    const lo=screen.left-bounds.minX*actualScale,hi=screen.right-bounds.maxX*actualScale;
    const x=MathUtils.clamp(wasVisible?MathUtils.damp(mount.position.x,fit.x,22,t):fit.x,lo,hi);
    mount.visible=true;mount.rotation.y=yaw;mount.scale.setScalar(actualScale);
    mount.position.set(x,0,speakerGroundFront(rails)-bounds.maxZ*actualScale);
    // Contact patch uses the same soft texture/opacity as Vayn's floor blobs.
    Object.assign(shadow,{x:mount.position.x,z:mount.position.z,width:W*1.5*actualScale,depth:D*1.55*actualScale,yaw,opacity:scale});
    return shadow;
  }
  function dispose(){
    if(disposed)return;disposed=true;mount.removeFromParent();
    mount.traverse(o=>o.geometry?.dispose());for(const m of materials)m.dispose();
  }
  return {mount,setPlayback,update,dispose};
}
