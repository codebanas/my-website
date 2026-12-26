"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import styles from "./ar.module.css";

const MODEL = { id: "ar-robot", label: "AR Robot", src: "/cli/ar-robot.glb" };

const ANIMATION_BUTTONS = [
  { name: "Jump_360", label: "Jump 360" },
  { name: "Turn_Right", label: "Left" },
  { name: "Turn_Left", label: "Right" },
  { name: "Turn_Back", label: "Back" },
  { name: "Turn_Front", label: "Front" },
  { name: "Bend", label: "Bend" },
  { name: "Bend_Look", label: "Bend Look" },
  { name: "Eyes_Look", label: "Eyes Look" },
  { name: "Blink", label: "Blink" },
];

const DEFAULT_SCALE_METERS = 0.25;

let xrScriptPromise;
function loadScriptOnce(src) {
  if (window.XR8?.Threejs && window.XR8?.XrController) return Promise.resolve();
  if (!xrScriptPromise) {
    xrScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.setAttribute("data-preload-chunks", "slam");
      const timer = setTimeout(() => fail(new Error("8th Wall script load timed out.")), 20000);
      function fail(error) {
        clearTimeout(timer);
        script.remove();
        reject(error);
      }
      script.onload = () => { clearTimeout(timer); resolve(); };
      script.onerror = () => fail(new Error(`Failed to load ${src}`));
      document.head.appendChild(script);
    }).catch(error => {
      xrScriptPromise = undefined;
      throw error;
    });
  }
  return xrScriptPromise;
}

function waitForXr8(timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const ready = () => window.XR8?.Threejs && window.XR8?.XrController &&
      window.XR8?.GlTextureRenderer && window.XR8?.FullWindowCanvas;
    if (ready()) return resolve(window.XR8);
    const deadline = performance.now() + timeoutMs;
    const timer = setInterval(() => {
      if (ready()) {
        clearInterval(timer);
        resolve(window.XR8);
      } else if (performance.now() >= deadline) {
        clearInterval(timer);
        reject(new Error("8th Wall XR8 engine timed out while initializing. Reload and try again."));
      }
    }, 100);
  });
}

const TURN_YAWS = { Turn_Right: -Math.PI / 2, Turn_Left: Math.PI / 2, Turn_Back: Math.PI, Turn_Front: 0 };

function disposeObject(object) {
  const disposed = new Set();
  object?.traverse(node => {
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const item of [node.geometry, ...materials]) {
      if (!item || disposed.has(item)) continue;
      disposed.add(item);
      if (item.isMaterial) {
        for (const value of Object.values(item)) {
          if (value?.isTexture && !disposed.has(value)) {
            disposed.add(value);
            value.dispose();
          }
        }
      }
      item.dispose?.();
    }
  });
}

