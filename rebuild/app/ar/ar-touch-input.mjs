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
