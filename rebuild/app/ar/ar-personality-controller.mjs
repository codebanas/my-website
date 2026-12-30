import {applyEyeBlink} from "./ar-eyes.mjs";
import { AnimationMixer, LoopOnce, LoopRepeat, Quaternion, Vector3, Euler, MathUtils, Box3 } from "three";

import {createPoseTransition} from "./ar-pose-transition.mjs";
import { createWalkController } from "./ar-walk-controller.mjs";
import { createLimbPokeLayer } from "./ar-limb-poke.mjs";
import {createIdleGestureClips,IDLE_CHOICES,IDLE_LIMBS,IDLE_INITIAL_DELAY,IDLE_REPEAT_DELAY} from "./ar-idle-gestures.mjs";

import {createDanceClips,createAngledDanceClip,isDanceClip,DANCE_OPTIONS} from "./ar-dances.mjs";

const rad = MathUtils.degToRad;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = MathUtils.clamp;
const approach = (v,t,d,k=9) => MathUtils.lerp(v,t,1-Math.exp(-k*d));
const dead = (v,d) => Math.sign(v)*Math.max(0,Math.abs(v)-d);
const TURN = { left:-Math.PI/2, right:Math.PI/2, back:Math.PI, front:0 };
const BAKED_PERFORM = ["Dance","Sit","Jump_360","Front_Flip","Back_Flip"];
const PERFORM = new Set([...BAKED_PERFORM,...DANCE_OPTIONS.map(d=>d.name)]);
const REQUIRED = [...BAKED_PERFORM,"Turn_Left_Step","Turn_Right_Step","Fall_Back","Get_Up","Stand_Up","Idle_Soft"];

// The baked clip has a crouch and lift before its yaw begins. Derive the
// first moving Root quaternion interval rather than timing from keydown.
export function jumpWhooshCueTime(clip){
  const track=clip?.tracks.find(t=>t.name==="Root.quaternion");
  if(!track||track.getValueSize()!==4)return null;
  const initial=new Quaternion().fromArray(track.values,0).normalize(),sample=new Quaternion();
  for(let i=1;i<track.times.length;i++){
    sample.fromArray(track.values,i*4).normalize();
    if(initial.angleTo(sample)>.001){
      const time=track.times[i-1];
      return time<clip.duration?time:null;
    }
  }
  return null;
}

/**
 * One owner for the existing mixer. heading MUST be an identity yaw Group
 * directly above the unscaled GLTF scene at its origin (below AR placement pivot).
 * anchor is the stable AR placement group. Never rotate the placement anchor to turn.
 */
