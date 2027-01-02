// All Banas animations available to preview on the signed-in /[code] studio page.
// Keep the full list for now; unused clips can be removed later.
export const SCENE_HEADING_PARTS = Object.freeze([
  "BRING YOUR PERSONALITIES",
  "INTO SCENES.",
]);

export const SCENE_ANIMATIONS = Object.freeze([
  { name: "Idle_Soft", label: "IDLE" },
  { name: "Dance", label: "ORIGINAL" },
  { name: "Dance_Shuffle", label: "SHUFFLE" },
  { name: "Dance_Bounce", label: "BOUNCE" },
  { name: "Dance_SideStep", label: "SIDE STEP" },
  { name: "Dance_HeelTap", label: "HEEL TAP" },
  { name: "Dance_DoubleHop", label: "DOUBLE HOP" },
  { name: "Dance_BootyShake", label: "BOOTY SHAKE" },
  { name: "Dance_HeadBounce", label: "HEAD BOUNCE" },
  { name: "Dance_ShoulderRoll", label: "SHOULDER ROLL" },
  { name: "Dance_HipSway", label: "HIP SWAY" },
  { name: "Dance_ArmPump", label: "ARM PUMP" },
  { name: "Dance_BodyRoll", label: "BODY ROLL" },
  { name: "Sit", label: "SIT" },
  { name: "Stand_Up", label: "STAND UP" },
  { name: "Jump_360", label: "JUMP 360" },
  { name: "Front_Flip", label: "FRONT FLIP" },
  { name: "Back_Flip", label: "BACK FLIP" },
  { name: "Turn_Left_Step", label: "TURN LEFT" },
  { name: "Turn_Right_Step", label: "TURN RIGHT" },
  { name: "Fall_Back", label: "FALL BACK" },
  { name: "Get_Up", label: "GET UP" },
]);

export function nextSceneIndex(current, direction, total = SCENE_ANIMATIONS.length) {
  if (total <= 0) return -1;
  if (direction > 0) return current < 0 ? 0 : (current + 1) % total;
  return current <= 0 ? total - 1 : current - 1;
}
