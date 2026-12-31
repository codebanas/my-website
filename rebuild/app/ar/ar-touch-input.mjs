// Touch actions use the very same input path as hardware keys.
// Captured pointers are released even if a finger leaves the control.
export const TOUCH_ACTIONS = Object.freeze({
  back:"KeyW", left:"KeyA", front:"KeyS", right:"KeyD",
  jump:"Space", sit:"KeyC", fall:"ControlLeft",
});
export function createTouchInput(keyboard,step){
  const held=new Map();
  const event=code=>({code,preventDefault(){}});
  function down(id,action){
    if(held.has(id))return false;
    const code=TOUCH_ACTIONS[action];
    if(!code)return action==="stepForward"?step(1):action==="stepBack"?step(-1):false;
    if([...held.values()].includes(code))return false;
    if(!keyboard.down(event(code)))return false;
    held.set(id,code);return true;
  }
  function up(id){
    const code=held.get(id);if(!code)return;
    held.delete(id);keyboard.up(event(code));
  }
  function clear(){for(const id of [...held.keys()])up(id);}
  return {down,up,clear};
}

export function routeStudioTouches(gestures,event,now,regionAt){
  if(event.type==="touchcancel"){gestures.clear();return;}
  for(const touch of Array.from(event.changedTouches)){
    const {identifier:id,clientX:x,clientY:y}=touch;
    if(event.type==="touchstart")gestures.down(id,x,y,regionAt(x,y),now);
    else if(event.type==="touchmove")gestures.move(id,x,y,now);
    else if(event.type==="touchend")gestures.up(id,x,y,now);
  }
}

// A gesture is classified once. Extra fingers cancel held actions, and no
// action survives a cancelled pointer or a hidden page.
export function createStudioGestures({input,tap,aim,settings,motionHold=()=>{},motionReady=()=>{},motionStart=()=>{},activity=()=>{},interrupt=()=>{}}){
  const fingers=new Map();
  let gesture=null;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const holdMs=280,motionHoldMs=600,swipePx=24;
  let holdTimer;
  function clearReady(){
    clearTimeout(holdTimer);
    if(gesture?.tracking){gesture.tracking=false;motionReady(false);}
  }
  function release(){clearReady();input.clear();aim(null);}
  function down(id,x,y,region,now){
    if(fingers.has(id))return;
    const p={x,y,startX:x,startY:y,region};
    fingers.set(id,p);activity();
    if(fingers.size===1){gesture={kind:"pending",id,start:now,region};return;}
    if(fingers.size===2&&["pending","look","fall"].includes(gesture?.kind)){
      interrupt();release();
      gesture={kind:"pair",start:now,initial:distance(...fingers.values()),moved:false,fired:false,tracking:true};
      motionStart();
      // The renderer can be busy compiling the model. Do not depend on frames for feedback.
      holdTimer=setTimeout(()=>update(now+motionHoldMs),motionHoldMs);
    }else{interrupt();release();gesture={kind:"blocked"};}
  }
  function update(now){
    if(gesture?.kind==="pair"&&gesture.tracking&&fingers.size===2&&!gesture.moved&&!gesture.ready&&now-gesture.start>=motionHoldMs){
      gesture.ready=true;motionReady(true);
    }
    if(gesture?.kind!=="pending"||fingers.size!==1||now-gesture.start<holdMs)return;
    interrupt();
    if(gesture.region){gesture.kind="fall";input.down("gesture","fall");}
    else gesture.kind="look";
  }
  function move(id,x,y,now){
    const p=fingers.get(id);if(!p||!gesture)return;
    p.x=x;p.y=y;activity();
    if(gesture.kind==="pair"&&fingers.size===2){
      const delta=distance(...fingers.values())-gesture.initial;
      if(Math.hypot(x-p.startX,y-p.startY)>12||Math.abs(delta)>12)gesture.moved=true;
      if(gesture.moved)clearReady();
      if(!gesture.fired&&Math.abs(delta)>=swipePx){
        gesture.fired=true;gesture.moved=true;input.down("pinch",delta<0?"stepForward":"stepBack");
      }
      return;
    }
    if(fingers.size!==1)return;
    const dx=x-p.startX,dy=y-p.startY;
    if(gesture.kind==="pending"&&Math.hypot(dx,dy)>=swipePx){
      interrupt();
      if(gesture.region&&Math.abs(dy)>Math.abs(dx)){
        gesture.kind="action";input.down("gesture",dy<0?"jump":"sit");input.up("gesture");return;
      }
      gesture.kind="walk";
    }else if(gesture.kind==="pending"&&Math.hypot(dx,dy)<8)update(now);
    if(gesture.kind==="walk"){
      const dir=Math.abs(dx)>Math.abs(dy)?dx<0?"left":"right":dy<0?"back":"front";
      if(Math.hypot(dx,dy)<12){input.up("gesture");gesture.dir=null;}
      else if(dir!==gesture.dir&&Math.hypot(dx,dy)>=swipePx){input.up("gesture");input.down("gesture",dir);gesture.dir=dir;}
    }else if(gesture.kind==="look")aim({x,y});
  }
  function up(id,x,y,now,cancelled=false){
    const p=fingers.get(id);if(!p)return;
    // A release can include the final movement even when no move event arrived.
    if(!cancelled&&gesture?.kind==="pending"&&Math.hypot(x-p.startX,y-p.startY)>=swipePx)move(id,x,y,now);
    fingers.delete(id);
    if(cancelled){release();gesture=fingers.size?{kind:"blocked"}:null;return;}
    if(gesture?.kind==="pair"){
      // Measure overlap on the first lift, then call the browser permission
      // API on the final touchend with no fingers remaining.
      if(fingers.size===1){
        clearTimeout(holdTimer);
        if(!gesture.moved&&!gesture.fired&&(gesture.ready||
          (now-gesture.start>=motionHoldMs&&Math.hypot(x-p.startX,y-p.startY)<=12))){
          gesture.kind="armed";
          if(!gesture.ready)motionReady(true);
          return;
        }
        clearReady();
      }
      if(Math.hypot(x-p.startX,y-p.startY)>12)gesture.moved=true;
      if(!fingers.size){
        if(!gesture.moved&&!gesture.fired&&now-gesture.start<400)settings();
        release();gesture=null;
      }
      return;
    }
    if(gesture?.kind==="armed"&&!fingers.size){release();gesture=null;motionHold();return;}
    if(gesture?.kind==="pending"&&now-gesture.start<holdMs&&Math.hypot(x-p.startX,y-p.startY)<12&&p.region)tap(x,y);
    release();gesture=fingers.size?{kind:"blocked"}:null;
  }
  function clear(){release();fingers.clear();gesture=null;}
  return {down,move,up,update,clear,get active(){return fingers.size>0;}};
}

