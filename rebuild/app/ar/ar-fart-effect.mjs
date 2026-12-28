import * as THREE from "three";

export const FART_INTERVAL_SECONDS = 30;
export const FART_DURATION_SECONDS = 1.4;
export const FART_ASSET_SRC = "/vayn/fart.png";
export const FART_SOUND_SRC = "/vayn/fart.mp3";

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
  if (controller.isPoking || controller.idleAction) return false;
  return controller.state === "idle" || controller.state === "walking";
}

// Compute world-space placement, horizontal flip, and whether the cloud should
// peek slightly to screen-right when Vayn faces directly front/back.
// Source asset puffs from LEFT -> RIGHT:
// - backDirDotRight >= 0 (butt points right on screen, e.g. walking left): unflipped (+1)
// - backDirDotRight < 0  (butt points left on screen, e.g. walking right): flipped (-1)
export function computeFartOrientation(backWorldDir, camRightDir) {
  const dot = backWorldDir.x * camRightDir.x + backWorldDir.y * camRightDir.y + backWorldDir.z * camRightDir.z;
  const side = Math.abs(dot) >= 0.25;
  const flipX = dot < -0.05;
  return { dot, side, flipX };
}

export function createFartEffect({ scene, textureLoader = new THREE.TextureLoader() }) {
  const geometry = new THREE.PlaneGeometry(0.115, 0.115);
  const material = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "VaynFartCloud";
  mesh.visible = false;
  mesh.renderOrder = 2;
  scene.add(mesh);

  let disposed = false;
  let texture = null;
  let audio = null;
  let cooldown = 0;
  let active = false;
  let elapsed = 0;
  let lockedFlipX = false;
  let lockedBackDir = new THREE.Vector3(0, 0, -1);
  let lockedSide = false;

  const backLocal = new THREE.Vector3(0, 0, -1);
  const backWorld = new THREE.Vector3();
  const camRight = new THREE.Vector3();
  const modelWorldPos = new THREE.Vector3();
  const modelWorldQuat = new THREE.Quaternion();
  const buttOffset = new THREE.Vector3();

  function ensureTexture() {
    if (texture || disposed) return;
    texture = textureLoader.load(FART_ASSET_SRC, loaded => {
      if (disposed) { loaded.dispose(); return; }
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.needsUpdate = true;
      material.map = loaded;
      material.needsUpdate = true;
    });
  }

  function sampleDirections(headingObject, camera) {
    headingObject.getWorldQuaternion(modelWorldQuat);
    backWorld.copy(backLocal).applyQuaternion(modelWorldQuat);
    backWorld.y = 0;
    if (backWorld.lengthSq() > 1e-6) backWorld.normalize();
    else backWorld.set(0, 0, -1);
    camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    camRight.y = 0;
    if (camRight.lengthSq() > 1e-6) camRight.normalize();
    else camRight.set(1, 0, 0);
    return computeFartOrientation(backWorld, camRight);
  }

  function playSound() {
    if (disposed || typeof Audio !== "function") return;
    try {
      if (!audio) {
        audio = new Audio(FART_SOUND_SRC);
        audio.preload = "auto";
      }
      audio.currentTime = 0;
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch {
      // Ignore autoplay blocks until the user has interacted with the page.
    }
  }

  function trigger(headingObject, camera) {
    if (disposed || !headingObject || !camera) return false;
    ensureTexture();
    playSound();
    const { flipX, side } = sampleDirections(headingObject, camera);
    active = true;
    elapsed = 0;
    lockedFlipX = flipX;
    lockedSide = side;
    lockedBackDir.copy(backWorld);
    mesh.visible = true;
    return true;
  }

  function update(dt, {
    controller,
    headingObject,
    camera,
    placed = false,
    settingsOpen = false,
    musicActive = false,
    knockedOut = false,
  } = {}) {
    if (disposed || !headingObject || !camera || !placed) {
      if (active) { active = false; mesh.visible = false; }
      return;
    }

    const allowed = canTriggerFart({ controller, placed, settingsOpen, musicActive, knockedOut });

    if (!active) {
      cooldown = Math.min(FART_INTERVAL_SECONDS, cooldown + Math.max(0, dt));
      if (cooldown >= FART_INTERVAL_SECONDS && allowed) {
        cooldown = 0;
        trigger(headingObject, camera);
      }
    }

    if (!active) return;

    elapsed += Math.max(0, dt);
    if (elapsed >= FART_DURATION_SECONDS) {
      active = false;
      mesh.visible = false;
      material.opacity = 0;
      return;
    }

    // Re-orient live while active so if Vayn turns or walks, the cloud stays
    // aligned cleanly behind his butt.
    const { flipX, side } = sampleDirections(headingObject, camera);
    lockedFlipX = flipX;
    lockedSide = side;
    lockedBackDir.copy(backWorld);

    headingObject.getWorldPosition(modelWorldPos);
    const t = elapsed / FART_DURATION_SECONDS;

    // No fade-out: stay fully opaque for the single play, then hide cleanly.
    const opacity = 1;

    // Subtle puff expansion with soft overshoot.
    const pop = t < 0.2 ? 0.45 + 0.65 * Math.sin((t / 0.2) * (Math.PI / 2)) : 1.1 - 0.1 * Math.min(1, (t - 0.2) / 0.25) + 0.12 * Math.max(0, (t - 0.45) / 0.55);

    const drift = t * 0.04;
    const rise = t * 0.015;

    // Place close to his butt (y ≈ 0.09m). When viewed from the front/back,
    // keep the plane slightly behind him and offset slightly right so part of
    // the puff peeks out behind his hip/arm (matching the reference framing).
    buttOffset.copy(lockedBackDir).multiplyScalar((lockedSide ? 0.068 : 0.055) + drift);
    mesh.position.set(
      modelWorldPos.x + buttOffset.x + (lockedSide ? 0 : camRight.x * 0.03),
      modelWorldPos.y + 0.088 + rise,
      modelWorldPos.z + buttOffset.z + (lockedSide ? 0 : camRight.z * 0.03),
    );
    mesh.quaternion.copy(camera.quaternion);
    mesh.scale.set((lockedFlipX ? -1 : 1) * pop, pop, 1);
    material.opacity = opacity;
  }

  function reset() {
    cooldown = 0;
    active = false;
    elapsed = 0;
    mesh.visible = false;
    material.opacity = 0;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    active = false;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio = null;
    }
    scene.remove(mesh);
    geometry.dispose();
    material.dispose();
    texture?.dispose();
    texture = null;
  }

  return {
    mesh,
    update,
    trigger,
    reset,
    dispose,
    get active() { return active; },
    get cooldown() { return cooldown; },
  };
}
