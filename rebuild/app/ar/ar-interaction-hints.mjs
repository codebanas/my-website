// Public studio controls, not width breakpoints: a narrow mouse-driven window
// remains desktop. Touch-first tablets (including iPad desktop mode) use gestures.
export const TOUCH_HINT_QUERY = "(pointer: coarse)";
export const HINT_CYCLE_MS = 4000;
const desktop = [
  ["W, A, S, D / ARROWS", "TO WALK"],
  ["SPACE", "TO JUMP / STAND"],
  ["C", "TO SIT"],
  ["HOLD CTRL", "TO FALL"],
  ["RELEASE CTRL", "TO GET UP"],
  ["MOUSE MOVE", "TO LOOK AROUND"],
  ["SCROLL UP / PGUP", "TO STEP FORWARD"],
  ["SCROLL DOWN / PGDN", "TO STEP BACK"],
  ["CLICK LIMBS", "TO POKE"],
  ["CLICK HEAD", "TO KNOCK DOWN"],
  ["DOUBLE-CLICK BODY", "TO FRONT FLIP"],
  ["TRIPLE-CLICK BODY", "TO BACK FLIP"],
  ["SHIFT", "TO RANDOMIZE COLORS"],
  ["COLOR WHEEL", "TO CHANGE COLORS"],
];
export const MOTION_ACCESS_HINT = ["2-FINGER TAP","FOR MOTION ACCESS"];
const mobile = [
  ["DRAG + HOLD", "TO WALK"],
  ["SWIPE UP ON VAYN", "TO JUMP / STAND"],
  ["SWIPE DOWN ON VAYN", "TO SIT"],
  ["HOLD VAYN", "TO FALL"],
  ["RELEASE VAYN", "TO GET UP"],
  ["HOLD STAGE + DRAG", "TO LOOK"],
  ["PINCH IN", "TO STEP FORWARD"],
  ["PINCH OUT", "TO STEP BACK"],
  ["TAP LIMBS", "TO POKE"],
  ["TAP HEAD", "TO KNOCK DOWN"],
  ["DOUBLE-TAP BODY", "TO FRONT FLIP"],
  ["TRIPLE-TAP BODY", "TO BACK FLIP"],
  ["COLOR WHEEL", "TO CHANGE COLORS"],
];
export function studioInteractionHints({touch=false,appearance=false,motion=false,motionPrompt=false,music=false}={}){
  if(music)return [];
  if(appearance)return [
    [touch?"TAP VAYN":"CLICK VAYN","TO CHANGE STYLE"],
    ["DRAG COLOR HANDLES","TO CHANGE HUE"],
    ["DRAG BOTTOM HANDLE","TO CHANGE LIGHTNESS"],
    ["SWAP ICON","TO REVERSE COLORS"],
    ["X / TICK","TO CANCEL / SAVE"],
  ];
  if(touch&&motionPrompt&&!motion)return [MOTION_ACCESS_HINT,...mobile];
  return touch&&motion?[...mobile,["TILT PHONE","TO MOVE HEAD"],["SHAKE PHONE","TO EDIT COLORS"]]:touch?mobile:desktop;
}

// Use actual capital top and shared gutter, never the center of the title box.
export function studioHintTop(capTop,stageTop,legalBottom,lineHeight){
  const top=capTop-16-lineHeight;
  return top>=Math.max(stageTop+8,legalBottom+8) ? top-stageTop : null;
}
