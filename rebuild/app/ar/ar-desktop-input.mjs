// Desktop-only keyboard intent. One hold triggers one three-step sequence,
// independent of browser key-repeat. A short direction press only turns.
export const HOLD_SECONDS=.25;
const DIR={KeyW:"back",KeyA:"left",KeyS:"front",KeyD:"right"};
const CTRL=new Set(["ControlLeft","ControlRight"]);
const editable=target=>!!target?.closest?.('input, textarea, select, button, [contenteditable]:not([contenteditable="false"]), [role="textbox"]');
export function createDesktopKeyboard(getController){
 const held=new Map();let latest=null,fallHeld=false;
 function down(e){
  const c=getController();if(!c||editable(e.target)||e.metaKey||e.altKey||(!CTRL.has(e.code)&&e.ctrlKey))return false;
  if(!DIR[e.code]&&!CTRL.has(e.code)&&e.code!=="Space"&&e.code!=="KeyC")return false;
  e.preventDefault();if(e.repeat||held.has(e.code))return true;
  c.noteActivity();held.set(e.code,{elapsed:0,fired:false});
  if(DIR[e.code]){latest=e.code;c.keyboardTurn(DIR[e.code]);}
  else if(e.code==="Space")c.request("Jump_360");
  else if(e.code==="KeyC")c.keyboardSit();
  return true;
 }
 function up(e){
  if(!held.has(e.code))return false;
  held.delete(e.code);if(latest===e.code)latest=null;
  if(CTRL.has(e.code)&&![...CTRL].some(code=>held.has(code))&&fallHeld){fallHeld=false;getController()?.keyboardFall(false);}
  return true;
 }
 function update(dt){
  const c=getController();if(!c)return;
  if(held.size)c.noteActivity();
  for(const [code,entry] of held){
   entry.elapsed+=dt;
   if(!entry.fired&&entry.elapsed>=HOLD_SECONDS){
    entry.fired=true;
    if(code===latest&&DIR[code])c.keyboardWalk(DIR[code]);
    else if(CTRL.has(code)&&!fallHeld){fallHeld=true;c.keyboardFall(true);}
   }
  }
 }
 function clear(){held.clear();latest=null;if(fallHeld)getController()?.keyboardFall(false);fallHeld=false;}
 return {down,up,update,clear};
}
