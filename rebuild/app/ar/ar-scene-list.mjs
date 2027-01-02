import { LoopOnce, LoopRepeat, Quaternion, QuaternionKeyframeTrack } from "three";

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
  { name: "Turn_Front", label: "TURN FRONT" },
  { name: "Turn_Back", label: "TURN BACK" },
  { name: "Turn_Left_Step", label: "TURN LEFT" },
  { name: "Turn_Right_Step", label: "TURN RIGHT" },
  { name: "Fall_Back", label: "FALL BACK" },
  { name: "Get_Up", label: "GET UP" },
]);

export function createTurnPoseClip(baseClip, name, yawRadians) {
  const clip = baseClip.clone();
  clip.name = name;
  const rootTrack = clip.tracks.find((track) => track.name === "Root.quaternion");
  const yaw = new Quaternion().setFromAxisAngle({ x: 0, y: 1, z: 0 }, yawRadians);
  if (!rootTrack) {
    // Idle_Soft only keys Root.position. Give both poses an explicit yaw
    // so the mixer can crossfade and hold either heading through every loop.
    clip.tracks.push(new QuaternionKeyframeTrack("Root.quaternion", [0], yaw.toArray()));
  } else if (yawRadians !== 0) {
    const q = new Quaternion();
    for (let i = 0; i < rootTrack.values.length; i += 4) {
      q.fromArray(rootTrack.values, i).premultiply(yaw).normalize();
      q.toArray(rootTrack.values, i);
    }
  }
  return clip;
}

export function nextSceneIndex(current, direction, total = SCENE_ANIMATIONS.length) {
  if (total <= 0) return -1;
  if (direction > 0) return current < 0 ? 0 : (current + 1) % total;
  return current <= 0 ? total - 1 : current - 1;
}

const DIRECTIONS = new Map([
  ["Turn_Front", 0], ["Turn_Right_Step", 1],
  ["Turn_Back", 2], ["Turn_Left_Step", 3],
]);

// Signed-in scenes only. Each baked turn plants both feet after a quarter turn.
// Keep the latest destination during a step, then choose the shortest path.
export function createScenePlayer(mixer, clips) {
  const variants = new Map();
  let heading = 0;
  let target = null;
  let active = null;
  let stepping = false;
  let blendTime = 0;
  let blendDuration = 0;
  const outgoing = new Map();

  function oriented(name) {
    const key = name + ":" + heading;
    if (!variants.has(key)) {
      variants.set(key, createTurnPoseClip(clips.get(name), key, heading * Math.PI / 2));
    }
    return variants.get(key);
  }

  function play(clip, once, duration) {
    const next = mixer.clipAction(clip);
    if (next === active) return;
    if (active) outgoing.set(active, active.getEffectiveWeight());
    for (const action of outgoing.keys()) outgoing.set(action, action.getEffectiveWeight());
    const startWeight = outgoing.get(next) ?? 0;
    outgoing.delete(next);
    blendTime = 0;
    blendDuration = outgoing.size ? duration : 0;
    next.reset().setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.setEffectiveTimeScale(once ? clip.duration / 0.68 : 1);
    next.setEffectiveWeight(blendDuration ? startWeight : 1).play();
    active = next;
  }

  function advance() {
    const delta = (target - heading + 4) % 4;
    if (!delta) {
      stepping = false;
      play(oriented("Idle_Soft"), false, 0.18);
      return;
    }
    // Resolve a half turn consistently, retracing the steps on the way back.
    const direction = delta === 2 ? (target > heading ? 1 : -1) : delta === 1 ? 1 : -1;
    play(oriented(direction > 0 ? "Turn_Right_Step" : "Turn_Left_Step"), true, stepping ? 0.06 : 0.16);
    heading = (heading + direction + 4) % 4;
    stepping = true;
  }

  function select(name) {
    if (!name) {
      mixer.stopAllAction();
      outgoing.clear();
      active = target = null;
      heading = 0;
      stepping = false;
    } else if (DIRECTIONS.has(name)) {
      target = DIRECTIONS.get(name);
      if (!stepping) advance();
    } else if (clips.has(name)) {
      play(clips.get(name), false, target === null ? 0.2 : 0.35);
      heading = 0;
      target = null;
      stepping = false;
    }
  }

  function update(dt) {
    if (outgoing.size) {
      blendTime += dt;
      const t = Math.min(1, blendTime / blendDuration);
      const remaining = 1 - t * t * (3 - 2 * t);
      let weight = 0;
      for (const [action, start] of outgoing) {
        weight += start * remaining;
        if (t === 1) action.stop();
        else action.setEffectiveWeight(start * remaining);
      }
      active.setEffectiveWeight(1 - weight);
      if (t === 1) outgoing.clear();
    }
    mixer.update(dt);
    if (stepping && active.paused) advance();
  }

  return { select, update };
}
