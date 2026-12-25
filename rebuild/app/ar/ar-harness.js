"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import styles from "./ar.module.css";

const MODELS = [
  { id: "eight-arm", label: "Eight-arm", src: "/cli/vayn-eight-arm.glb" },
  { id: "radial", label: "Radial", src: "/cli/vayn-radial.glb" },
  { id: "spherical", label: "Spherical", src: "/cli/vayn-spherical.glb" },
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

  const [mode, setMode] = useState("idle"); // idle | starting | slam | error
  const [status, setStatus] = useState("Ready to scan a desk or tabletop.");
  const [errorMsg, setErrorMsg] = useState("");
  const [modelId, setModelId] = useState(MODELS[0].id);
  const [scaleMeters, setScaleMeters] = useState(DEFAULT_SCALE_METERS);
  const [loadMs, setLoadMs] = useState(null);
  const [placed, setPlaced] = useState(false);

  const activeModel = MODELS.find(m => m.id === modelId) ?? MODELS[0];

  useEffect(() => {
    return () => {
      try {
        window.XR8?.stop?.();
        window.XR8?.clearCameraPipelineModules?.();
      } catch {
        // Ignore teardown errors
      }
    };
  }, []);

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
        onStart: ({ canvasWidth, canvasHeight }) => {
          const { scene, camera, renderer } = XR8.Threejs.xrScene();
          renderer.shadowMap.enabled = true;
          renderer.shadowMap.type = THREE.PCFSoftShadowMap;
          renderer.setSize(canvasWidth, canvasHeight, false);

          const hemi = new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 1.35);
          scene.add(hemi);

          const dir = new THREE.DirectionalLight(0xffffff, 1.4);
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
              setLoadMs(Math.round(performance.now() - t0));
              setStatus("Move phone over your desk, then tap to anchor Vayn.");
            },
            undefined,
            err => {
              setErrorMsg(`Failed to load ${activeModel.src}.`);
              console.error("[WebAR] GLB load error:", err);
            },
          );
        },
        onUpdate: () => {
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
          } else if (bot?.visible) {
            bot.rotation.y += 0.008;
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
        customModule,
      ]);

      setMode("slam");
      setStatus("Starting 6DoF camera tracking…");

      const canvas = canvasRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);

      XR8.run({
        canvas,
        allowedDevices: XR8.XrConfig.device().ANY,
      });
    } catch (err) {
      setMode("error");
      setErrorMsg(err?.message || "Unable to start 8th Wall SLAM engine.");
      setStatus("SLAM startup failed.");
    }
  }

  function handleCanvasClick(event) {
    if (mode !== "slam") return;
    const ctx = xrContextRef.current;
    const bot = botRootRef.current;
    const shadow = shadowPlaneRef.current;
    const reticle = reticleRef.current;
    if (!ctx || !bot || !shadow || !reticle) return;

    const target = new THREE.Vector3();
    if (!placedRef.current) {
      target.copy(reticle.position);
    } else {
      const ndc = new THREE.Vector2(
        (event.clientX / window.innerWidth) * 2 - 1,
        -(event.clientY / window.innerHeight) * 2 + 1,
      );
      ctx.raycaster.setFromCamera(ndc, ctx.camera);
      if (!ctx.raycaster.ray.intersectPlane(ctx.groundPlane, target)) return;
    }

    bot.position.set(target.x, 0, target.z);
    shadow.position.set(target.x, -0.001, target.z);
    bot.visible = true;
    shadow.visible = true;
    reticle.visible = false;
    placedRef.current = true;
    setPlaced(true);
    setStatus("Bot anchored in 6DoF. Walk around it or tap to reposition.");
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
            <h1 className={styles.title}>Desk-Placement Test</h1>
            <p className={styles.body}>
              Powered by self-hosted 8th Wall Open Source 6DoF SLAM. Scan your desk or mousepad, watch the reticle track the surface, and tap to anchor the Vayn mini bot.
            </p>
            <div className={styles.modelRow} role="group" aria-label="Select bot model">
              {MODELS.map(model => (
                <button
                  key={model.id}
                  type="button"
                  className={styles.modelChip}
                  data-active={model.id === modelId}
                  onClick={() => setModelId(model.id)}
                >
                  {model.label}
                </button>
              ))}
            </div>
            {errorMsg && <div className={styles.errorBox} role="alert">{errorMsg}</div>}
            <button type="button" className={styles.primaryButton} onClick={startAr} disabled={mode === "starting"}>
              {mode === "starting" ? "Loading SLAM…" : "Start AR"}
            </button>
          </section>
        )}

        {mode === "slam" && (
          <footer className={styles.bottomBar}>
            {errorMsg && <div className={styles.errorBox} role="alert">{errorMsg}</div>}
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