// Relative tilt (calibrated on first reading) and a deliberate two-pulse shake.
// No gravity estimate is used as linear acceleration, avoiding false color changes
// while simply rotating or holding the phone.
export function createStudioMotion(){
  let base=null,firstPulse=-Infinity,lastPulse=-Infinity,locked=false;
  const clamp=x=>Math.max(-1,Math.min(1,x));
  const wrap=x=>((x+180)%360+360)%360-180;
  function tilt(beta,gamma,angle=0){
    if(!Number.isFinite(beta)||!Number.isFinite(gamma))return null;
    if(!base||base.angle!==angle)base={beta,gamma,angle};
    const a=angle*Math.PI/180,dx=wrap(gamma-base.gamma),dy=wrap(beta-base.beta);
    const dead=x=>Math.abs(x)<3?0:clamp((x-Math.sign(x)*3)/25);
    // Invert relative device tilt so head movement feels natural on handheld screens.
    return {x:-dead(dx*Math.cos(a)+dy*Math.sin(a))||0,y:-dead(dy*Math.cos(a)-dx*Math.sin(a))||0};
  }
  function shake(acceleration,now){
    const {x,y,z}=acceleration??{};
    if(![x,y,z].every(Number.isFinite))return false;
    if(Math.hypot(x,y,z)<5.5){if(now-lastPulse>750){locked=false;firstPulse=-Infinity;}return false;}
    if(now-lastPulse<90)return false;
    lastPulse=now;if(locked)return false;
    if(now-firstPulse>500){firstPulse=now;return false;}
    locked=true;return true;
  }
  function reset(){base=null;firstPulse=lastPulse=-Infinity;locked=false;}
  return {tilt,shake,reset};
}
