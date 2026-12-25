"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import styles from "./ar.module.css";

const MODEL = { id: "ar-robot", label: "AR Robot", src: "/cli/ar-robot.glb" };

const ANIMATION_BUTTONS = [
  { name: "Walk", label: "Walk" },
  { name: "Jump_360", label: "Jump 360" },
  { name: "Turn_Body", label: "Waddle" },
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

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("data-preload-chunks", "slam");
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

function waitForXr8(timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    if (window.XR8 && window.XR8.Threejs && window.XR8.XrController) {
      resolve(window.XR8);
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      window.removeEventListener("xrloaded", finish);
      resolve(window.XR8);
    };
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      window.removeEventListener("xrloaded", finish);
      if (window.XR8) resolve(window.XR8);
      else reject(new Error("8th Wall XR8 engine timed out while initializing."));
    }, timeoutMs);
    window.addEventListener("xrloaded", finish, { once: true });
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
  const lastTurnRef = useRef(0);
  const eyeOffsetRef = useRef({ x: 0, z: 0 });
  const manualTurnUntilRef = useRef(0);
  const targetYawRef = useRef(0);
  const isTurningRef = useRef(false);
  const tmpVecRef = useRef(new THREE.Vector3());
  const tmpInvMatRef = useRef(new THREE.Matrix4());
  const lastPlacedPosRef = useRef(new THREE.Vector3());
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
  const [activeAnim, setActiveAnim] = useState("idle");

  const activeModel = MODEL;

  useEffect(() => {
    return () => {
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      try {
        window.XR8?.stop?.();
        window.XR8?.clearCameraPipelineModules?.();
      } catch {
        // Ignore teardown errors
      }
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

  function playAnimation(name, isAuto = false) {
    const actions = actionsRef.current;
    const next = actions[name];
    if (!next) return;

    playRobotSound(name);

    if (name === "Blink") {
      next.reset();
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = false;
      next.fadeIn(0.05).play();
      return;
    }

    // Smoothly rotate bot.rotation.y toward target (viewer's Left/Right!) AND play the Blender waddle feet clip
    if (name === "Turn_Right" || name === "Turn_Left" || name === "Turn_Back" || name === "Turn_Front" || name === "Turn_Body") {
      if (name === "Turn_Right") targetYawRef.current = -Math.PI * 0.5;      // viewer's Left
      else if (name === "Turn_Left") targetYawRef.current = Math.PI * 0.5;  // viewer's Right
      else if (name === "Turn_Back") targetYawRef.current = Math.PI;
      else if (name === "Turn_Front") targetYawRef.current = 0;

      // Play the Blender Turn_Body waddle animation cleanly (feet waddle!)
      const waddleClip = actionsRef.current.Turn_Body;
      if (waddleClip) {
        const prev = currentActionRef.current;
        waddleClip.reset();
        waddleClip.setLoop(THREE.LoopOnce, 1);
        waddleClip.clampWhenFinished = false;
        waddleClip.enabled = true;
        if (prev && prev !== waddleClip) {
          waddleClip.crossFadeFrom(prev, 0.35, false);
        } else {
          waddleClip.fadeIn(0.25);
        }
        waddleClip.play();
        currentActionRef.current = waddleClip;
      }

      isTurningRef.current = true;
      manualTurnUntilRef.current = performance.now() + 4500;
      activeAnimNameRef.current = name;
      if (!isAuto) setActiveAnim(name);
      return;
    }

    const prev = currentActionRef.current;
    next.reset();
    next.setLoop(THREE.LoopOnce, 1);
    next.clampWhenFinished = true;
    next.enabled = true;
    if (prev && prev !== next) {
      next.crossFadeFrom(prev, 0.45, false);
    } else {
      next.fadeIn(0.35);
    }
    next.play();
    currentActionRef.current = next;
    activeAnimNameRef.current = name;
    if (!isAuto && name.startsWith("Turn_")) {
      // Hold manual turn direction without eye-tracking/idle animations fighting it
      manualTurnUntilRef.current = performance.now() + 4500;
    }
    if (!isAuto) setActiveAnim(name);
  }

  useEffect(() => {
    const bot = botRootRef.current;
    if (!bot) return;
    const base = bot.userData.baseScale || 1;
    const factor = scaleMeters / DEFAULT_SCALE_METERS;
    bot.scale.setScalar(base * factor);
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
    getAudioCtx(); // Unlock Web Audio immediately on user gesture
    setErrorMsg("");
    setMode("starting");
    setStatus("Loading self-hosted 8th Wall SLAM engine…");

    if (typeof window === "undefined" || !window.isSecureContext) {
      setMode("error");
      setErrorMsg("Camera and AR require HTTPS. Open codebanas.com/ar over HTTPS.");
      setStatus("Insecure origin blocked.");
      return;
    }

    try {
      await requestMotionPermissionIfNeeded();
    } catch (err) {
      setMode("error");
      setErrorMsg(err.message);
      setStatus("Motion permission denied.");
      return;
    }

    // 8th Wall's Threejs pipeline expects global THREE
    window.THREE = THREE;

    try {
      await loadScriptOnce("/xr/xr.js");
      const XR8 = await waitForXr8();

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
          const { scene, camera, renderer } = XR8.Threejs.xrScene();
          renderer.shadowMap.enabled = true;
          renderer.shadowMap.type = THREE.PCFSoftShadowMap;

          // Room lighting environment for realistic rough plastic shading
          const pmrem = new THREE.PMREMGenerator(renderer);
          scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
          pmrem.dispose();

          const hemi = new THREE.HemisphereLight(0xfffaf0, 0x262626, 0.9);
          scene.add(hemi);

          const dir = new THREE.DirectionalLight(0xffffff, 1.0);
          dir.position.set(0.6, 1.5, 0.8);
          dir.castShadow = true;
          dir.shadow.mapSize.set(512, 512);
          dir.shadow.radius = 6;
          scene.add(dir);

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
          scene.add(reticle);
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
          scene.add(shadowPlane);
          shadowPlaneRef.current = shadowPlane;

          const botAnchor = new THREE.Group();
          botAnchor.visible = false;
          scene.add(botAnchor);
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
          loader.setDRACOLoader(dracoLoader);
          const t0 = performance.now();
          loader.load(
            activeModel.src,
            gltf => {
              const model = gltf.scene;
              const box = new THREE.Box3().setFromObject(model);
              const size = new THREE.Vector3();
              const center = new THREE.Vector3();
              box.getSize(size);
              box.getCenter(center);

              const maxDim = Math.max(size.x, size.y, size.z) || 1;
              const normalizedScale = DEFAULT_SCALE_METERS / maxDim;
              model.position.sub(center);
              model.position.y += size.y / 2;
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
              botAnchor.add(model);
              botAnchor.userData.baseScale = normalizedScale;
              botAnchor.scale.setScalar(normalizedScale);

              // Wire up AnimationMixer: Fan_Spin & random Blink loop; all other clips play once smoothly
              const mixer = new THREE.AnimationMixer(model);
              mixerRef.current = mixer;
              const actionMap = {};
              gltf.animations.forEach(clip => {
                actionMap[clip.name] = mixer.clipAction(clip);
              });
              actionsRef.current = actionMap;

              // Cache bones & their exact rest positions for eye tracking
              const eyeL = model.getObjectByName("Eye_L") || null;
              const eyeR = model.getObjectByName("Eye_R") || null;
              bonesRef.current = {
                eyeL,
                eyeR,
                eyeLBase: eyeL ? eyeL.position.clone() : null,
                eyeRBase: eyeR ? eyeR.position.clone() : null,
              };

              mixer.addEventListener("finished", e => {
                if (e.action === actionMap.Blink || e.action === actionMap.Fan_Spin) return;
                activeAnimNameRef.current = "idle";
                setActiveAnim("idle");
              });

              if (actionMap.Fan_Spin) {
                actionMap.Fan_Spin.setLoop(THREE.LoopRepeat, Infinity);
                actionMap.Fan_Spin.play();
              }

              // Random Blink loop (every 2.5s - 5s)
              const scheduleBlink = () => {
                if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
                blinkTimerRef.current = setTimeout(() => {
                  const b = actionsRef.current.Blink;
                  if (b) {
                    b.reset();
                    b.setLoop(THREE.LoopOnce, 1);
                    b.clampWhenFinished = false;
                    b.play();
                  }
                  scheduleBlink();
                }, 2500 + Math.random() * 2500);
              };
              scheduleBlink();

              // Random idle behaviors (bend / bend_look / eyes_look) when idle
              const idleChoices = ["Bend", "Bend_Look", "Eyes_Look"].filter(n => actionMap[n]);
              const scheduleIdle = () => {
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

              setLoadMs(Math.round(performance.now() - t0));
              setStatus("Move phone over your desk, then tap to anchor the robot.");
            },
            undefined,
            err => {
              setErrorMsg(`Failed to load ${activeModel.src}.`);
              console.error("[WebAR] GLB load error:", err);
            },
          );
        },
        onUpdate: () => {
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
                let r = 0, g = 0, b = 0;
                const count = 16 * 16;
                for (let i = 0; i < data.length; i += 4) {
                  r += data[i];
                  g += data[i + 1];
                  b += data[i + 2];
                }
                r /= count * 255;
                g /= count * 255;
                b /= count * 255;
                const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                est.luma = luma;
                // Blend tint gently toward white so robot red stays accurate
                est.targetColor.setRGB(
                  THREE.MathUtils.lerp(1.0, r / Math.max(luma, 0.15), 0.38),
                  THREE.MathUtils.lerp(1.0, g / Math.max(luma, 0.15), 0.38),
                  THREE.MathUtils.lerp(1.0, b / Math.max(luma, 0.15), 0.38),
                );
                est.targetHemiIntensity = THREE.MathUtils.clamp(0.12 + luma * 1.45, 0.12, 1.45);
                est.targetDirIntensity = THREE.MathUtils.clamp(0.15 + luma * 1.55, 0.15, 1.65);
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
            if (gm.eye) gm.eye.emissiveIntensity = 1.0 + gAmt * 0.85;
          }
          const ctx = xrContextRef.current;
          const bot = botRootRef.current;
          if (ctx && bot && placedRef.current) {
            // In idle mode after manual turn hold expires, smoothly waddle back to front (0°)
            if (activeAnimNameRef.current === "idle" && nowMs > manualTurnUntilRef.current && Math.abs(targetYawRef.current) > 0.01) {
              targetYawRef.current = 0;
            }
            // Smooth web-driven penguin waddle turning on bot.rotation.y
            const yawDiff = targetYawRef.current - bot.rotation.y;
            if (Math.abs(yawDiff) > 0.015) {
              const step = THREE.MathUtils.clamp(yawDiff * delta * 2.5, -0.045, 0.045);
              bot.rotation.y += step;
              const tW = nowMs * 0.013;
              const waddleAmt = THREE.MathUtils.clamp(Math.abs(yawDiff) / 0.5, 0, 1);
              bot.rotation.z = THREE.MathUtils.lerp(bot.rotation.z, Math.sin(tW) * 0.095 * waddleAmt, delta * 6);
            } else {
              bot.rotation.y = targetYawRef.current;
              bot.rotation.z = THREE.MathUtils.lerp(bot.rotation.z, 0, delta * 6);
              if (isTurningRef.current) {
                isTurningRef.current = false;
                activeAnimNameRef.current = "idle";
                setActiveAnim("idle");
              }
            }
            if (est.luma < 0.14) {
              // Dark room: hold remembered surface position so SLAM noise doesn't drift him
              bot.position.copy(lastPlacedPosRef.current);
              bot.rotation.z = THREE.MathUtils.lerp(bot.rotation.z, 0, delta * 6);
            } else if (activeAnimNameRef.current === "idle" && performance.now() > manualTurnUntilRef.current) {
            // Eye tracking & smooth return toward phone ONLY in idle mode (never during manual turns or jumps)
            const { eyeL, eyeR, eyeLBase, eyeRBase } = bonesRef.current;
            const localCam = tmpVecRef.current.copy(ctx.camera.position);
            tmpInvMatRef.current.copy(bot.matrixWorld).invert();
            localCam.applyMatrix4(tmpInvMatRef.current);

            const yawAngle = Math.atan2(localCam.x, localCam.z);
            const targetX = THREE.MathUtils.clamp(yawAngle * 0.14, -0.075, 0.075);
            const targetZ = THREE.MathUtils.clamp((localCam.y - 0.8) * 0.05, -0.05, 0.05);

            eyeOffsetRef.current.x = THREE.MathUtils.lerp(eyeOffsetRef.current.x, targetX, delta * 6);
            eyeOffsetRef.current.z = THREE.MathUtils.lerp(eyeOffsetRef.current.z, targetZ, delta * 6);

            // In idle mode, eyes gently track the phone camera (no fighting bone turns!)
            if (eyeL && eyeR && eyeLBase && eyeRBase) {
              eyeL.position.x = eyeLBase.x + eyeOffsetRef.current.x;
              eyeR.position.x = eyeRBase.x + eyeOffsetRef.current.x;
            }
            // Keep bot root rock completely settled (all waddle comes cleanly from Blender bone clips)
            bot.rotation.z = THREE.MathUtils.lerp(bot.rotation.z, 0, delta * 6);
            }
          }
          const reticle = reticleRef.current;
          if (!ctx || !reticle) return;

          if (!placedRef.current) {
            ctx.raycaster.setFromCamera(centerNdc, ctx.camera);
            const hit = ctx.raycaster.ray.intersectPlane(ctx.groundPlane, hitPoint);
            const dist = hit ? hitPoint.distanceTo(ctx.camera.position) : Infinity;
            if (hit && dist >= 0.15 && dist <= 2.5) {
              reticle.position.set(hitPoint.x, 0, hitPoint.z);
            } else {
              ctx.raycaster.ray.at(0.55, hitPoint);
              reticle.position.set(hitPoint.x, 0, hitPoint.z);
            }
            reticle.visible = false;
          }
        },
        onException: err => {
          setMode("error");
          setErrorMsg(err?.message || "SLAM camera session encountered an error.");
          setStatus("AR session error.");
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

      setMode("slam");
      setStatus("Starting 6DoF camera tracking…");

      XR8.run({
        canvas: canvasRef.current,
        allowedDevices: XR8.XrConfig.device().ANY,
      });
    } catch (err) {
      setMode("error");
      setErrorMsg(err?.message || "Unable to start 8th Wall SLAM engine.");
      setStatus("SLAM startup failed.");
    }
  }

  function handleCanvasClick(event) {
    if (mode !== "slam" || placedRef.current) return;
    const ctx = xrContextRef.current;
    const bot = botRootRef.current;
    const shadow = shadowPlaneRef.current;
    const reticle = reticleRef.current;
    if (!ctx || !bot || !shadow || !reticle) return;

    const target = new THREE.Vector3();
    const ndc = new THREE.Vector2(
      (event.clientX / window.innerWidth) * 2 - 1,
      -(event.clientY / window.innerHeight) * 2 + 1,
    );
    ctx.raycaster.setFromCamera(ndc, ctx.camera);
    const hit = ctx.raycaster.ray.intersectPlane(ctx.groundPlane, target);
    const dist = hit ? target.distanceTo(ctx.camera.position) : Infinity;
    if (!hit || dist < 0.15 || dist > 2.5) {
      ctx.raycaster.ray.at(0.55, target);
    }

    bot.position.copy(target);
    lastPlacedPosRef.current.copy(target);
    shadow.position.set(target.x, target.y - 0.001, target.z);
    bot.visible = true;
    shadow.visible = true;
    reticle.visible = false;
    placedRef.current = true;
    setPlaced(true);
    setStatus("Bot locked in place. Use Reset to place somewhere else.");
  }

  function resetPlacement() {
    placedRef.current = false;
    setPlaced(false);
    setScaleMeters(DEFAULT_SCALE_METERS);
    if (botRootRef.current) botRootRef.current.visible = false;
    if (shadowPlaneRef.current) shadowPlaneRef.current.visible = false;
    if (reticleRef.current) reticleRef.current.visible = false;
    setStatus("Placement reset. Aim at desk and tap to anchor Vayn.");
  }

  return (
    <main className={styles.shell}>
      <canvas ref={canvasRef} className={styles.arCanvas} onClick={handleCanvasClick} />
      {mode === "slam" && !placed && <div className={styles.centerReticle} aria-hidden="true" />}

      <div className={styles.hud}>
        <header className={styles.topBar}>
          <div className={styles.statusPanel}>
            <p className={styles.eyebrow}>Vayn WebAR · 8th Wall SLAM</p>
            <p className={styles.statusText}>{status}</p>
            <p className={styles.metaText}>
              {activeModel.src.replace("/cli/", "")}
              {loadMs !== null ? ` · ${loadMs} ms` : ""}
              {` · ${scaleMeters.toFixed(2)}m`}
            </p>
          </div>
          <div className={styles.badge}>
            <span className={styles.dot} aria-hidden="true" />
            <span>{mode === "slam" ? "6DoF SLAM" : "Ready"}</span>
          </div>
        </header>

        {mode !== "slam" && (
          <section className={styles.centerCard} aria-label="Start AR">
            <h1 className={styles.title}>AR Robot</h1>
            <p className={styles.body}>
              Powered by self-hosted 8th Wall Open Source 6DoF SLAM. Scan your desk or tabletop and tap to place the robot with room lighting.
            </p>
            {errorMsg && <div className={styles.errorBox} role="alert">{errorMsg}</div>}
            <button type="button" className={styles.primaryButton} onClick={startAr} disabled={mode === "starting"}>
              {mode === "starting" ? "Loading SLAM…" : "Start AR"}
            </button>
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
                  data-active={btn.name !== "Blink" && activeAnim === btn.name}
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
                onChange={event => setScaleMeters(Number(event.target.value))}
              />
              <button type="button" className={styles.secondaryButton} onClick={resetPlacement}>
                {placed ? "Reset" : "Recenter"}
              </button>
            </div>
          </footer>
        )}
      </div>
    </main>
  );
}
