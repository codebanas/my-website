import { Quaternion, Vector3 } from "three";

// Robot-facing camera convention: +Z front, +Y up, -X viewer left.
// Updated to 20° max range locally (pending physical clearance testing across Standing/Sit/Dance).
export const HEAD_POSES = Object.freeze([
  { id: "left", label: "Left", description: "Lean head left", axis: [0, 0, 1], degrees: 20 },
  { id: "right", label: "Right", description: "Lean head right", axis: [0, 0, 1], degrees: -20 },
  { id: "front", label: "Front", description: "Look down", axis: [1, 0, 0], degrees: 20 },
  { id: "back", label: "Back", description: "Look up", axis: [1, 0, 0], degrees: -20 },
  { id: "neutral", label: "Neutral", description: "Return head to neutral", axis: [1, 0, 0], degrees: 0 },
]);

const TRANSITION_SECONDS = 0.32;
const IDENTITY = new Quaternion();
const offsets = new Map(HEAD_POSES.map(p => [
  p.id, new Quaternion().setFromAxisAngle(new Vector3(...p.axis), p.degrees * Math.PI / 180),
]));

export function findHeadBone(model) {
  let head = null;
  model?.traverse(node => {
    if (node.isBone && node.name === "Head" && node.parent?.isBone && node.parent.name === "Neck") head = node;
  });
  return head;
}

export function createHeadPoseController(model) {
  const head = findHeadBone(model);
  if (!head) return null;
  const base = head.quaternion.clone();
  const lastWritten = new Quaternion();
  const offset = new Quaternion();
  const start = new Quaternion();
  const target = new Quaternion();
  let elapsed = TRANSITION_SECONDS;
  let applied = false;
  let selected = "neutral";

  function beforeMixer() {
    // Restore only our previous write; a mixer reset performed between frames
    // may already have changed the bone, so never overwrite that newer pose.
    if (applied && 1 - Math.abs(head.quaternion.dot(lastWritten)) < 1e-12) {
      head.quaternion.copy(base);
    }
    applied = false;
  }

  function afterMixer(delta) {
    beforeMixer(); // also makes direct calls without an active mixer safe
    base.copy(head.quaternion);
    elapsed = Math.min(TRANSITION_SECONDS, elapsed + Math.max(0, Number.isFinite(delta) ? delta : 0));
    const u = elapsed / TRANSITION_SECONDS;
    offset.copy(start).slerp(target, u * u * (3 - 2 * u));
    if (offset.angleTo(IDENTITY) < 1e-7) return;
    head.quaternion.copy(base).multiply(offset).normalize();
    lastWritten.copy(head.quaternion);
    applied = true;
  }

  function setPose(id, immediate = false) {
    if (!offsets.has(id)) return false;
    if (id === selected && !immediate) return true;
    selected = id;
    start.copy(offset);
    target.copy(offsets.get(id));
    elapsed = immediate ? TRANSITION_SECONDS : 0;
    return true;
  }

  function reset() {
    beforeMixer();
    selected = "neutral";
    start.identity();
    target.identity();
    offset.identity();
    elapsed = TRANSITION_SECONDS;
  }

  return { head, beforeMixer, afterMixer, setPose, reset, get selected() { return selected; } };
}
