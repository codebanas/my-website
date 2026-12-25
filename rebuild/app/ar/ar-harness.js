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
  { name: "Turn_Left", label: "Left" },
  { name: "Turn_Right", label: "Right" },
  { name: "Turn_Back", label: "Back" },
  { name: "Turn_Front", label: "Front" },
  { name: "Bend", label: "Bend" },
  { name: "Bend_Look", label: "Bend Look" },
  { name: "Eyes_Look", label: "Eyes Look" },
  { name: "Blink", label: "Blink" },
];

const DEFAULT_SCALE_METERS = 0.15;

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
  const blinkTimerRef = useRef(null);

  const [mode, setMode] = useState("idle"); // idle | starting | slam | error
  const [status, setStatus] = useState("Ready to scan a desk or tabletop.");
  const [errorMsg, setErrorMsg] = useState("");
  const [scaleMeters, setScaleMeters] = useState(DEFAULT_SCALE_METERS);
  const [loadMs, setLoadMs] = useState(null);
  const [placed, setPlaced] = useState(false);
  const [activeAnim, setActiveAnim] = useState("Walk");

  const activeModel = MODEL;

  useEffect(() => {
    return () => {
      if (blinkTimerRef.current) clearInterval(blinkTimerRef.current);
      try {
        window.XR8?.stop?.();
        window.XR8?.clearCameraPipelineModules?.();
      } catch {
        // Ignore teardown errors
      }
    };
  }, []);

  function playAnimation(name) {
    const actions = actionsRef.current;
    const next = actions[name];
    if (!next) return;

    if (name === "Blink") {
      next.reset();
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = false;
      next.play();
      return;
    }

    const prev = currentActionRef.current;
    if (prev && prev !== next) {
      prev.fadeOut(0.2);
    }
    next.reset();
    const isOneShot = name.startsWith("Turn_") && name !== "Turn_Body";
    next.setLoop(isOneShot ? THREE.LoopOnce : THREE.LoopRepeat, isOneShot ? 1 : Infinity);
    next.clampWhenFinished = isOneShot;
    next.fadeIn(0.2).play();
    currentActionRef.current = next;
    setActiveAnim(name);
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

          // Soft contact shadow plane beneath the bot's feet
          const shadowGeo = new THREE.PlaneGeometry(0.36, 0.36);
          shadowGeo.rotateX(-Math.PI / 2);
          const shadowMat = new THREE.ShadowMaterial({ opacity: 0.45 });
          const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
          shadowPlane.receiveShadow = true;
          shadowPlane.position.y = -0.001;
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
              model.traverse(node => {
                if (node.isMesh) {
                  node.castShadow = true;
                  node.receiveShadow = true;
                }
              });

              botAnchor.clear();
              botAnchor.add(model);
              botAnchor.userData.baseScale = normalizedScale;
              botAnchor.scale.setScalar(normalizedScale);

              // Wire up AnimationMixer with Fan_Spin always running + automatic Blink
              const mixer = new THREE.AnimationMixer(model);
              mixerRef.current = mixer;
              const actionMap = {};
              gltf.animations.forEach(clip => {
                actionMap[clip.name] = mixer.clipAction(clip);
              });
              actionsRef.current = actionMap;

              if (actionMap.Fan_Spin) {
                actionMap.Fan_Spin.setLoop(THREE.LoopRepeat, Infinity);
                actionMap.Fan_Spin.play();
              }
              if (actionMap.Walk) {
                actionMap.Walk.setLoop(THREE.LoopRepeat, Infinity);
                actionMap.Walk.play();
                currentActionRef.current = actionMap.Walk;
                setActiveAnim("Walk");
              }
              if (blinkTimerRef.current) clearInterval(blinkTimerRef.current);
              if (actionMap.Blink) {
                blinkTimerRef.current = setInterval(() => {
                  const b = actionsRef.current.Blink;
                  if (b) {
                    b.reset();
                    b.setLoop(THREE.LoopOnce, 1);
                    b.play();
                  }
                }, 3200);
              }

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
          const delta = clockRef.current.getDelta();
          if (mixerRef.current) {
            mixerRef.current.update(delta);
          }
          const ctx = xrContextRef.current;
          const reticle = reticleRef.current;
          const bot = botRootRef.current;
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
