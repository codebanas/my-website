import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { readPricingStyle } from "../ar/pricing-style.mjs";
import * as THREE from "three";
import { createArAppearance, normalizeRobotGradient } from "../ar/ar-appearance.mjs";
import { studioLaunchColors } from "../ar/ar-launch-colors.mjs";

export function chooseSlot(current, active) {
  if (active === 0) return 2;
  if (active === 2) return 0;
  return active === 1 && current === 1 ? 2 : current;
}

export function poseArm([upper, elbow, hand], bend) {
  upper.rotation.z = -.33 * bend;
  elbow.rotation.z = -.56 * bend;
  hand.rotation.z = .19 * bend;
}

export function armAppearance(model, style) {
  // Body_Suit and Head_1 bounds in the source GLB's bind pose.
  const restBounds = new THREE.Box3(
    new THREE.Vector3(-.655753, .005278, -.31),
    new THREE.Vector3(.655651, 1.97, .31)
  );
  return createArAppearance(model, normalizeRobotGradient(style ?? studioLaunchColors(), true), {restBounds});
}

// The standalone glTF contains only left-arm triangles, normals and skin
// weights from /cli/ar-robot.glb. The cut at the shoulder stays below view.
export async function mountArm(canvas, signal) {
  const page = canvas.closest("[data-pricing-page]");
  const cards = [...page.querySelectorAll("article[data-plan]")];
  if (cards.length !== 3) return false;
  const gl = canvas.getContext("webgl2", {alpha:true, antialias:true}) || canvas.getContext("webgl", {alpha:true, antialias:true});
  if (!gl || gl.isContextLost?.()) return false;
  const response = await fetch("/banas/pricing-arm.gltf", {signal});
  if (!response.ok) throw new Error("Missing arm mesh");
  const {scene:model} = await new GLTFLoader().parseAsync(await response.text(), "");
  const mesh = model.getObjectByName("BanasArm");
  let renderer, appearance, frame;
  function dispose() {
    cancelAnimationFrame(frame);
    appearance?.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.skeleton.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss?.();
    canvas.style.visibility = "hidden";
  }
  if (signal.aborted) return dispose();
  signal.addEventListener("abort", dispose, {once:true});
  try {
    renderer = new THREE.WebGLRenderer({canvas, context: gl, alpha:true, antialias:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(460, 300, false);
    appearance = armAppearance(model, readPricingStyle());
  } catch (error) {
    signal.removeEventListener("abort", dispose);
    dispose();
    throw error;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-.46, .46, .6, 0, .01, 6);
  camera.position.z = 2;
  const key = new THREE.DirectionalLight(0xfff9ef, 2.15);
  key.position.set(-2, 3, 4);
  const rim = new THREE.DirectionalLight(0xe5f4ff, 1.6);
  rim.position.set(2, 2, -2);
  const pivot = new THREE.Group();
  pivot.rotation.z = -Math.PI/2;
  model.position.copy(mesh.skeleton.bones[0].position).negate();
  pivot.add(model);
  scene.add(pivot, key, rim, new THREE.HemisphereLight(0xffffff, 0xb2bcc7, 1.6));
  model.traverse(node => { if (node.isMesh) node.frustumCulled = false; });

  const compact = matchMedia("(max-width: 960px), (pointer: coarse)");
  let slot = 1, centers, x, height = 0, bend = 0, last = 0;
  let hovered = -1, focused = -1;
  function measure() {
    centers = cards.map(card => {
      const rect = card.getBoundingClientRect();
      return rect.left + rect.width/2;
    });
    x = compact.matches ? innerWidth*.75 : centers[slot];
  }
  function wake() {
    if (!frame && !document.hidden && !signal.aborted) frame = requestAnimationFrame(draw);
  }
  function select() {
    const active = hovered >= 0 ? hovered : focused;
    slot = active < 0 ? 1 : chooseSlot(slot, active);
    if (slot === focused) slot = [0,1,2].find(i => i !== focused && i !== hovered);
    wake();
  }
  function draw(now) {
    frame = 0;
    if (signal.aborted || document.hidden) return;
    const dt = Math.min(.05, (now-last)/1000);
    last = now;
    const small = compact.matches;
    const hide = small
      ? focused >= 0 || hovered >= 0 || scrollY > 8
      : scrollY > 8 && hovered < 0 && focused < 0;
    const target = small ? innerWidth*.75 : centers[slot];
    const delta = target-x;
    x = THREE.MathUtils.damp(x, target, 10, dt);
    height = THREE.MathUtils.damp(height, hide ? 0 : 1, 14, dt);
    if (hide && height < .002) {
      canvas.style.visibility = "hidden";
      return;
    }
    // The elbow trails the translating shoulder, then uncurls at rest.
    const lean = small ? -.22 : (slot-1)*.34;
    const lag = THREE.MathUtils.clamp(-delta/360, -.58, .58);
    bend = THREE.MathUtils.damp(bend, lean + lag, 13, dt);
    poseArm(mesh.skeleton.bones, bend);
    pivot.position.y = -.64 + height * ((small ? .39 : .51) + .009*Math.sin(now*.0026));
    canvas.style.transform = "translate3d(" + x + "px,0,0) translateX(-50%)";
    canvas.style.visibility = "visible";
    appearance.update(dt);
    renderer.render(scene,camera);
    wake();
  }
  const opts = {signal, passive:true};
  cards.forEach((card, index) => {
    card.addEventListener("pointerenter", e => {
      if (e.pointerType !== "touch") { hovered = index; select(); }
    }, opts);
    card.addEventListener("pointerleave", () => { hovered = -1; select(); }, opts);
    card.addEventListener("focusin", () => { focused = index; select(); }, opts);
    card.addEventListener("focusout", () => { focused = -1; select(); }, opts);
  });
  window.addEventListener("resize", () => { measure(); wake(); }, opts);
  window.addEventListener("scroll", wake, opts);
  document.addEventListener("visibilitychange", wake, opts);
  measure();
  last = performance.now();
  canvas.style.visibility = "";
  hovered = cards.findIndex(card => card.matches(":hover"));
  focused = cards.findIndex(card => card.matches(":focus-within"));
  select();
  return true;
}