export function createPersonalityController({model,heading,anchor,mixer=new AnimationMixer(model),clips,onState=()=>{},manualHead=null,random=Math.random,desktopOrbitRecovery=false,idlePersonality=false,idleRandom=Math.random,danceRandom=random,limitStride=null,onStep=()=>{},onJumpWhoosh=()=>{}}) {
  if(!model||!heading||!anchor||model.parent!==heading)throw new Error("Personality: expected model under dedicated heading group.");
  const map=new Map(clips.map(c=>[c.name,c]));
  for(const n of REQUIRED)if(!map.has(n))throw new Error("Personality missing clip "+n);
  for(const clip of createDanceClips(model,map.get("Dance")))map.set(clip.name,clip);
  const angledDances=new Map(DANCE_OPTIONS.map(({name})=>[name,[createAngledDanceClip(map.get(name),-1),createAngledDanceClip(map.get(name),1)]]));
  if(idlePersonality)for(const clip of createIdleGestureClips(model,map.get("Idle_Soft")))map.set(clip.name,clip);
  let head=null,left=null,right=null;
  model.traverse(o=>{if(o.isBone&&o.name==="Head"&&o.parent?.name==="Neck")head=o;if(o.isMesh&&o.name==="Eye_L")left=o;if(o.isMesh&&o.name==="Eye_R")right=o;});
  if(!head||!left||!right||left.parent!==head||right.parent!==head)throw new Error("Personality: incompatible CG head/eye rig.");
  const poke=createLimbPokeLayer({model,heading,anchor});
  const walk=createWalkController({model,heading,anchor,limitStride,onStep});
  const jumpCueTime=jumpWhooshCueTime(map.get("Jump_360"));
  let jumpCuePending=false;
  let walkPending=null,walkBlocked=false,danceWalkBlend=false;
  let keyboardFacing=false,keyboardWalkTarget=null,keyboardMoveHeld=false,keyboardWalking=false,keyboardFallHeld=false,keyboardFallActive=false;
  let pointerAim=null,scrollWalking=false,pointerSuspended=false,homeWalking=false;
  const homePosition=new Vector3(),homeSample=new Vector3();let homeHeading=0;
  const transition=createPoseTransition(model);
  const pokeDir=new Vector3(),pokeQ=new Quaternion();
  const eyes=[left,right].map(node=>({node,position:node.position.clone(),scale:node.scale.clone()}));
  const headBounds=new Box3(), floorQ=new Quaternion(), identity=new Quaternion();
  const base=new Quaternion(),written=new Quaternion(),q=new Quaternion(),euler=new Euler(0,0,0,"YXZ");
  const camPos=new Vector3(), headPos=new Vector3(),dir=new Vector3(), parentQ=new Quaternion(),headingQ=new Quaternion(),anchorPos=new Vector3();
  const initialRay=new Vector3(),ray=new Vector3();
  let initialDistance=0,placed=false,state="unplaced",active=null,activeName=null,completed=false;
  let initialHeading=0,targetHeading=0,turnDelta=0,manualUntil=0,pending=null,standAfterSit=false;
  let musicDanceName=null;
  let clock=0,overheadDwell=0,turnDwell=0,recoverDwell=0,turnSign=0;
  let desktopOverheadArmed=true,desktopOverheadFall=false,composerLying=false;
  let idleQuiet=0,idleCycle=false,idleRoutine=null,lastIdle=null;
  let settingsOpen=false,settingsElapsed=0;
  const idleCameraPosition=new Vector3(),idleCameraQ=new Quaternion(),sampleCameraPosition=new Vector3(),sampleCameraQ=new Quaternion();
  let yaw=0,pitch=0,eyeX=0,eyeY=0,blinkStart=-100,nextBlink=2+random()*2,lookAt=0,idleX=0,idleY=0,applied=false;
  const emit=()=>onState({state,animation:activeName,placed});
  function setState(s){if(s!==state&&(s==="walking"||state==="walking")){transition.mark(s==="walking"&&danceWalkBlend ? .24 : s==="walking"&&keyboardWalking ? (scrollWalking ? .10 : .075) : undefined);danceWalkBlend=false;}state=s;emit();}
  function restoreHead(){
    if(applied&&1-Math.abs(head.quaternion.dot(written))<1e-10)head.quaternion.copy(base);
    applied=false;
  }
  function resetEyes(){for(const e of eyes){e.node.position.copy(e.position);e.node.scale.copy(e.scale);e.node.rotation.x=0;}}
  function stopAction(){jumpCuePending=false;transition.restore();poke.cancel();restoreHead();manualHead?.beforeMixer?.();mixer.stopAllAction();active=null;activeName=null;completed=false;}
  function start(name,next){
    if(name!=="Sit")standAfterSit=false;
    transition.mark((isDanceClip(name)||isDanceClip(activeName)) ? .40 : undefined);stopAction();
    const clip=isDanceClip(name)?angledDances.get(name)[danceRandom()<.5?0:1]:map.get(name);
    const action=mixer.clipAction(clip);action.reset();
    const loops=isDanceClip(name)||name==="Idle_Soft";
    action.setLoop(loops?LoopRepeat:LoopOnce,loops?Infinity:1);
    action.clampWhenFinished=!loops;
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(1).play();
    active=action;activeName=name==="Idle_Soft"?null:name;completed=false;jumpCuePending=name==="Jump_360"&&jumpCueTime!==null;mixer.update(0);setState(next);
    return true;
  }
  function startIdle(){return start("Idle_Soft","idle");}
  function onFinished(event){if(event.action===active)completed=true;}
  mixer.addEventListener("finished",onFinished);
  function beginTurn(target){
    targetHeading=target;
    const diff=wrap(target-heading.rotation.y);
    if(Math.abs(diff)<rad(6)){if(state!=="idle")startIdle();return;}
    turnDelta=diff>=0?Math.PI/2:-Math.PI/2;
    start(turnDelta>0?"Turn_Right_Step":"Turn_Left_Step","turning");
  }
  // Commit exactly the final root yaw to heading, at the same origin, then
  // restore the existing neutral clip pose. No anchor movement or duplicate spin.
  function finishTurn(){
    heading.rotation.y=wrap(heading.rotation.y+turnDelta);heading.updateMatrixWorld(true);
    stopAction();mixer.update(0);
    if(Math.abs(wrap(targetHeading-heading.rotation.y))>rad(45))beginTurn(targetHeading);
    else {startIdle();if(pending){const p=pending;pending=null;request(p);}}
  }
  function noteActivity(){
    if(!idlePersonality)return;
    idleQuiet=0;idleCycle=false;
    if(!idleRoutine)return;
    idleRoutine.interrupted=true;
    if(state==="idleGesture"){idleRoutine=null;startIdle();}
    else if(idleRoutine.stage==="limb"){transition.mark();transition.restore();poke.cancel();idleRoutine=null;}
    else if(["home","homeStand","homeSettle"].includes(idleRoutine.stage)){if(homeWalking)walk.stop();idleRoutine=null;}
    else if(state==="seated"&&idleRoutine.name==="sit"){idleRoutine.stage="stand";start("Stand_Up","standingUp");}
  }
  function setSettingsOpen(open){
    open=!!open;if(settingsOpen===open)return;
    settingsOpen=open;settingsElapsed=0;pointerAim=null;noteActivity();
  }
  function keyboardTurn(name){
    if(!placed||!Object.hasOwn(TURN,name))return false;
    keyboardFacing=true;keyboardWalkTarget=null;return request(name);
  }
  function keyboardMove(name){
    if(!placed)return false;
    if(name===null){if(keyboardMoveHeld){idleQuiet=0;idleCycle=false;}keyboardMoveHeld=false;keyboardWalkTarget=null;if(keyboardWalking&&!scrollWalking)walk.setKeyboardDirection(null);return true;}
    if(!Object.hasOwn(TURN,name))return false;
    noteActivity();keyboardFacing=true;keyboardMoveHeld=true;
    if(keyboardWalking&&!scrollWalking&&walk.setKeyboardDirection(initialHeading+TURN[name]))return true;
    keyboardWalkTarget=name;
    if(state==="seated")request("Stand_Up");
    else if(state==="performing"&&isDanceClip(activeName)){danceWalkBlend=true;startIdle();}
    updateKeyboard();return true;
  }
  function keyboardSit(){
    // C is sit-only: repeated presses never interrupt the sit or stand pose.
    if(state==="seated"||state==="standingUp"||(state==="performing"&&activeName==="Sit")){
      idleQuiet=0;idleCycle=false;return false;
    }
    return request("Sit");
  }
  function keyboardSpace(){
    if(!placed||state==="standingUp")return false;
    if(state==="seated")return request("Stand_Up");
    if(state==="performing"&&activeName==="Sit"){
      // Let the sit clip finish before standing; never queue a jump here.
      noteActivity();standAfterSit=true;return true;
    }
    return request("Jump_360");
  }
  function keyboardFall(held){
    keyboardFallHeld=held;if(!held)return;
    keyboardWalkTarget=null;keyboardFallActive=true;request("Fall_Back");
  }
  function pointerActivity(){if(settingsOpen)return;if(!idleRoutine)noteActivity();if(!scrollWalking)pointerSuspended=false;}
  function setPointerAim(aim){pointerAim=aim;}
  function canScrollStep(camera){
    if(settingsOpen||!desktopOrbitRecovery||!placed||!camera||state!=="idle"||idleRoutine||poke.active||keyboardWalkTarget||keyboardMoveHeld||keyboardFallHeld||manualHead?.isSelected?.()||Math.abs(wrap(heading.rotation.y-initialHeading))>=rad(6))return false;
    camera.getWorldPosition(sampleCameraPosition);head.getWorldPosition(headPos);heading.getWorldQuaternion(headingQ).invert();dir.copy(sampleCameraPosition).sub(headPos).applyQuaternion(headingQ);
    return Math.abs(Math.atan2(dir.x,dir.z))<rad(30)&&Math.abs(Math.atan2(dir.y,Math.hypot(dir.x,dir.z)))<rad(45);
  }
  function requestScrollStep(direction,camera){
    if(!canScrollStep(camera)||!direction)return false;
    noteActivity();pointerSuspended=true;pointerAim=null;scrollWalking=true;keyboardWalking=true;
    walk.setIntent(Math.sign(direction)*.72);
    if(!walk.start({fixedSteps:2})){scrollWalking=keyboardWalking=false;return false;}
    overheadDwell=turnDwell=0;manualUntil=clock+1;setState("walking");return true;
  }
  function updateKeyboard(){
    if(!keyboardWalkTarget||state!=="idle"||poke.active||keyboardFallHeld)return;
    const target=initialHeading+TURN[keyboardWalkTarget];
    keyboardWalkTarget=null;walk.setIntent(1);
    if(walk.start({keyboardYaw:target})){keyboardWalking=true;setState("walking");}
  }
  function startIdleAtHome(){
    anchor.getWorldPosition(homeSample);
    if(homeSample.distanceTo(homePosition)<.001&&Math.abs(wrap(heading.rotation.y-homeHeading))<rad(.5)){chooseIdle();return;}
    idleQuiet=0;idleRoutine={name:"returnHome",stage:"home",hold:0,interrupted:false};
    walk.setIntent(.85);
    if(walk.start({homeTarget:{position:homePosition.clone(),heading:homeHeading}})){homeWalking=true;setState("walking");}
    else finishIdleRoutine();
  }
  function chooseIdle(){
    const choices=IDLE_CHOICES.filter(name=>name!==lastIdle);
    const name=choices[Math.min(choices.length-1,Math.max(0,Math.floor(idleRandom()*choices.length)))];
    lastIdle=name;idleCycle=true;idleQuiet=0;
    idleRoutine={name,stage:"gesture",hold:0,interrupted:false};
    if(name==="sit"){idleRoutine.stage="sit";start("Sit","performing");}
    else if(IDLE_LIMBS.includes(name)){
      idleRoutine.stage="limb";
      if(poke.start(name))transition.mark();else finishIdleRoutine();
    }else{
      const clip=name==="waveOne"?(idleRandom()<.5?"Idle_Wave_Left":"Idle_Wave_Right"):"Idle_Wave_Both";
      start(clip,"idleGesture");
    }
  }
  function finishIdleRoutine(){idleRoutine=null;idleQuiet=0;}
  function setComposerLying(isLying){
    isLying=!!isLying;
    if(composerLying===isLying)return;
    composerLying=isLying;
    if(!placed)return;
    if(isLying){
      finishIdleRoutine();walk.reset();walkPending=null;walkBlocked=false;
      keyboardWalking=false;scrollWalking=false;homeWalking=false;
      keyboardWalkTarget=null;keyboardMoveHeld=false;keyboardFallHeld=false;keyboardFallActive=false;
      desktopOverheadFall=false;pending=null;recoverDwell=0;overheadDwell=turnDwell=0;
      stopAction();
      const clip=map.get("Fall_Back");
      const action=mixer.clipAction(clip);
      action.reset();
      action.setLoop(LoopOnce,1);
      action.clampWhenFinished=true;
      action.setEffectiveTimeScale(1);
      action.setEffectiveWeight(1).play();
      action.time=clip.duration;
      action.paused=true;
      active=action;activeName="Fall_Back";completed=false;
      // Rotate +90deg around Y so head (pointing -Z in Fall_Back) lands on the left (-X).
      heading.rotation.y=initialHeading+Math.PI/2;
      setState("lying");
      mixer.update(0);
      model.updateWorldMatrix(true,true);
    }else{
      heading.rotation.y=initialHeading;
      stopAction();
      startIdle();
      mixer.update(0);
      model.updateWorldMatrix(true,true);
    }
  }
  function updateIdle(dt,camera){
    if(!idlePersonality||composerLying)return;
    if(settingsOpen)settingsElapsed+=dt;
    camera.getWorldPosition(sampleCameraPosition);camera.getWorldQuaternion(sampleCameraQ);
    if(sampleCameraPosition.distanceTo(idleCameraPosition)>.025||sampleCameraQ.angleTo(idleCameraQ)>rad(3)){
      idleCameraPosition.copy(sampleCameraPosition);idleCameraQ.copy(sampleCameraQ);if(!desktopOrbitRecovery)keyboardFacing=false;noteActivity();
      return;
    }
    if(!settingsOpen&&manualHead?.isSelected?.()){noteActivity();return;}
    if(idleRoutine){
      if(idleRoutine.stage==="homeSettle"){idleRoutine.hold+=dt;if(idleRoutine.hold>=.18)chooseIdle();}
      else if(idleRoutine.stage==="limb"&&!poke.active){transition.mark();finishIdleRoutine();}
      else if(idleRoutine.stage==="sitHold"){
        idleRoutine.hold+=dt;
        if(idleRoutine.hold>=2||idleRoutine.interrupted){idleRoutine.stage="stand";start("Stand_Up","standingUp");}
      }
      return;
    }
    // An intentional dance should loop until stopped or settings take focus.
    // Finite moves, falls and recovery complete normally before an idle starts.
    if(settingsOpen&&settingsElapsed+1e-6>=2&&state==="performing"&&isDanceClip(activeName)){startIdle();return;}
    if((state!=="idle"&&state!=="seated")||poke.active||keyboardWalkTarget||keyboardMoveHeld||keyboardFallHeld){idleQuiet=0;idleCycle=false;return;}
    idleQuiet+=dt;
    if(settingsOpen&&transition.active)return;
    if(idleCycle?idleQuiet+1e-6>=IDLE_REPEAT_DELAY:settingsOpen?settingsElapsed+1e-6>=2:idleQuiet+1e-6>=IDLE_INITIAL_DELAY){
      if(state==="seated"){idleQuiet=0;idleRoutine={name:"returnHome",stage:"homeStand",hold:0,interrupted:false};start("Stand_Up","standingUp");}
      else startIdleAtHome();
    }
  }
  function request(name){
    if(!placed)return false;
    const isTurn=Object.hasOwn(TURN,name);
    if(!isTurn&&!PERFORM.has(name)&&name!=="Stand_Up"&&name!=="Fall_Back"&&name!=="Get_Up")return false;
    if(name==="Stand_Up"&&state!=="seated")return false;
    const autoSitting=idleRoutine?.name==="sit"&&state==="performing"&&activeName==="Sit";
    noteActivity();
    if(autoSitting&&name!=="Fall_Back"&&name!=="Get_Up"){
      pending=name==="Stand_Up"?null:name;return true;
    }
    if(name==="Fall_Back"||name==="Get_Up")finishIdleRoutine();
    if(state==="standingUp"&&name==="Stand_Up")return true;
    if(state==="walking"){walkPending=name;walk.stop();return true;}
    manualUntil=clock+3;
    if(name==="Fall_Back"){desktopOverheadFall=false;if(desktopOrbitRecovery)desktopOverheadArmed=false;overheadDwell=turnDwell=recoverDwell=0;return start("Fall_Back","falling");}
    if(name==="Get_Up"){desktopOverheadFall=false;recoverDwell=0;return start("Get_Up","recovering");}
    if(["falling","lying","recovering","standingUp","turning"].includes(state)){pending=name;return true;}
    if(state==="seated"){pending=(name==="Sit"||name==="Stand_Up")?null:name;start("Stand_Up","standingUp");return true;}
    if(isTurn){beginTurn(initialHeading+TURN[name]);return true;}
    if(isDanceClip(name)&&activeName===name){startIdle();return true;}
    return start(name,"performing");
  }
  // Music uses the same existing dance transition path. Stop only the
  // dance requested by music, not a separate walking, falling or seated action.
  function requestMusicDance(name){
    if(!placed||settingsOpen||!isDanceClip(name))return false;
    if(musicDanceName&&pending===musicDanceName)pending=null;
    if(musicDanceName&&walkPending===musicDanceName)walkPending=null;
    musicDanceName=name;
    if(state==="performing"&&activeName===name)return true;
    if(request(name))return true;
    musicDanceName=null;return false;
  }
  function stopMusicDance(){
    const name=musicDanceName;musicDanceName=null;
    if(!name)return false;
    if(pending===name)pending=null;
    if(walkPending===name)walkPending=null;
    if(state==="performing"&&activeName===name){noteActivity();startIdle();return true;}
    return false;
  }
  function setWalkIntent(value){
    if(!placed)return false;
    if(Math.abs(value)>=.08)noteActivity();
    if(homeWalking)return false;
    if(Math.abs(value)<.08)walkBlocked=false;
    if(walkBlocked)return false;
    if(state==="walking"){
      walk.setIntent(walkPending?0:value);return true;
    }
    if(state!=="idle"||poke.active||Math.abs(value)<.08)return false;
    walk.setIntent(value);
    if(!walk.start())return false;
    overheadDwell=turnDwell=0;manualUntil=clock+2;
    setState("walking");return true;
  }
  function requestPoke(region){
    if(!placed)return false;
    noteActivity();
    if(state!=="idle"||poke.active)return false;
    if(!poke.start(region))return false;
    manualUntil=clock+2.1;overheadDwell=turnDwell=0;return true;
  }
  function placedAt(camera){
    reset();placed=true;initialHeading=heading.rotation.y;
    camera.getWorldPosition(camPos);anchor.getWorldPosition(anchorPos);homePosition.copy(anchorPos);homeHeading=heading.rotation.y;
    idleCameraPosition.copy(camPos);camera.getWorldQuaternion(idleCameraQ);
    initialRay.copy(camPos).sub(anchorPos);initialDistance=initialRay.length();
    if(initialDistance<1e-5){initialRay.set(0,0,1);initialDistance=1;}
    else initialRay.normalize();
    walk.rememberPlacement();
    startIdle();
  }
  function reset(){
    transition.reset();walk.reset();walkPending=null;walkBlocked=false;danceWalkBlend=false;keyboardFacing=false;keyboardWalkTarget=null;keyboardMoveHeld=false;keyboardWalking=false;keyboardFallHeld=false;keyboardFallActive=false;pointerAim=null;scrollWalking=false;pointerSuspended=false;homeWalking=false;composerLying=false;stopAction();resetEyes();heading.rotation.y=0;
    placed=false;pending=null;musicDanceName=null;standAfterSit=false;clock=0;manualUntil=0;overheadDwell=turnDwell=recoverDwell=0;
    desktopOverheadArmed=true;desktopOverheadFall=false;
    idleQuiet=0;idleCycle=false;idleRoutine=null;lastIdle=null;settingsOpen=false;settingsElapsed=0;
    yaw=pitch=eyeX=eyeY=idleX=idleY=0;nextBlink=2+random()*2;blinkStart=-100;lookAt=0;
    setState("unplaced");
  }
  function auto(camera,dt){
    if(composerLying)return;
    camera.getWorldPosition(camPos);head.getWorldPosition(headPos);anchor.getWorldPosition(anchorPos);
    heading.getWorldQuaternion(headingQ).invert();
    dir.copy(camPos).sub(headPos).applyQuaternion(headingQ);
    const az=Math.atan2(dir.x,dir.z),el=Math.atan2(dir.y,Math.hypot(dir.x,dir.z));
    ray.copy(camPos).sub(anchorPos);const dist=ray.length();if(dist>1e-5)ray.multiplyScalar(1/dist);
    // Desktop orbit is a view control, not physical movement. Use the stable
    // anchor-to-camera elevation to rearm, so a lying head cannot rearm itself.
    if(desktopOrbitRecovery&&Math.atan2(ray.y,Math.hypot(ray.x,ray.z))<rad(45))desktopOverheadArmed=true;
    if(state==="lying"){
      if(keyboardFallActive){if(!keyboardFallHeld){keyboardFallActive=false;start("Get_Up","recovering");}return;}
      if(desktopOverheadFall){
        recoverDwell+=dt;
        if(recoverDwell>=1){desktopOverheadFall=false;recoverDwell=0;start("Get_Up","recovering");}
        return;
      }
      const home=ray.dot(initialRay)>Math.cos(rad(24))&&dist>initialDistance*.52&&dist<initialDistance*1.9;
      recoverDwell=home?recoverDwell+dt:0;
      if(recoverDwell>.45){recoverDwell=0;start("Get_Up","recovering");}
      return;
    }
    if(idleRoutine||poke.active||state!=="idle"||clock<manualUntil||manualHead?.isSelected?.()){overheadDwell=turnDwell=0;return;}
    const overhead=el>rad(65)&&dir.y>0;
    if(desktopOrbitRecovery&&!desktopOverheadArmed){overheadDwell=0;}
    else overheadDwell=overhead?overheadDwell+dt:el<rad(56)?0:Math.max(0,overheadDwell-dt);
    if(overheadDwell>.45){
      overheadDwell=turnDwell=recoverDwell=0;
      if(desktopOrbitRecovery){desktopOverheadArmed=false;desktopOverheadFall=true;}
      start("Fall_Back","falling");return;
    }
    if(overhead||keyboardFacing){turnDwell=0;return;}
    const sign=Math.sign(az);
    if(Math.abs(az)>rad(58)){
      turnDwell=sign===turnSign?turnDwell+dt:0;turnSign=sign;
      if(turnDwell>.36){turnDwell=0;beginTurn(heading.rotation.y+sign*Math.PI/2);}
    }else if(Math.abs(az)<rad(48))turnDwell=0;
  }
  function gaze(camera,dt){
    // Existing baked head choreography wins during action clips. In idle or
    // lying use CAMERA head motion only if manual head control isn't selected.
    const limbLook=poke.look;
    const manual=!settingsOpen&&!!manualHead?.isSelected?.()&&!limbLook&&state!=="walking";
    // A settled manual seat uses the same responsive head-only aim as a
    // standing rest. Baked sit/stand transitions and automatic idles still win.
    const desktopQuietHead=desktopOrbitRecovery&&(state==="idle"||state==="seated")&&!idleRoutine&&!idleCycle&&!poke.active&&!manual;
    const aimMouse=desktopQuietHead&&!settingsOpen&&!pointerSuspended&&pointerAim&&Math.abs(wrap(heading.rotation.y-initialHeading))<rad(6);
    const trackHead=(state==="idle"||state==="lying"||state==="seated"||state==="walking")&&!manual&&(!desktopOrbitRecovery||state!=="idle"||limbLook)&&!scrollWalking;
    const allowManual=manual&&(state==="idle"||state==="seated");
    if(allowManual)manualHead.afterMixer?.(dt);
    if(desktopQuietHead){
      heading.getWorldQuaternion(headingQ).invert();head.getWorldPosition(headPos);dir.copy(camPos).sub(headPos).applyQuaternion(headingQ);
      const front=Math.abs(Math.atan2(dir.x,dir.z))<rad(30);
      base.copy(head.quaternion);yaw=approach(yaw,front&&aimMouse?clamp(pointerAim.x,-1,1)*rad(19):0,dt,9);pitch=approach(pitch,front&&aimMouse?clamp(pointerAim.y,-1,1)*rad(14):0,dt,9);
      q.setFromEuler(euler.set(pitch,yaw,0));if(q.angleTo(identity)>rad(20))q.slerp(identity,1-rad(20)/q.angleTo(identity));
      head.quaternion.copy(base).multiply(q).normalize();written.copy(head.quaternion);applied=true;head.updateMatrixWorld(true);
    }else if(trackHead){
      head.parent.getWorldQuaternion(parentQ).invert();
      head.getWorldPosition(headPos);dir.copy(camPos).sub(headPos).applyQuaternion(parentQ);
      base.copy(head.quaternion);
      dir.applyQuaternion(base.clone().invert()); // camera relative to baked head
      let ya=Math.atan2(dir.x,dir.z),pi=-Math.atan2(dir.y,Math.hypot(dir.x,dir.z));
      // The square head's safe geometry pitch range is deliberately stricter
      // than 45 degrees. Never accumulate rotations frame-to-frame.
      const yLimit=rad(state==="lying"?14:state==="walking"?20:32),pLimit=rad(state==="lying"?15:10);
      if(Math.abs(ya)>rad(105))ya=Math.sign(ya)*rad(105);
      yaw=approach(yaw,clamp(dead(ya,rad(13)),-yLimit,yLimit),dt,6);
      pitch=approach(pitch,clamp(dead(pi,rad(9)),-pLimit,pLimit),dt,6);
      const outPitch=state==="lying"?Math.max(pitch,Math.abs(yaw)*1.30):pitch;
      q.setFromEuler(euler.set(outPitch,yaw,0));
      if(limbLook){
        // Aim at the actual articulated limb, in baked-head coordinates.
        pokeDir.copy(limbLook.target).sub(headPos).applyQuaternion(parentQ).applyQuaternion(base.clone().invert());
        const targetYaw=Math.atan2(pokeDir.x,Math.max(.08,pokeDir.z));
        const targetPitch=-Math.atan2(pokeDir.y,Math.hypot(pokeDir.x,pokeDir.z));
        // Prioritize downward pitch on a leg, sideways yaw on an arm.
        const leg=limbLook.kind==="leg";
        pokeQ.setFromEuler(euler.set(clamp(targetPitch,-rad(leg?18:12),rad(leg?18:12)),clamp(targetYaw,-rad(leg?9:17),rad(leg?9:17)),0));
        if(pokeQ.angleTo(identity)>rad(20))pokeQ.slerp(identity,1-rad(20)/pokeQ.angleTo(identity));
        q.slerp(pokeQ,limbLook.weight);
        if(q.angleTo(identity)>rad(20))q.slerp(identity,1-rad(20)/q.angleTo(identity));
      }
      if(q.angleTo(identity)>rad(45))q.slerp(identity,1-rad(45)/q.angleTo(identity));
      if(state==="lying"){
        // Lift chin naturally when turning a square head on the floor.
        // If a tilt would push the actual shell below resting height, reduce it.
        const floor=headBounds.setFromObject(head,true).min.y;
        floorQ.copy(q);
        for(let i=0;i<5;i++){
          head.quaternion.copy(base).multiply(floorQ).normalize();head.updateMatrixWorld(true);
          if(headBounds.setFromObject(head,true).min.y>=floor-1e-6)break;
          if(i===4)floorQ.identity();else floorQ.slerp(identity,.5);
        }
        q.copy(floorQ);
      }
      head.quaternion.copy(base).multiply(q).normalize();written.copy(head.quaternion);applied=true;head.updateMatrixWorld(true);
    }else {yaw=approach(yaw,0,dt);pitch=approach(pitch,0,dt);}
    // Independent eye meshes are rigid children of the face; translations and
    // vertical scale are safe for EVERY full-body clip, including upside-down.
    head.getWorldQuaternion(parentQ).invert();head.getWorldPosition(headPos);
    dir.copy(camPos).sub(headPos).applyQuaternion(parentQ);
    if(limbLook){pokeDir.copy(limbLook.target).sub(headPos).applyQuaternion(parentQ);dir.normalize().lerp(pokeDir.normalize(),limbLook.weight);}
    const ya=Math.atan2(dir.x,dir.z),pi=Math.atan2(dir.y,Math.hypot(dir.x,dir.z));
    if(clock>=lookAt){lookAt=clock+1.4+random()*2.5;idleX=(random()-.5)*.014;idleY=(random()-.5)*.009;}
    const bias=state==="idle"&&Math.abs(ya)<rad(12)&&Math.abs(pi)<rad(12)?1:0;
    const turnLook=state==="turning"?Math.sign(turnDelta)*.028*Math.max(0,1-(active?.time||0)/.65):0;
    eyeX=approach(eyeX,clamp(ya/rad(30)*.034+idleX*bias+turnLook,-.034,.034),dt,14);
    eyeY=approach(eyeY,clamp(pi/rad(25)*.023+idleY*bias,-.023,.023),dt,14);
    if(clock>=nextBlink){blinkStart=clock;nextBlink=clock+2.3+random()*3.6;}
    const t=clock-blinkStart;
    const blink=t>=0&&t<.18?1-.89*Math.sin(Math.PI*t/.18)**2:1;
    for(const e of eyes){
      e.node.position.copy(e.position);e.node.position.x+=eyeX;e.node.position.y+=eyeY;
      e.node.scale.copy(e.scale);applyEyeBlink(e.node,blink);
    }
  }
  function update(dt,camera){
    if(!placed||!camera)return;
    dt=clamp(Number.isFinite(dt)?dt:0,0,.05);clock+=dt;
    transition.restore();walk.restore();poke.restore();restoreHead();manualHead?.beforeMixer?.();
    mixer.update(dt);
    if(jumpCuePending&&activeName==="Jump_360"&&active.time+1e-7>=jumpCueTime){
      jumpCuePending=false;onJumpWhoosh();
    }
    if(completed){
      completed=false;
      if(state==="idleGesture"){finishIdleRoutine();startIdle();}
      else if(state==="turning")finishTurn();
      else if(state==="falling")setState("lying"); // clamped lying pose, not stopped
      else if(state==="recovering"||state==="standingUp"){
        const homeStand=idleRoutine?.stage==="homeStand";
        if(idleRoutine?.stage==="stand")finishIdleRoutine();
        stopAction();mixer.update(0);startIdle();
        if(homeStand)startIdleAtHome();
        if(pending){const p=pending;pending=null;request(p);}
      }else if(state==="performing"){
        if(activeName==="Sit"){
          setState("seated");
          if(standAfterSit){
            if(idleRoutine?.name==="sit")idleRoutine.stage="stand";
            start("Stand_Up","standingUp");
          }else if(idleRoutine?.name==="sit"){
            idleRoutine.stage="sitHold";idleRoutine.hold=0;
            if(idleRoutine.interrupted){idleRoutine.stage="stand";start("Stand_Up","standingUp");}
          }
        }
        else{stopAction();mixer.update(0);startIdle();}
      }
    }
    model.updateWorldMatrix(true,true);updateKeyboard();auto(camera,dt);
    if(state==="walking"){
      walk.update(dt,camera);
      if(!walk.active){
        // Return the mixer to its undisturbed Idle_Soft stance and treat the
        // latest camera-facing heading as Front for existing turn controls.
        walkBlocked=Math.abs(walk.intent)>.08;walk.restore();
        const completedHome=homeWalking&&idleRoutine?.stage==="home";
        if(!keyboardWalking&&!homeWalking)initialHeading=heading.rotation.y;
        if(completedHome){initialHeading=homeHeading;keyboardFacing=true;idleRoutine.stage="homeSettle";idleRoutine.hold=0;}
        keyboardWalking=false;scrollWalking=false;homeWalking=false;manualUntil=clock+1;
        setState("idle");
        if(walkPending){const n=walkPending;walkPending=null;request(n);}
      }
    }else poke.advance(dt);
    model.updateWorldMatrix(true,true);gaze(camera,dt);
    updateIdle(dt,camera);
    transition.apply(dt);
  }
  function dispose(){reset();mixer.removeEventListener("finished",onFinished);}
  return {request,requestMusicDance,stopMusicDance,requestPoke,setWalkIntent,setSettingsOpen,setComposerLying,translateWalkX:dx=>walk.translateX?.(dx),translateWalkZ:dz=>walk.translateZ?.(dz),noteActivity,keyboardTurn,keyboardMove,keyboardSit,keyboardSpace,keyboardFall,pointerActivity,setPointerAim,canScrollStep,requestScrollStep,placedAt,update,reset,dispose,get isWalking(){return state==="walking";},get isPoking(){return poke.active;},get state(){return state;},get activeName(){return activeName;},get idleAction(){return idleRoutine?.name??null;},get inIdleCycle(){return idleCycle;}};
}
