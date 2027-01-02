import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createArAppearance, normalizeRobotGradient } from "../ar/ar-appearance.mjs";
import { createDanceClips } from "../ar/ar-dances.mjs";
import { studioLaunchColors } from "../ar/ar-launch-colors.mjs";
import { readPricingStyle } from "../ar/pricing-style.mjs";

export async function mountCheckoutDancer(canvas, signal) {
  const gl =
    canvas.getContext("webgl2", { alpha: true, antialias: true }) ||
    canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl || gl.isContextLost?.()) return false;

  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");
  loader.setDRACOLoader(dracoLoader);
  let gltf;
  try {
    gltf = await loader.loadAsync("/cli/ar-robot.glb");
  } finally {
    dracoLoader.dispose();
  }
  if (signal.aborted) return false;

  const model = gltf.scene;
  let renderer, pmrem, envTarget, appearance, mixer, frame = 0;

  function dispose() {
    cancelAnimationFrame(frame);
    mixer?.stopAllAction();
    appearance?.dispose();
    envTarget?.dispose();
    pmrem?.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss?.();
  }

  if (signal.aborted) {
    dispose();
    return false;
  }
  signal.addEventListener("abort", dispose, { once: true });

  const scene = new THREE.Scene();
  renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  pmrem = new THREE.PMREMGenerator(renderer);
  envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;

  const key = new THREE.DirectionalLight(0xfff9ef, 2.0);
  key.position.set(-2, 3, 4);
  const rim = new THREE.DirectionalLight(0xe5f4ff, 1.5);
  rim.position.set(2, 2, -2);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb2bcc7, 1.45);
  scene.add(key, rim, hemi);

  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;
  scene.add(model);

  const style = normalizeRobotGradient(readPricingStyle() ?? studioLaunchColors(), true);
  appearance = createArAppearance(model, style);

  const baseDance = gltf.animations.find((clip) => clip.name === "Dance");
  let allDances = baseDance ? [baseDance, ...createDanceClips(model, baseDance)] : [];
  if (allDances.length === 0 && gltf.animations.length > 0) {
    allDances = [gltf.animations[0]];
  }

  mixer = new THREE.AnimationMixer(model);
  if (allDances.length > 0) {
    const pick = allDances[Math.floor(Math.random() * allDances.length)];
    const action = mixer.clipAction(pick);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.play();
  }

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 40);
  const vFovRad = THREE.MathUtils.degToRad(camera.fov);
  const fitHeight = size.y * 1.48;
  const fitWidth = size.x * 1.35;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || 400));
    const h = Math.max(1, Math.round(rect.height || 360));
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    const distH = fitHeight / (2 * Math.tan(vFovRad * 0.5));
    const distW = fitWidth / (2 * Math.tan(vFovRad * 0.5) * aspect);
    const dist = Math.max(distH, distW);
    const halfWorldH = dist * Math.tan(vFovRad * 0.5);
    const footPad = size.y * 0.04;
    camera.position.set(0, halfWorldH - footPad, dist);
    camera.lookAt(0, halfWorldH - footPad, 0);
    camera.updateProjectionMatrix();
  }

  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  ro?.observe(canvas);
  resize();

  let last = performance.now();
  function tick(now) {
    if (signal.aborted) {
      ro?.disconnect();
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    mixer.update(dt);
    appearance.update(dt);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  signal.addEventListener("abort", () => ro?.disconnect(), { once: true });
  frame = requestAnimationFrame(tick);
  return true;
}
