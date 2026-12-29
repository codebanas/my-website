import * as THREE from "three";
import { isDanceClip } from "./ar-dances.mjs";

export const FART_INTERVAL_SECONDS = 30;
// Exact single-loop duration of public/vayn/fart.gif (12 frames × 80ms = 0.96s).
export const FART_DURATION_SECONDS = 0.96;
export const FART_ASSET_SRC = "/vayn/fart.gif";
export const FART_SOUND_SRC = "/vayn/fart.mp3?v=2";

export function isDancing({ controller, musicActive = false } = {}) {
  if (musicActive) return true;
  return controller?.state === "performing" && isDanceClip(controller?.activeName);
}

// Allowed states for triggering a fart: normal standing ("idle") or walking.
// Excludes sitting, standing up, jumping, flips, dancing, turning, lying/fall,
// limb/body-part pokes, and randomized idle gestures.
export function canTriggerFart({
  controller,
  placed = false,
  settingsOpen = false,
  musicActive = false,
  knockedOut = false,
} = {}) {
  if (!controller || !placed || settingsOpen || musicActive || knockedOut) return false;
  if (controller.isPoking || controller.idleAction || controller.inIdleCycle) return false;
  return controller.state === "idle" || controller.state === "walking";
}

// Compute world-space placement, horizontal flip, and whether the cloud should
// peek slightly to screen-right or screen-left when Vayn faces directly front/back.
// Source GIF puffs from LEFT -> RIGHT:
// - backDirDotRight >= 0 (butt points right on screen, e.g. walking left): unflipped (+1)
// - backDirDotRight < 0  (butt points left on screen, e.g. walking right): flipped (-1)
// - front/back view (!side): use frontSide (+1 = right/unflipped, -1 = left/flipped)
export function computeFartOrientation(backWorldDir, camRightDir, frontSide = 1) {
  const dot = backWorldDir.x * camRightDir.x + backWorldDir.y * camRightDir.y + backWorldDir.z * camRightDir.z;
  const side = Math.abs(dot) >= 0.25;
  const flipX = side ? dot < -0.05 : frontSide < 0;
  return { dot, side, flipX };
}

