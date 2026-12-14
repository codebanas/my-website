"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import styles from "./vayn-viewer.module.css";

export default function VaynViewer({ panelRef, onClose }) {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const fallbackRef = useRef(null);
  const fallbackFlip = useRef(null);
  const tilt = useRef({ x: 0, y: 0 });
  const flipStart = useRef(null);
  const reduced = useRef(false);
  const [status, setStatus] = useState("loading");

  useLayoutEffect(() => {
    const form = panelRef.current?.querySelector("form");
    if (!form) return;
    function place() {
      const rect = form.getBoundingClientRect();
      const viewportTop = window.visualViewport?.offsetTop ?? 0;
      const room = rect.top - viewportTop - 56;
      const overlay = overlayRef.current;
      if (!overlay) return;
      overlay.style.left = `${rect.left + rect.width / 2}px`;
      overlay.style.bottom = `${window.innerHeight - rect.top + 48}px`;
      const size = Math.max(0, Math.min(264, rect.width - 20, room));
      overlay.style.width = `${size}px`;
      overlay.style.setProperty("--half-depth", `${size * .12}px`);
      overlay.style.setProperty("--face-radius", `${size * .46}px`);
      overlay.style.setProperty("--entry-distance", `${rect.height / 2 + 48}px`);
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(form);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.visualViewport?.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("scroll", place);
    };
  }, [panelRef]);

  useEffect(() => {
    function escape(event) {
      if (event.key === "Escape" && !event.defaultPrevented) onClose();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced.current = motion.matches;
    let active = true;
    let fallbackStarted = false;
    let fallbackVisible = false;
    let rendererReady = false;
    let rendererFailed = false;
    let loadDeadline;
    let fallbackDeadline;
    function showFallback() {
      if (!active || fallbackStarted) return;
      fallbackStarted = true;
      clearTimeout(loadDeadline);
      const front = new Image();
      front.onload = () => {
        clearTimeout(fallbackDeadline);
        if (active && !rendererReady) {
          fallbackVisible = true;
          setStatus("fallback");
        }
      };
      front.onerror = () => {
        clearTimeout(fallbackDeadline);
        if (active && !rendererReady) setStatus("error");
      };
      fallbackDeadline = window.setTimeout(() => {
        if (active && !rendererReady) setStatus("error");
      }, 5000);
      front.src = "/vayn/front-original-mark.webp";
    }
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      showFallback();
      return () => {
        active = false;
        clearTimeout(fallbackDeadline);
      };
    }

    loadDeadline = window.setTimeout(showFallback, 3200);

    function syncMotion() { reduced.current = motion.matches; }
    motion.addEventListener("change", syncMotion);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(31, 1, .1, 30);
    camera.position.z = 4.5;
    const pivot = new THREE.Group();
    scene.add(pivot);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xa5b8b1, 2.2));
    const key = new THREE.DirectionalLight(0xfff8ec, 2.0);
    key.position.set(-3, 4, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xc8deff, 1);
    fill.position.set(3, -1, 2);
    scene.add(fill);

    let model;
    let atlas;
    let screenMaterial;
    let frame;
    let enteredAt;
    let lastDraw = -Infinity;
    function free(object) {
      const resources = new Set();
      object?.traverse(node => {
        if (node.geometry) resources.add(node.geometry);
        if (node.material) {
          for (const mat of [].concat(node.material)) {
            resources.add(mat);
            for (const value of Object.values(mat)) if (value?.isTexture) resources.add(value);
          }
        }
      });
      for (const resource of resources) resource.dispose();
    }
    function fail() {
      rendererFailed = true;
      rendererReady = false;
      if (fallbackVisible) setStatus("fallback");
      else showFallback();
    }

    function draw(now) {
      if (rendererFailed) return;
      frame = requestAnimationFrame(draw);
      if (!model || (enteredAt !== undefined && document.hidden) || now - lastDraw < 30) return;
      const size = Math.round(overlayRef.current?.clientWidth ?? 0);
      if (!size) return;
      lastDraw = now;
      const firstDraw = enteredAt === undefined;
      enteredAt ??= now;
      const elapsed = now - enteredAt;
      const entry = reduced.current || fallbackVisible ? 1 : Math.min(1, elapsed / 1180);
      const rotate = 1 - (1 - entry) ** 3;
      const flip = flipStart.current === null ? 0 : Math.min(1, (now - flipStart.current) / 440);
      const turning = flipStart.current !== null;
      if (flip === 1) flipStart.current = null;
      const target = reduced.current || entry < 1 ? { x: 0, y: 0 } : tilt.current;
      if (!turning) {
        pivot.rotation.x += (target.x - pivot.rotation.x) * .22;
        pivot.userData.y += (target.y - pivot.userData.y) * .22;
      }
      const easeFlip = flip * flip * (3 - 2 * flip);
      pivot.rotation.y = pivot.userData.y - (1 - rotate) * Math.PI * 2 + (reduced.current ? 0 : easeFlip * Math.PI * 2);
      const tile = reduced.current ? 0 : Math.floor(elapsed / 50) % 120;
      atlas.offset.set((tile % 10 + 1 / 256) / 10, (Math.floor(tile / 10) + 1 - 1 / 352) / 12);
      const pixels = Math.round(size * renderer.getPixelRatio());
      if (canvas.width !== pixels || canvas.height !== pixels) renderer.setSize(size, size, false);
      try {
        renderer.render(scene, camera);
      } catch {
        fail();
        return;
      }
      if (firstDraw) {
        rendererReady = true;
        clearTimeout(loadDeadline);
        setStatus("ready");
      }
    }
    pivot.userData.y = 0;
    const request = new AbortController();
    const gltf = fetch("/vayn/recorder-original-mark.glb.gz", { signal: request.signal }).then(async response => {
      if (!response.ok) throw Error("Could not load the recorder");
      const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
      const bytes = await new Response(stream).arrayBuffer();
      return new GLTFLoader().parseAsync(bytes, "/vayn/");
    });
    const texture = new THREE.TextureLoader().loadAsync("/vayn/display.webp");
    gltf.then(result => {
      if (!active) free(result.scene);
      else model = result.scene;
    }, fail);
    texture.then(result => {
      if (!active) result.dispose();
      else atlas = result;
    }, fail);
    Promise.all([gltf, texture]).then(([result, image]) => {
      if (!active || rendererFailed) return;
      const screen = result.scene.getObjectByName("Vayn_animated_LED_display") ?? result.scene.getObjectByName("Vayn animated LED display");
      if (!screen?.isMesh) throw Error("Missing display mesh");
      image.colorSpace = THREE.SRGBColorSpace;
      image.flipY = true;
      image.generateMipmaps = false;
      image.minFilter = THREE.LinearFilter;
      image.repeat.set(254 / 256 / 10, -350 / 352 / 12);
      image.needsUpdate = true;
      screenMaterial = screen.material;
      screen.material = new THREE.MeshBasicMaterial({ map: image, toneMapped: false });
      const front = new THREE.Group();
      front.rotation.x = Math.PI / 2;
      front.add(result.scene);
      const bounds = new THREE.Box3().setFromObject(front);
      const center = bounds.getCenter(new THREE.Vector3());
      front.position.sub(center);
      pivot.add(front);
      frame = requestAnimationFrame(draw);
    }).catch(fail);

    canvas.addEventListener("webglcontextlost", fail);
    return () => {
      active = false;
      clearTimeout(loadDeadline);
      clearTimeout(fallbackDeadline);
      cancelAnimationFrame(frame);
      request.abort();
      canvas.removeEventListener("webglcontextlost", fail);
      motion.removeEventListener("change", syncMotion);
      free(model);
      screenMaterial?.dispose();
      atlas?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, []);

  const showingFallback = status === "fallback";

  useEffect(() => {
    function setTilt(x, y) {
      tilt.current = { x, y };
      overlayRef.current?.style.setProperty("--tilt-x", `${x}rad`);
      overlayRef.current?.style.setProperty("--tilt-y", `${y}rad`);
    }
    function flipping() {
      return flipStart.current !== null || fallbackFlip.current?.playState === "running";
    }
    function track(event) {
      if (event.pointerType === "touch" || flipping()) return;
      const x = THREE.MathUtils.clamp(event.clientX / window.innerWidth * 2 - 1, -1, 1);
      const y = THREE.MathUtils.clamp(event.clientY / window.innerHeight * 2 - 1, -1, 1);
      setTilt(y * .36, x * .60);
    }
    function reset() {
      if (!flipping()) setTilt(0, 0);
    }
    window.addEventListener("pointermove", track, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("pointermove", track);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
    };
  }, []);

  return createPortal(
    <div ref={overlayRef} id="vayn-recorder" className={styles.overlay} data-status={status} role="region" aria-label="Vayn recorder">
      {status === "error" && <p role="status">The recorder couldn’t load.</p>}
      <button
        className={styles.recorder}
        type="button"
        aria-label="Flip the Vayn recorder"
        disabled={status !== "ready" && !showingFallback}
        onClick={() => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          if (showingFallback) {
            if (fallbackFlip.current?.playState === "running") return;
            fallbackFlip.current = fallbackRef.current.animate(
              [{ transform: "rotateY(0turn)" }, { transform: "rotateY(1turn)" }],
              { duration: 440, easing: "ease-in-out" },
            );
          } else if (flipStart.current === null) {
            flipStart.current = performance.now();
          }
        }}
      >
        <canvas ref={canvasRef} aria-hidden="true" hidden={showingFallback} />
        {showingFallback && (
          <span className={styles.fallbackPerspective} aria-hidden="true">
            <span className={styles.fallbackTilt}>
              <span ref={fallbackRef} className={styles.fallbackBody}>
                <span className={styles.frontFace}>
                  <img src="/vayn/front-original-mark.webp" alt="" />
                  <picture>
                    <source media="(prefers-reduced-motion: reduce)" srcSet="/vayn/screen-still.webp" />
                    <img src="/vayn/screen-loop.webp" alt="" />
                  </picture>
                </span>
                <span className={styles.backFace}><img src="/vayn/back.webp" alt="" /></span>
                <span className={styles.portFace}><img src="/vayn/ports.webp" alt="" /></span>
                <span className={styles.keyFace}><img src="/vayn/keys.webp" alt="" /></span>
                <span className={styles.topFace} />
                <span className={styles.bottomFace} />
              </span>
            </span>
          </span>
        )}
      </button>
    </div>,
    document.body,
  );
}
