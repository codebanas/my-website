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

export default function ArHarness() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const sceneRef = useRef(null);
  const botRootRef = useRef(null);
  const reticleRef = useRef(null);
  const placedRef = useRef(false);

  const [mode, setMode] = useState("idle"); // idle | starting | webxr | camera | fallback | error
  const [status, setStatus] = useState("Ready to scan a desk or tabletop.");
  const [errorMsg, setErrorMsg] = useState("");
  const [modelId, setModelId] = useState(MODELS[0].id);
  const [scaleMeters, setScaleMeters] = useState(DEFAULT_SCALE_METERS);
  const [loadMs, setLoadMs] = useState(null);
  const [placed, setPlaced] = useState(false);

  const activeModel = MODELS.find(m => m.id === modelId) ?? MODELS[0];

  function stopCamera() {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  useEffect(() => {
    return () => {
      stopCamera();
      sceneRef.current?.dispose?.();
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

  function setupThreeScene(canvas, initialModelUrl) {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.01, 20);
    camera.position.set(0, 0.18, 0.45);
    camera.lookAt(0, 0.04, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 1.35);
    scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffffff, 1.4);
    dir.position.set(0.6, 1.2, 0.8);
    dir.castShadow = true;
    dir.shadow.mapSize.set(512, 512);
    dir.shadow.radius = 6;
    scene.add(dir);

    // Placement reticle (mint ring on the desk plane)
    const reticleGeo = new THREE.RingGeometry(0.055, 0.072, 40);
    reticleGeo.rotateX(-Math.PI / 2);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: 0x99eab2,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const reticle = new THREE.Mesh(reticleGeo, reticleMat);
    reticle.position.set(0, 0, 0);
    scene.add(reticle);
    reticleRef.current = reticle;

    // Soft contact shadow plane beneath the bot's feet
    const shadowGeo = new THREE.PlaneGeometry(0.32, 0.32);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.45 });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.receiveShadow = true;
    shadowPlane.position.y = -0.001;
    scene.add(shadowPlane);

    const botAnchor = new THREE.Group();
    botAnchor.position.set(0, 0, 0);
    botAnchor.visible = false;
    scene.add(botAnchor);
    botRootRef.current = botAnchor;

    const loader = new GLTFLoader();
    const t0 = performance.now();
    loader.load(
      initialModelUrl,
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
        model.position.y += (size.y / 2);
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
        setStatus("Move phone over your desk, then tap to place Vayn.");
      },
      undefined,
      err => {
        setErrorMsg(`Failed to load ${initialModelUrl}. Check that the .glb asset is reachable.`);
        setStatus("Asset load error.");
        console.error("[WebAR] GLB load error:", err);
      },
    );

    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    function handleResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }

    let rafId = 0;
    let clock = 0;
    function renderLoop() {
      rafId = requestAnimationFrame(renderLoop);
      clock += 0.016;
      if (botAnchor.visible) {
        botAnchor.rotation.y += 0.008;
      } else if (reticle.visible) {
        const pulse = 1 + Math.sin(clock * 3) * 0.06;
        reticle.scale.setScalar(pulse);
      }
      renderer.render(scene, camera);
    }

    function placeAtPointer(clientX, clientY) {
      const ndc = new THREE.Vector2(
        (clientX / window.innerWidth) * 2 - 1,
        -(clientY / window.innerHeight) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hit)) {
        hit.x = Math.max(-0.6, Math.min(0.6, hit.x));
        hit.z = Math.max(-0.6, Math.min(0.6, hit.z));
        botAnchor.position.copy(hit);
        shadowPlane.position.set(hit.x, -0.001, hit.z);
        reticle.position.set(hit.x, 0, hit.z);
        botAnchor.visible = true;
        reticle.visible = false;
        placedRef.current = true;
        setPlaced(true);
        setStatus("Bot anchored. Tap anywhere on the desk to reposition.");
      }
    }

    window.addEventListener("resize", handleResize);
    renderLoop();

    return {
      placeAtPointer,
      dispose() {
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", handleResize);
        renderer.dispose();
      },
    };
  }

  async function startAr() {
    setErrorMsg("");
    setMode("starting");
    setStatus("Requesting camera & motion permissions…");

    if (typeof window === "undefined" || !window.isSecureContext) {
      setMode("error");
      setErrorMsg("Camera and AR require HTTPS. Open ar.codebanas.com over HTTPS.");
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

    if (!navigator.mediaDevices?.getUserMedia) {
      setMode("fallback");
      setErrorMsg("Camera API unavailable in this browser. Running desk preview mode.");
      setStatus("Preview mode active — tap to place Vayn.");
      if (canvasRef.current) sceneRef.current = setupThreeScene(canvasRef.current, activeModel.src);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setMode("camera");
      setStatus("Loading Vayn mini bot…");
    } catch (err) {
      setMode("fallback");
      setErrorMsg("Camera access was denied. Running dark-mode desk preview fallback.");
      setStatus("Fallback preview active — tap to place Vayn.");
    }

    if (canvasRef.current) {
      sceneRef.current?.dispose?.();
      sceneRef.current = setupThreeScene(canvasRef.current, activeModel.src);
    }
  }

  function handleCanvasClick(event) {
    if (mode === "idle" || mode === "starting" || mode === "error") return;
    sceneRef.current?.placeAtPointer(event.clientX, event.clientY);
  }

  function resetPlacement() {
    if (botRootRef.current) botRootRef.current.visible = false;
    if (reticleRef.current) reticleRef.current.visible = true;
    placedRef.current = false;
    setPlaced(false);
    setScaleMeters(DEFAULT_SCALE_METERS);
    setStatus("Placement reset. Tap anywhere on the desk to anchor Vayn.");
  }

  const activeSession = mode === "camera" || mode === "fallback" || mode === "webxr";

  return (
    <main className={styles.shell}>
      <video ref={videoRef} className={styles.cameraFeed} playsInline muted autoPlay />
      <canvas ref={canvasRef} className={styles.arCanvas} onClick={handleCanvasClick} />

      <div className={styles.hud}>
        <header className={styles.topBar}>
          <div className={styles.statusPanel}>
            <p className={styles.eyebrow}>Vayn WebAR Harness</p>
            <p className={styles.statusText}>{status}</p>
            <p className={styles.metaText}>
              {activeModel.src.replace("/cli/", "")}
              {loadMs !== null ? ` · ${loadMs} ms` : ""}
              {` · ${scaleMeters.toFixed(2)}m`}
            </p>
          </div>
          <div className={styles.badge}>
            <span className={styles.dot} aria-hidden="true" />
            <span>{mode === "camera" ? "Camera AR" : mode === "fallback" ? "Preview" : "Ready"}</span>
          </div>
        </header>

        {!activeSession && (
          <section className={styles.centerCard} aria-label="Start AR">
            <h1 className={styles.title}>Desk-Placement Test</h1>
            <p className={styles.body}>
              Point your rear camera at a desk or mousepad, scan the surface, and tap to anchor the Vayn mini bot with a grounded contact shadow.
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
              {mode === "starting" ? "Starting AR…" : "Start AR"}
            </button>
          </section>
        )}

        {activeSession && (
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