export function createFartEffect({ getElement = () => null, random = Math.random } = {}) {
  let disposed = false;
  let audio = null;
  let audioCtx = null;
  let audioBuffer = null;
  let soundStartOffset = 0;
  let cooldown = 0;
  let active = false;
  let elapsed = 0;
  let playNonce = 0;
  let awaitingLoad = false;
  let frontSide = 1;

  // Preload audio (decoded via Web Audio with leading-silence offset stripped
  // for zero start delay) and warm the GIF cache.
  if (typeof Audio === "function") {
    try {
      audio = new Audio(FART_SOUND_SRC);
      audio.preload = "auto";
      audio.load();
    } catch {
      audio = null;
    }
  }
  const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (typeof AudioCtx === "function" && typeof fetch === "function") {
    try {
      audioCtx = new AudioCtx();
      fetch(FART_SOUND_SRC)
        .then(res => res.arrayBuffer())
        .then(buf => audioCtx && !disposed ? audioCtx.decodeAudioData(buf) : null)
        .then(decoded => {
          if (!decoded || disposed) return;
          audioBuffer = decoded;
          // Trim any encoder/leading silence so playback begins right on the sound.
          const threshold = 0.008;
          let first = decoded.length;
          for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
            const data = decoded.getChannelData(ch);
            for (let i = 0; i < Math.min(first, data.length); i++) {
              if (Math.abs(data[i]) >= threshold) { first = i; break; }
            }
          }
          soundStartOffset = first < decoded.length ? first / decoded.sampleRate : 0;
        })
        .catch(() => {});
    } catch {
      audioCtx = null;
    }
  }
  if (typeof Image === "function") {
    const warm = new Image();
    warm.src = FART_ASSET_SRC;
  }

  const backLocal = new THREE.Vector3(0, 0, -1);
  const backWorld = new THREE.Vector3();
  const camRight = new THREE.Vector3();
  const modelWorldPos = new THREE.Vector3();
  const modelWorldQuat = new THREE.Quaternion();
  const buttWorld = new THREE.Vector3();
  const topWorld = new THREE.Vector3();
  const botWorld = new THREE.Vector3();

  function hideElement() {
    awaitingLoad = false;
    const el = getElement();
    if (!el) return;
    el.onload = null;
    el.onerror = null;
    el.hidden = true;
    el.removeAttribute("src");
  }

  function playSound() {
    if (disposed) return;
    if (audioCtx && audioBuffer) {
      try {
        if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        const src = audioCtx.createBufferSource();
        src.buffer = audioBuffer;
        src.connect(audioCtx.destination);
        src.start(0, soundStartOffset);
        return;
      } catch {
        // Fall through to HTMLAudioElement fallback.
      }
    }
    if (typeof Audio !== "function") return;
    try {
      if (!audio) {
        audio = new Audio(FART_SOUND_SRC);
        audio.preload = "auto";
      }
      audio.currentTime = soundStartOffset || 0;
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch {
      // Ignore autoplay blocks until the user has interacted with the page.
    }
  }

  function trigger() {
    if (disposed) return false;
    const el = getElement();
    active = true;
    elapsed = 0;
    // Randomly peek from left (-1) or right (+1) when facing front/back.
    frontSide = random() < 0.5 ? -1 : 1;
    const nonce = ++playNonce;
    if (el) {
      awaitingLoad = true;
      const startNow = () => {
        if (disposed || !active || nonce !== playNonce || !awaitingLoad) return;
        awaitingLoad = false;
        elapsed = 0;
        el.hidden = false;
        playSound();
      };
      el.onload = startNow;
      el.onerror = startNow;
      // Bust URL query so the browser always restarts the GIF from frame 1.
      el.src = `${FART_ASSET_SRC}?t=${nonce}`;
      if (el.complete && el.naturalWidth > 0) startNow();
    } else {
      playSound();
    }
    return true;
  }

  function update(dt, {
    controller,
    headingObject,
    camera,
    viewport,
    placed = false,
    settingsOpen = false,
    musicActive = false,
    knockedOut = false,
  } = {}) {
    if (disposed || !headingObject || !camera || !placed) {
      if (active) { active = false; hideElement(); }
      return;
    }

    const inBlockedIdle = !!(controller?.inIdleCycle || controller?.idleAction || controller?.state === "idleGesture");
    const dancing = isDancing({ controller, musicActive });
    if (inBlockedIdle || dancing) {
      cooldown = 0;
      if (active) {
        active = false;
        hideElement();
      }
      return;
    }

    const allowed = canTriggerFart({ controller, placed, settingsOpen, musicActive, knockedOut });

    if (!active) {
      cooldown = Math.min(FART_INTERVAL_SECONDS, cooldown + Math.max(0, dt));
      if (cooldown >= FART_INTERVAL_SECONDS && allowed) {
        cooldown = 0;
        trigger();
      }
    }

    if (!active) return;

    if (!awaitingLoad) {
      elapsed += Math.max(0, dt);
      if (elapsed >= FART_DURATION_SECONDS) {
        active = false;
        hideElement();
        return;
      }
    }

    const el = getElement();
    if (!el) return;

    headingObject.getWorldQuaternion(modelWorldQuat);
    backWorld.copy(backLocal).applyQuaternion(modelWorldQuat);
    backWorld.y = 0;
    if (backWorld.lengthSq() > 1e-6) backWorld.normalize();
    else backWorld.set(0, 0, -1);

    camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    camRight.y = 0;
    if (camRight.lengthSq() > 1e-6) camRight.normalize();
    else camRight.set(1, 0, 0);

    const { side, flipX } = computeFartOrientation(backWorld, camRight, frontSide);

    headingObject.getWorldPosition(modelWorldPos);
    const offsetDist = side ? 0.08 : 0.055;
    buttWorld.set(
      modelWorldPos.x + backWorld.x * offsetDist + (side ? 0 : camRight.x * 0.045 * frontSide),
      modelWorldPos.y + 0.088,
      modelWorldPos.z + backWorld.z * offsetDist + (side ? 0 : camRight.z * 0.045 * frontSide),
    );
    topWorld.set(buttWorld.x, buttWorld.y + 0.06, buttWorld.z);
    botWorld.set(buttWorld.x, buttWorld.y - 0.06, buttWorld.z);

    buttWorld.project(camera);
    topWorld.project(camera);
    botWorld.project(camera);

    const w = viewport?.width ?? window.innerWidth;
    const h = viewport?.height ?? window.innerHeight;
    const sx = (viewport?.left ?? 0) + (buttWorld.x * 0.5 + 0.5) * w;
    const sy = (viewport?.top ?? 0) + (-buttWorld.y * 0.5 + 0.5) * h;
    const pxSize = Math.max(36, Math.abs((-botWorld.y + topWorld.y) * 0.5 * h));

    // When facing front (butt points away from camera), place the GIF behind
    // the transparent WebGL canvas (z-index: 0) so Vayn naturally occludes it.
    // When viewed from the side or back, layer it cleanly over hero text (z-index: 2).
    const facingFront = !side && backWorld.z < 0;
    el.style.left = `${sx.toFixed(1)}px`;
    el.style.top = `${sy.toFixed(1)}px`;
    el.style.width = `${pxSize.toFixed(1)}px`;
    el.style.height = `${pxSize.toFixed(1)}px`;
    el.style.zIndex = facingFront ? "0" : "2";
    el.style.transform = `translate(-50%, -50%) scaleX(${flipX ? -1 : 1})`;
  }

  function reset() {
    cooldown = 0;
    active = false;
    elapsed = 0;
    hideElement();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    active = false;
    hideElement();
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio = null;
    }
    if (audioCtx) {
      audioCtx.close?.().catch?.(() => {});
      audioCtx = null;
      audioBuffer = null;
    }
  }

  return {
    update,
    trigger,
    reset,
    dispose,
    get active() { return active; },
    get cooldown() { return cooldown; },
  };
}