export default function ArHarness() {
  const canvasRef = useRef(null);
  const botRootRef = useRef(null);
  const shadowPlaneRef = useRef(null);
  const reticleRef = useRef(null);
  const xrContextRef = useRef(null);
  const placedRef = useRef(false);
  const mixerRef = useRef(null);
  const actionsRef = useRef({});
  const currentActionRef = useRef(null);
  const clockRef = useRef(new THREE.Clock());
  const audioCtxRef = useRef(null);
  const blinkTimerRef = useRef(null);
  const idleTimerRef = useRef(null);
  const bonesRef = useRef({ eyeL: null, eyeR: null, eyeLBase: null, eyeRBase: null });
  const activeAnimNameRef = useRef("idle");
  const sessionRef = useRef(null);
  const modelReadyRef = useRef(false);
  const scaleRef = useRef(DEFAULT_SCALE_METERS);
  const placementValidRef = useRef(false);
  const eyeOffsetRef = useRef({ x: 0, z: 0 });
  const manualTurnUntilRef = useRef(0);
  const targetYawRef = useRef(0);
  const isTurningRef = useRef(false);
  const tmpVecRef = useRef(new THREE.Vector3());
  const tmpInvMatRef = useRef(new THREE.Matrix4());
  const glowMatsRef = useRef({ visor: null, eye: null });
  const glowAmountRef = useRef(0);
  const lightEstRef = useRef({
    hemi: null,
    dir: null,
    sampleCanvas: null,
    sampleCtx: null,
    lastSample: 0,
    luma: 0.5,
    targetColor: new THREE.Color(0xfffaf0),
    targetHemiIntensity: 0.9,
    targetDirIntensity: 1.0,
  });

  const [mode, setMode] = useState("idle"); // idle | starting | slam | error
  const [status, setStatus] = useState("Ready to scan a desk or tabletop.");
  const [errorMsg, setErrorMsg] = useState("");
  const [scaleMeters, setScaleMeters] = useState(DEFAULT_SCALE_METERS);
  const [loadMs, setLoadMs] = useState(null);
  const [placed, setPlaced] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [availableAnimations, setAvailableAnimations] = useState([]);
  const [activeAnim, setActiveAnim] = useState("idle");

  const activeModel = MODEL;

  function releaseSession() {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session) {
      clearTimeout(session.timeout);
      try { session.xr?.stop(); } catch {}
      try { session.xr?.clearCameraPipelineModules(); } catch {}
      session.draco?.dispose();
      if (session.scene && session.environment && session.scene.environment === session.environment.texture) session.scene.environment = null;
      session.environment?.dispose();
      for (const object of session.objects) {
        object.removeFromParent();
        disposeObject(object);
      }
      session.grain?.dispose();
    }
    clearTimeout(blinkTimerRef.current);
    clearTimeout(idleTimerRef.current);
    mixerRef.current?.stopAllAction();
    mixerRef.current = null;
    actionsRef.current = {};
    currentActionRef.current = null;
    botRootRef.current = shadowPlaneRef.current = reticleRef.current = xrContextRef.current = null;
    placedRef.current = false;
    modelReadyRef.current = false;
    placementValidRef.current = false;
    activeAnimNameRef.current = "idle";
    targetYawRef.current = 0;
    manualTurnUntilRef.current = 0;
    isTurningRef.current = false;
    bonesRef.current = {};
    glowMatsRef.current = {};
    glowAmountRef.current = 0;
    eyeOffsetRef.current = { x: 0, z: 0 };
    Object.assign(lightEstRef.current, {
      hemi: null, dir: null, sampleCtx: null, sampleCanvas: null, lastSample: 0,
      luma: 0.5, targetHemiIntensity: 0.9, targetDirIntensity: 1,
    });
    clockRef.current.stop();
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }

  function clearUi() {
    setPlaced(false);
    setModelReady(false);
    setAvailableAnimations([]);
    setLoadMs(null);
    setActiveAnim("idle");
  }

  function stopAr() {
    releaseSession();
    clearUi();
    scaleRef.current = DEFAULT_SCALE_METERS;
    setScaleMeters(DEFAULT_SCALE_METERS);
    setMode("idle");
    setErrorMsg("");
    setStatus("Ready to scan a desk or tabletop.");
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const onContextLost = event => {
      event.preventDefault();
      if (!sessionRef.current) return;
      releaseSession();
      clearUi();
      setMode("error");
      setErrorMsg("Graphics context lost. Reload this page before restarting AR.");
      setStatus("Graphics interrupted.");
    };
    const onPageHide = () => { if (sessionRef.current) stopAr(); };
    canvas?.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      canvas?.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("pagehide", onPageHide);
      releaseSession();
    };
  }, []);

  function getAudioCtx() {
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }

  function playTone(ctx, startTime, freqStart, freqEnd, duration, volume = 0.22, type = "sine") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  function playRobotSound(name) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime;

    if (name === "Blink") {
      playTone(ctx, t, 980, 720, 0.05, 0.12, "sine");
      return;
    }
    if (name === "Walk") {
      playTone(ctx, t, 280, 420, 0.16, 0.22, "triangle");
      playTone(ctx, t + 0.18, 220, 180, 0.09, 0.2, "sine");
      playTone(ctx, t + 0.36, 260, 200, 0.09, 0.2, "sine");
      playTone(ctx, t + 0.56, 400, 260, 0.16, 0.22, "triangle");
      playTone(ctx, t + 0.80, 240, 190, 0.09, 0.2, "sine");
      playTone(ctx, t + 1.00, 280, 210, 0.09, 0.2, "sine");
      return;
    }
    if (name === "Jump_360") {
      playTone(ctx, t + 0.25, 220, 680, 0.24, 0.28, "sine");
      playTone(ctx, t + 0.52, 520, 780, 0.18, 0.2, "triangle");
      playTone(ctx, t + 0.72, 740, 420, 0.20, 0.2, "triangle");
      playTone(ctx, t + 1.15, 160, 75, 0.14, 0.28, "sine");
      return;
    }
    if (name === "Turn_Body" || name.startsWith("Turn_")) {
      playTone(ctx, t, 260, 380, 0.14, 0.2, "triangle");
      playTone(ctx, t + 0.16, 360, 240, 0.14, 0.18, "sine");
      return;
    }
    if (name === "Bend") {
      playTone(ctx, t, 340, 190, 0.28, 0.22, "sine");
      playTone(ctx, t + 0.65, 190, 340, 0.28, 0.22, "sine");
      return;
    }
    if (name === "Bend_Look") {
      playTone(ctx, t, 340, 190, 0.26, 0.22, "sine");
      playTone(ctx, t + 0.42, 520, 620, 0.09, 0.18, "triangle");
      playTone(ctx, t + 0.72, 620, 480, 0.09, 0.18, "triangle");
      playTone(ctx, t + 1.05, 190, 340, 0.26, 0.22, "sine");
      return;
    }
    if (name === "Eyes_Look") {
      playTone(ctx, t, 660, 780, 0.07, 0.18, "sine");
      playTone(ctx, t + 0.14, 780, 620, 0.07, 0.18, "sine");
      playTone(ctx, t + 0.30, 560, 880, 0.11, 0.18, "triangle");
    }
  }

  function stopCurrentAnimation() {
    currentActionRef.current?.stop();
    currentActionRef.current = null;
    activeAnimNameRef.current = "idle";
    const { eyeL, eyeR, eyeLBase, eyeRBase } = bonesRef.current;
    if (eyeL && eyeLBase) eyeL.position.copy(eyeLBase);
    if (eyeR && eyeRBase) eyeR.position.copy(eyeRBase);
    eyeOffsetRef.current = { x: 0, z: 0 };
  }

  function playAnimation(name, isAuto = false) {
    if (!placedRef.current || !modelReadyRef.current) return;
    const isTurn = Object.hasOwn(TURN_YAWS, name);
    const next = actionsRef.current[name];
    if (!isTurn && !next) return;
    if (isAuto && (activeAnimNameRef.current !== "idle" || isTurningRef.current)) return;
    stopCurrentAnimation();
    if (!isAuto) { try { playRobotSound(name); } catch {} }
    const bot = botRootRef.current;
    if (isTurn) {
      // This asset has no Turn_* clips: rotate its anchor without touching the animated rig.
      const yaw = TURN_YAWS[name];
      const diff = Math.atan2(Math.sin(yaw - bot.rotation.y), Math.cos(yaw - bot.rotation.y));
      targetYawRef.current = bot.rotation.y + diff;
      isTurningRef.current = true;
      manualTurnUntilRef.current = performance.now() + 4500;
    } else {
      // One full-body clip at a time; the GLB's Blink also keys Root/Head.
      isTurningRef.current = false;
      targetYawRef.current = bot.rotation.y;
      next.reset();
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = false;
      next.enabled = true;
      next.setEffectiveWeight(1);
      next.play();
      currentActionRef.current = next;
    }
    activeAnimNameRef.current = name;
    setActiveAnim(name);
  }

  useEffect(() => {
    scaleRef.current = scaleMeters;
    const bot = botRootRef.current;
    if (!bot || !modelReadyRef.current) return;
    const base = bot.userData.baseScale || 1;
    const factor = scaleMeters / DEFAULT_SCALE_METERS;
    bot.scale.setScalar(base * factor);
    shadowPlaneRef.current?.scale.setScalar(factor);
  }, [scaleMeters]);

  async function requestMotionPermissionIfNeeded() {
    if (
      typeof window !== "undefined" &&
      typeof window.DeviceMotionEvent !== "undefined" &&
      typeof window.DeviceMotionEvent.requestPermission === "function"
    ) {
      const result = await window.DeviceMotionEvent.requestPermission();
      if (result !== "granted") {
        throw new Error("Motion sensor permission was denied. Enable Motion & Orientation Access in Settings.");
      }
    }
  }

  async function startAr() {
    if (sessionRef.current) return;
    const session = { objects: [], timeout: null, xr: null, scene: null };
    sessionRef.current = session;
    const alive = () => sessionRef.current === session;
    function fail(message, status = "AR session error.") {
      if (!alive()) return;
      releaseSession();
      clearUi();
      setMode("error");
      setErrorMsg(message);
      setStatus(status);
    }
    try { getAudioCtx(); } catch {} // Audio is optional.
    clearUi();
    setErrorMsg("");
    setMode("starting");
    setStatus("Loading self-hosted 8th Wall SLAM engine…");

    if (typeof window === "undefined" || !window.isSecureContext) {
      fail("Camera and AR require HTTPS. Open codebanas.com/ar over HTTPS.", "Insecure origin blocked.");
      return;
    }

    try {
      await requestMotionPermissionIfNeeded();
    } catch (err) {
      fail(err.message, "Motion permission denied.");
      return;
    }

    if (!alive()) return;
    // 8th Wall's Threejs pipeline expects global THREE
    window.THREE = THREE;

    try {
      await loadScriptOnce("/xr/xr.js");
      const XR8 = await waitForXr8();
      if (!alive()) return;
      session.xr = XR8;
      session.timeout = setTimeout(() => fail("Camera or model did not become ready. Check permissions and your connection, then retry."), 45000);

      XR8.XrController.configure({
        disableWorldTracking: false,
      });

      const raycaster = new THREE.Raycaster();
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const centerNdc = new THREE.Vector2(0, 0);
      const hitPoint = new THREE.Vector3();

      const customModule = {
        name: "vayn-desk-placement",
        onStart: () => {
          if (!alive() || session.scene) return;
          const { scene, camera, renderer } = XR8.Threejs.xrScene();
          session.scene = scene;
          const add = object => { scene.add(object); session.objects.push(object); };
          setMode("slam");
          setStatus("Loading robot model…");
          clockRef.current.start();
          renderer.shadowMap.enabled = true;
          renderer.shadowMap.type = THREE.PCFSoftShadowMap;

          // Room lighting environment for realistic rough plastic shading
          const pmrem = new THREE.PMREMGenerator(renderer);
          const room = new RoomEnvironment();
          try {
            session.environment = pmrem.fromScene(room, 0.04);
            scene.environment = session.environment.texture;
          } catch {
            // Direct and hemisphere lighting remain available on low-memory devices.
          } finally {
            room.dispose?.();
            pmrem.dispose();
          }

          const hemi = new THREE.HemisphereLight(0xfffaf0, 0x262626, 0.9);
          add(hemi);

          const dir = new THREE.DirectionalLight(0xffffff, 1.0);
          dir.position.set(0.6, 1.5, 0.8);
          dir.castShadow = true;
          dir.shadow.mapSize.set(512, 512);
          dir.shadow.radius = 6;
          add(dir);

          // Tiny 16x16 offscreen canvas for lightweight live camera light estimation
          const sampleCanvas = document.createElement("canvas");
          sampleCanvas.width = 16;
          sampleCanvas.height = 16;
          lightEstRef.current.hemi = hemi;
          lightEstRef.current.dir = dir;
          lightEstRef.current.sampleCanvas = sampleCanvas;
          lightEstRef.current.sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });

          // Mint placement reticle on the real-world ground/desk plane
          const reticleGeo = new THREE.RingGeometry(0.055, 0.072, 40);
          reticleGeo.rotateX(-Math.PI / 2);
          const reticleMat = new THREE.MeshBasicMaterial({
            color: 0x99eab2,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
          });
          const reticle = new THREE.Mesh(reticleGeo, reticleMat);
          reticle.visible = false;
          add(reticle);
          reticleRef.current = reticle;

          // Soft circular radial contact shadow (CircleGeometry guarantees zero square edges!)
          const shadowCanvas = document.createElement("canvas");
          shadowCanvas.width = 128;
          shadowCanvas.height = 128;
          const sCtx = shadowCanvas.getContext("2d");
          const grad = sCtx.createRadialGradient(64, 64, 4, 64, 64, 58);
          grad.addColorStop(0.0, "rgba(0, 0, 0, 0.38)");
          grad.addColorStop(0.5, "rgba(0, 0, 0, 0.14)");
          grad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
          sCtx.fillStyle = grad;
          sCtx.fillRect(0, 0, 128, 128);
          const shadowTex = new THREE.CanvasTexture(shadowCanvas);

          const shadowGeo = new THREE.CircleGeometry(0.17, 48);
          shadowGeo.rotateX(-Math.PI / 2);
          const shadowMat = new THREE.MeshBasicMaterial({
            map: shadowTex,
            transparent: true,
            depthWrite: false,
          });
          const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
          shadowPlane.position.y = 0.001;
          shadowPlane.visible = false;
          add(shadowPlane);
          shadowPlaneRef.current = shadowPlane;

          const botAnchor = new THREE.Group();
          botAnchor.visible = false;
          add(botAnchor);
          botRootRef.current = botAnchor;

          xrContextRef.current = { scene, camera, raycaster, groundPlane };

          // Initial camera position hint for 8th Wall SLAM
          camera.position.set(0, 0.45, 0.6);
          XR8.XrController.updateCameraProjectionMatrix({
            origin: camera.position,
            facing: camera.quaternion,
          });

          const loader = new GLTFLoader();
          const dracoLoader = new DRACOLoader();
          dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");
          session.draco = dracoLoader;
          loader.setDRACOLoader(dracoLoader);
          const t0 = performance.now();
          loader.load(
            activeModel.src,
            gltf => {
              const model = gltf.scene;
              if (!alive()) { disposeObject(model); return; }
              dracoLoader.dispose();
              session.draco = null;
              const box = new THREE.Box3().setFromObject(model);
              const size = new THREE.Vector3();
              const center = new THREE.Vector3();
              box.getSize(size);
              box.getCenter(center);

              const maxDim = Math.max(size.x, size.y, size.z);
              if (!Number.isFinite(maxDim) || maxDim <= 0) {
                disposeObject(model);
                fail("Robot model has invalid geometry.");
                return;
              }
              const normalizedScale = DEFAULT_SCALE_METERS / maxDim;
              // Keep the normalized offset outside the animated glTF root.
              const pivot = new THREE.Group();
              pivot.position.set(-center.x, -box.min.y, -center.z);
              pivot.add(model);
              // Shared tiny 128x128 procedural micro-grain texture for realistic molded plastic (zero download cost!)
              const grainCanvas = document.createElement("canvas");
              grainCanvas.width = 128;
              grainCanvas.height = 128;
              const gCtx = grainCanvas.getContext("2d");
              const imgData = gCtx.createImageData(128, 128);
              for (let i = 0; i < imgData.data.length; i += 4) {
                const v = 118 + Math.floor((Math.random() - 0.5) * 34);
                imgData.data[i] = v;
                imgData.data[i + 1] = v;
                imgData.data[i + 2] = v;
                imgData.data[i + 3] = 255;
              }
              gCtx.putImageData(imgData, 0, 0);
              const grainTex = new THREE.CanvasTexture(grainCanvas);
              session.grain = grainTex;
              grainTex.wrapS = THREE.RepeatWrapping;
              grainTex.wrapT = THREE.RepeatWrapping;
              grainTex.repeat.set(3, 3);

              model.traverse(node => {
                if (node.isMesh) {
                  // Hide all belts, straps, buckles, keepers, and rivets (keep fan & backpack)
                  if (
                    node.name.startsWith("Belt_") ||
                    node.name.startsWith("Strap_")
                  ) {
                    node.visible = false;
                    return;
                  }
                  node.castShadow = true;
                  node.receiveShadow = true;
                  const mat = node.material;
                  if (mat && mat.name) {
                    if (mat.name === "Robot_Red" || mat.name === "Robot_DarkCharcoal" || mat.name === "Robot_Strap") {
                      mat.bumpMap = grainTex;
                      mat.bumpScale = 0.0022;
                      mat.envMapIntensity = 0.45;
                    } else if (mat.name === "Robot_EyeGlow") {
                      glowMatsRef.current.eye = mat;
                      glowMatsRef.current.eyeBase = mat.emissiveIntensity;
                    } else if (mat.name === "Robot_VisorBlack") {
                      mat.envMapIntensity = 0.95;
                      mat.emissive = new THREE.Color(0x161b26);
                      mat.emissiveIntensity = 0;
                      glowMatsRef.current.visor = mat;
                    } else if (mat.name === "Robot_MetalGrill") {
                      mat.envMapIntensity = 1.2;
                    }
                    mat.needsUpdate = true;
                  }
                }
              });

              botAnchor.clear();
              botAnchor.add(pivot);
              botAnchor.userData.baseScale = normalizedScale;
              const scaleFactor = scaleRef.current / DEFAULT_SCALE_METERS;
              botAnchor.scale.setScalar(normalizedScale * scaleFactor);
              shadowPlane.scale.setScalar(scaleFactor);

              // Wire up AnimationMixer: Fan_Spin & random Blink loop; all other clips play once smoothly
              const mixer = new THREE.AnimationMixer(model);
              mixerRef.current = mixer;
              const actionMap = {};
              gltf.animations.forEach(clip => {
                actionMap[clip.name] = mixer.clipAction(clip);
              });
              actionsRef.current = actionMap;

              // Cache bones & their exact rest positions for eye tracking
              // Resolve the actual animated parent nodes (the GLB duplicates eye mesh names).
              const eyeTracks = gltf.animations.find(clip => clip.name === "Eyes_Look")?.tracks || [];
              const eyeNode = name => {
                const track = eyeTracks.find(track => track.name.startsWith(name) && track.name.endsWith(".position"));
                return track ? model.getObjectByName(track.name.slice(0, -".position".length)) : null;
              };
              const eyeL = eyeNode("Eye_L");
              const eyeR = eyeNode("Eye_R");
              bonesRef.current = {
                eyeL,
                eyeR,
                eyeLBase: eyeL ? eyeL.position.clone() : null,
                eyeRBase: eyeR ? eyeR.position.clone() : null,
              };

              mixer.addEventListener("finished", e => {
                if (!alive() || e.action !== currentActionRef.current) return;
                stopCurrentAnimation();
                setActiveAnim("idle");
              });

              if (actionMap.Fan_Spin) {
                actionMap.Fan_Spin.setLoop(THREE.LoopRepeat, Infinity);
                actionMap.Fan_Spin.play();
              }

              // Blink only while idle: the asset keys all bones in every clip.
              const scheduleBlink = () => {
                if (!alive()) return;
                blinkTimerRef.current = setTimeout(() => {
                  if (alive() && placedRef.current && activeAnimNameRef.current === "idle" &&
                      !isTurningRef.current && performance.now() > manualTurnUntilRef.current) {
                    playAnimation("Blink", true);
                  }
                  scheduleBlink();
                }, 2500 + Math.random() * 2500);
              };
              scheduleBlink();

              // Random idle behaviors (bend / bend_look / eyes_look) when idle
              const idleChoices = ["Bend", "Bend_Look", "Eyes_Look"].filter(n => actionMap[n]);
              const scheduleIdle = () => {
                if (!alive()) return;
                if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
                idleTimerRef.current = setTimeout(() => {
                  if (
                    placedRef.current &&
                    activeAnimNameRef.current === "idle" &&
                    performance.now() > manualTurnUntilRef.current &&
                    idleChoices.length > 0
                  ) {
                    const pick = idleChoices[Math.floor(Math.random() * idleChoices.length)];
                    playAnimation(pick, true);
                  }
                  scheduleIdle();
                }, 3500 + Math.random() * 2500);
              };
              scheduleIdle();

              clearTimeout(session.timeout);
              modelReadyRef.current = true;
              setModelReady(true);
              setAvailableAnimations(Object.keys(actionMap));
              setLoadMs(Math.round(performance.now() - t0));
              setStatus("Aim down toward the estimated surface, then tap to place.");
            },
            undefined,
            err => {
              if (!alive()) return;
              fail("Robot model or Draco decoder could not load. Check your connection and retry.", "Model load failed.");
              console.error("[WebAR] GLB load error:", err);
            },
          );
        },
        onUpdate: () => {
          if (!alive()) return;
          const delta = Math.min(clockRef.current.getDelta(), 0.05);
          if (mixerRef.current) {
            mixerRef.current.update(delta);
          }

          // Sample live camera feed every 500ms to match ambient room brightness & tint
          const est = lightEstRef.current;
          const nowMs = performance.now();
          if (est.hemi && est.dir && est.sampleCtx && canvasRef.current) {
            if (nowMs - est.lastSample > 500) {
              est.lastSample = nowMs;
              try {
                est.sampleCtx.drawImage(canvasRef.current, 0, 0, 16, 16);
                const data = est.sampleCtx.getImageData(0, 0, 16, 16).data;
                let r = 0, g = 0, b = 0, alpha = 0;
                const count = 16 * 16;
                for (let i = 0; i < data.length; i += 4) {
                  r += data[i];
                  g += data[i + 1];
                  b += data[i + 2];
                  alpha += data[i + 3];
                }
                r /= count * 255;
                g /= count * 255;
                b /= count * 255;
                const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                // WebGL drawing buffers can be cleared before readback. Ignore empty frames.
                if (alpha === 0 || luma < 0.004) throw new Error("Empty camera sample");
                est.luma = luma;
                // Blend tint gently toward white so robot red stays accurate
                est.targetColor.setRGB(
                  THREE.MathUtils.lerp(1.0, r / Math.max(luma, 0.15), 0.38),
                  THREE.MathUtils.lerp(1.0, g / Math.max(luma, 0.15), 0.38),
                  THREE.MathUtils.lerp(1.0, b / Math.max(luma, 0.15), 0.38),
                );
                est.targetHemiIntensity = THREE.MathUtils.clamp(0.45 + luma * 1.15, 0.45, 1.45);
                est.targetDirIntensity = THREE.MathUtils.clamp(0.4 + luma * 1.25, 0.4, 1.65);
              } catch {
                // Ignore transient frame read errors
              }
            }
            const lerpT = Math.min(delta * 2.5, 0.15);
            est.hemi.color.lerp(est.targetColor, lerpT);
            est.hemi.intensity = THREE.MathUtils.lerp(est.hemi.intensity, est.targetHemiIntensity, lerpT);
            est.dir.intensity = THREE.MathUtils.lerp(est.dir.intensity, est.targetDirIntensity, lerpT);

            // Calm phone-screen glow when room gets dark
            const targetGlow = THREE.MathUtils.clamp((0.24 - est.luma) / 0.16, 0, 1);
            glowAmountRef.current = THREE.MathUtils.lerp(glowAmountRef.current, targetGlow, lerpT);
            const gAmt = glowAmountRef.current;
            const gm = glowMatsRef.current;
            if (gm.visor) gm.visor.emissiveIntensity = gAmt * 0.28;
            if (gm.eye) gm.eye.emissiveIntensity = Math.max(1, gm.eyeBase || 1) + gAmt * 0.85;
          }
          const ctx = xrContextRef.current;
          const bot = botRootRef.current;
          if (ctx && bot && placedRef.current) {
            // Use time-based shortest-path rotation. Never change the world anchor during a turn.
            const yawDiff = targetYawRef.current - bot.rotation.y;
            if (isTurningRef.current) {
              const step = THREE.MathUtils.clamp(yawDiff, -delta * 3, delta * 3);
              bot.rotation.y += step;
              if (Math.abs(yawDiff) < 0.015 || Math.abs(step) >= Math.abs(yawDiff)) {
                bot.rotation.y = targetYawRef.current;
                isTurningRef.current = false;
                activeAnimNameRef.current = "idle";
                setActiveAnim("idle");
              }
            }
            if (activeAnimNameRef.current === "idle" && !isTurningRef.current &&
                nowMs > manualTurnUntilRef.current) {
            // Eye tracking only in idle mode (never during a turn or animation).
            const { eyeL, eyeR, eyeLBase, eyeRBase } = bonesRef.current;
            const localCam = tmpVecRef.current.copy(ctx.camera.position);
            bot.updateMatrixWorld(true);
            tmpInvMatRef.current.copy(bot.matrixWorld).invert();
            localCam.applyMatrix4(tmpInvMatRef.current);

            const yawAngle = Math.atan2(localCam.x, localCam.z);
            const targetX = THREE.MathUtils.clamp(yawAngle * 0.14, -0.075, 0.075);

            eyeOffsetRef.current.x = THREE.MathUtils.lerp(eyeOffsetRef.current.x, targetX, delta * 6);

            // In idle mode, eyes gently track the phone camera (no fighting bone turns!)
            if (eyeL && eyeR && eyeLBase && eyeRBase) {
              eyeL.position.x = eyeLBase.x + eyeOffsetRef.current.x;
              eyeR.position.x = eyeRBase.x + eyeOffsetRef.current.x;
            }
            }
          }
          const reticle = reticleRef.current;
          if (!ctx || !reticle) return;

          if (!placedRef.current && modelReadyRef.current) {
            ctx.raycaster.setFromCamera(centerNdc, ctx.camera);
            const hit = ctx.raycaster.ray.intersectPlane(ctx.groundPlane, hitPoint);
            const dist = hit ? hitPoint.distanceTo(ctx.camera.position) : Infinity;
            const valid = !!hit && dist >= 0.15 && dist <= 2.5;
            if (valid) reticle.position.set(hitPoint.x, 0.002, hitPoint.z);
            reticle.visible = valid;
            if (valid !== placementValidRef.current) {
              placementValidRef.current = valid;
              setStatus(valid ? "Tap the reticle to place the robot." : "Aim down toward a nearby surface.");
            }
          }
        },
        onException: err => {
          // Avoid stopping the engine re-entrantly during its pipeline callback.
          queueMicrotask(() => fail(err?.message || "SLAM camera session encountered an error."));
        },
      };

      XR8.clearCameraPipelineModules();
      XR8.addCameraPipelineModules([
        XR8.GlTextureRenderer.pipelineModule(),
        XR8.Threejs.pipelineModule(),
        XR8.XrController.pipelineModule(),
        XR8.FullWindowCanvas.pipelineModule(),
        customModule,
      ]);

      setStatus("Starting 6DoF camera tracking…");

      await XR8.run({
        canvas: canvasRef.current,
        allowedDevices: XR8.XrConfig.device().ANY,
      });
    } catch (err) {
      fail(err?.message || "Unable to start 8th Wall SLAM engine.", "SLAM startup failed.");
    }
  }

  function handleCanvasClick(event) {
    if (mode !== "slam" || placedRef.current || !modelReadyRef.current) return;
    const ctx = xrContextRef.current;
    const bot = botRootRef.current;
    const shadow = shadowPlaneRef.current;
    const reticle = reticleRef.current;
    if (!ctx || !bot || !shadow || !reticle) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const target = new THREE.Vector3();
    const ndc = new THREE.Vector2(
      (event.clientX - rect.left) / rect.width * 2 - 1,
      -(event.clientY - rect.top) / rect.height * 2 + 1,
    );
    ctx.raycaster.setFromCamera(ndc, ctx.camera);
    const hit = ctx.raycaster.ray.intersectPlane(ctx.groundPlane, target);
    const dist = hit ? target.distanceTo(ctx.camera.position) : Infinity;
    if (!hit || dist < 0.15 || dist > 2.5) {
      setStatus("No nearby surface at that point. Aim down and tap again.");
      return;
    }
    bot.position.copy(target);
    shadow.position.set(target.x, target.y + 0.001, target.z);
    bot.visible = true;
    shadow.visible = true;
    reticle.visible = false;
    placedRef.current = true;
    setPlaced(true);
    setStatus("Robot anchored. Use Reset to place somewhere else.");
  }

  function resetPlacement() {
    placedRef.current = false;
    setPlaced(false);
    stopCurrentAnimation();
    setActiveAnim("idle");
    targetYawRef.current = 0;
    isTurningRef.current = false;
    manualTurnUntilRef.current = 0;
    placementValidRef.current = false;
    scaleRef.current = DEFAULT_SCALE_METERS;
    setScaleMeters(DEFAULT_SCALE_METERS);
    const bot = botRootRef.current;
    if (bot) {
      bot.visible = false;
      bot.rotation.set(0, 0, 0);
      bot.scale.setScalar(bot.userData.baseScale || 1);
    }
    if (shadowPlaneRef.current) {
      shadowPlaneRef.current.visible = false;
      shadowPlaneRef.current.scale.setScalar(1);
    }
    if (reticleRef.current) reticleRef.current.visible = false;
    setStatus("Placement reset. Aim down and tap to place.");
  }

  return (
    <main className={styles.shell}>
      <canvas ref={canvasRef} className={styles.arCanvas} onClick={handleCanvasClick} />


      <div className={styles.hud}>
        <header className={styles.topBar}>
          <div className={styles.statusPanel}>
            <p className={styles.eyebrow}>Vayn WebAR · 8th Wall SLAM</p>
            <p className={styles.statusText} role="status">{status}</p>
            <p className={styles.metaText}>
              {activeModel.src.replace("/cli/", "")}
              {loadMs !== null ? ` · ${loadMs} ms` : ""}
              {` · ${scaleMeters.toFixed(2)}m`}
            </p>
          </div>
          <div className={styles.badge}>
            <span className={styles.dot} aria-hidden="true" />
            <span>{mode === "slam" ? "6DoF SLAM" : mode === "starting" ? "Starting" : mode === "error" ? "Error" : "Ready"}</span>
          </div>
        </header>

        {mode !== "slam" && (
          <section className={styles.centerCard} aria-label="Start AR">
            <h1 className={styles.title}>AR Robot</h1>
            <p className={styles.body}>
              Use your camera to place the robot on the estimated horizontal plane. Move slowly in a well-lit area for better tracking.
            </p>
            {errorMsg && <div className={styles.errorBox} role="alert">{errorMsg}</div>}
            <button type="button" className={styles.primaryButton} onClick={startAr} disabled={mode === "starting"}>
              {mode === "starting" ? "Loading SLAM…" : mode === "error" ? "Retry AR" : "Start AR"}
            </button>
            {mode === "starting" && <button type="button" className={styles.secondaryButton} onClick={stopAr}>Cancel</button>}
          </section>
        )}

        {mode === "slam" && (
          <footer className={styles.bottomBar}>
            {errorMsg && <div className={styles.errorBox} role="alert">{errorMsg}</div>}
            <div className={styles.animRow} role="group" aria-label="Robot animations">
              {ANIMATION_BUTTONS.map(btn => (
                <button
                  key={btn.name}
                  type="button"
                  className={styles.animChip}
                  data-active={activeAnim === btn.name}
                  aria-pressed={activeAnim === btn.name}
                  disabled={!placed || !modelReady || (!Object.hasOwn(TURN_YAWS, btn.name) && !availableAnimations.includes(btn.name))}
                  onClick={() => playAnimation(btn.name)}
                >
                  {btn.label}
                </button>
              ))}
            </div>
            <div className={styles.controlRow}>
              <label className={styles.sliderLabel} htmlFor="ar-scale">
                Scale ({scaleMeters.toFixed(2)}m)
              </label>
              <input
                id="ar-scale"
                className={styles.slider}
                type="range"
                min="0.08"
                max="0.30"
                step="0.01"
                value={scaleMeters}
                disabled={!modelReady}
                onChange={event => setScaleMeters(Number(event.target.value))}
              />
              <button type="button" className={styles.secondaryButton} onClick={resetPlacement} disabled={!placed}>
                Reset
              </button>
              <button type="button" className={styles.secondaryButton} onClick={stopAr}>
                Stop
              </button>
            </div>
          </footer>
        )}
      </div>
    </main>
  );
}

