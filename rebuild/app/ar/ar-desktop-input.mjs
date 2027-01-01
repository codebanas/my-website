// Desktop game-style movement: WASD begins directional walking, continued
// while held. Key-repeat never restarts motion; releasing settles the gait.
export const HOLD_SECONDS=.25;
const DIR={KeyW:"back",ArrowUp:"back",KeyA:"left",ArrowLeft:"left",KeyS:"front",ArrowDown:"front",KeyD:"right",ArrowRight:"right"};
const PAGE={PageUp:1,PageDown:-1};
const CTRL=new Set(["ControlLeft","ControlRight"]);
const SHIFT=new Set(["ShiftLeft","ShiftRight"]);
const editable=target=>!!target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]');
export function createDesktopKeyboard(getController,canUse=()=>true,requestStep=()=>false,requestColors=()=>false,canUseColors=canUse){
 const held=new Map();let latest=null,fallHeld=false;
 function down(e){
  const c=getController();if(!c||editable(e.target)||(e.code==="Space"&&e.target?.closest?.("button"))||e.metaKey||e.altKey||(!CTRL.has(e.code)&&e.ctrlKey))return false;
  if((e.code.startsWith("Arrow")||PAGE[e.code])&&e.target?.closest?.('[role="slider"]'))return false;
  if(!DIR[e.code]&&!PAGE[e.code]&&!CTRL.has(e.code)&&!SHIFT.has(e.code)&&e.code!=="Space"&&e.code!=="KeyC")return false;
  if(SHIFT.has(e.code)){
    if(!canUseColors())return false;
    e.preventDefault();if(e.repeat||held.has(e.code))return true;
    const alreadyHeld=[...SHIFT].some(code=>held.has(code));
    held.set(e.code,{elapsed:0,fired:true});
    if(!alreadyHeld)requestColors();
    return true;
  }
  if(!canUse())return false;
  if(PAGE[e.code]&&e.shiftKey)return false;
  e.preventDefault();if(e.repeat||held.has(e.code))return true;
  if(PAGE[e.code]){held.set(e.code,{elapsed:0,fired:true});requestStep(PAGE[e.code]);return true;}
  if(e.code!=="KeyC"&&e.code!=="Space")c.noteActivity();
  held.set(e.code,{elapsed:0,fired:false});
  if(DIR[e.code]){const previous=DIR[latest];latest=e.code;if(previous!==DIR[e.code])c.keyboardMove(DIR[e.code]);}
  else if(e.code==="Space")c.keyboardSpace();
  else if(e.code==="KeyC")c.keyboardSit();
  return true;
 }
 function up(e){
  if(!held.has(e.code))return false;
  held.delete(e.code);if(latest===e.code){latest=[...held.keys()].reverse().find(code=>DIR[code])??null;if(DIR[e.code]!==DIR[latest])getController()?.keyboardMove(latest?DIR[latest]:null);}
  if(CTRL.has(e.code)&&![...CTRL].some(code=>held.has(code))&&fallHeld){fallHeld=false;getController()?.keyboardFall(false);}
  return true;
 }
 function update(dt){
  const c=getController();if(!c)return;
  if([...held.keys()].some(code=>DIR[code]||CTRL.has(code)))c.noteActivity();
  for(const [code,entry] of held){
   entry.elapsed+=dt;
   if(!entry.fired&&entry.elapsed>=HOLD_SECONDS){
    entry.fired=true;
    if(CTRL.has(code)&&!fallHeld){fallHeld=true;c.keyboardFall(true);}
   }
  }
 }
 function clear(){if(latest)getController()?.keyboardMove(null);held.clear();latest=null;if(fallHeld)getController()?.keyboardFall(false);fallHeld=false;}
 return {down,up,update,clear};
}

// Accumulate high-resolution trackpad deltas into one intentional gesture.
// No buffered movement while Vayn is busy; each new step requires a new pulse.
export function createDesktopWheel(requestStep){
 let sum=0,last=0;
 function wheel(event,now){
  if(event.ctrlKey||event.metaKey||event.shiftKey||Math.abs(event.deltaX)>Math.abs(event.deltaY))return false;
  if(!event.deltaY)return false;
  if(now-last>160||Math.sign(sum)!==Math.sign(event.deltaY))sum=0;
  last=now;sum+=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?160:1);
  if(Math.abs(sum)<4)return false;
  const direction=sum<0?1:-1;sum=0;return requestStep(direction);
 }
 return {wheel,clear(){sum=0;last=0;}};
}
