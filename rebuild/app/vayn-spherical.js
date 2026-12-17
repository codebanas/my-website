"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import styles from "./vayn-viewer.module.css";

const modelUrl = "/cli/vayn-radial.glb";
const previewUrl = "/cli/vayn-radial-fallback.png";
const initialPose = { pitch: 0, yaw: 0, blink: 0, spin: 0 };
const radians = THREE.MathUtils.degToRad;

export default function SphericalVayn({ lighting, poseRef, status, onStatusChange }) {
  const host = useRef(null);
  const canvas = useRef(null);
  const preview = useRef(null);
  const controller = useRef(null);
  const latestLighting = useRef(lighting);
  latestLighting.current = lighting;

  useEffect(() => {
    const element = canvas.current;
    let renderer;
    let disposed = false;
    let readyModel = false;
    let contextLost = false;
    let frame;
    let observer;
    let environment;
    let material;
    let outlineMaterial;
    let object;
    let outline;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1.8, 1.8, 1.8, -1.8, .1, 20);
    camera.position.z = 7;
    const rig = new THREE.Group();
    const flipRig = new THREE.Group();
    rig.add(flipRig);
    scene.add(rig);
    const ambient = new THREE.HemisphereLight(0xf3ffff, 0x64716e, 1.15);
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    const fill = new THREE.DirectionalLight(0xffffff, 1.3);
    const rim = new THREE.DirectionalLight(0xc4ffde, 1.1);
    fill.position.set(3, -1, 4);
    rim.position.set(-3, 1, -3);
    scene.add(ambient, key, fill, rim);

    function fallbackPose(pose) {
      if (!preview.current) return;
      preview.current.style.transform = `rotateX(${pose.pitch + pose.blink}deg) rotateY(${pose.yaw}deg) rotateZ(${pose.spin}deg)`;
    }
    function renderPose(pose = poseRef.current || initialPose) {
      if (disposed) return;
      if (!renderer || !readyModel || contextLost) {
        fallbackPose(pose);
        return;
      }
      rig.rotation.set(radians(pose.pitch), radians(pose.yaw), 0, "YXZ");
      flipRig.rotation.set(radians(pose.blink), 0, radians(pose.spin), "XYZ");
      renderer.render(scene, camera);
    }
    function applyLighting(values) {
      if (!material) return;
      const face = new THREE.Color(values.face);
      const edge = new THREE.Color(values.edge);
      const brightness = values.brightness / 100;
      const edgeBrightness = values.edgeBrightness / 100;
      material.color.copy(face.multiplyScalar(brightness)).lerp(edge.multiplyScalar(edgeBrightness), .15);
      material.opacity = values.opacity / 100;
      material.transparent = values.opacity < 100;
      material.depthWrite = values.opacity >= 100;
      material.roughness = THREE.MathUtils.lerp(.17, .36, values.spread / 140);
      material.envMapIntensity = .85 + values.edgeBrightness / 180;
      key.color.set(values.key);
      key.intensity = .35 + values.keyStrength / 26;
      const angle = radians(values.angle - 125);
      key.position.set(4 * Math.cos(angle), 4 * Math.sin(angle), 5);
      ambient.groundColor.set(values.shade);
      ambient.intensity = 1.65 - values.shadeStrength / 105;
      fill.intensity = .6 + (100 - values.shadeStrength) / 55;
      rim.color.set(values.rimStrength ? values.rim : "#b8fbd6");
      rim.intensity = .85 + values.rimStrength / 28;
      if (outline && outlineMaterial) {
        outline.visible = values.rimStrength > 0;
        outline.scale.setScalar(1 + values.rimWidth * .003);
        outlineMaterial.color.set(values.rim);
        outlineMaterial.opacity = values.rimStrength / 100 * material.opacity;
      }
      material.needsUpdate = true;
      renderPose();
    }
    function resize() {
      if (!renderer || disposed) return;
      const rect = host.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      renderer.setSize(w, h, false);
      const aspect = w / h;
      const halfHeight = Math.max(1.65, 1.65 / aspect);
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      renderPose();
    }
    function lost(event) {
      event.preventDefault();
      contextLost = true;
      // If the GPU context is temporarily lost, wait for the same model to recover.
      onStatusChange("loading");
    }
    function restored() {
      if (disposed) return;
      contextLost = false;
      if (readyModel) {
        resize();
        onStatusChange("ready");
      }
    }
    controller.current = { renderPose, applyLighting };
    try {
      renderer = new THREE.WebGLRenderer({ canvas: element, alpha: true, antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.14;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      environment = pmrem.fromScene(room, .05);
      scene.environment = environment.texture;
      room.dispose();
      pmrem.dispose();
      material = new THREE.MeshPhysicalMaterial({
        color: 0xe6f3ee, metalness: .12, roughness: .27, clearcoat: .38,
        clearcoatRoughness: .18, ior: 1.47, envMapIntensity: 1.25,
      });
      outlineMaterial = new THREE.MeshBasicMaterial({
        side: THREE.BackSide, transparent: true, depthWrite: false, color: 0xffffff, opacity: 0,
      });
      new GLTFLoader().load(modelUrl, gltf => {
        if (disposed) {
          gltf.scene.traverse(node => { if (node.isMesh) { node.geometry.dispose(); node.material?.dispose(); } });
          return;
        }
        object = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(object);
        const center = bounds.getCenter(new THREE.Vector3());
        object.position.sub(center);
        object.traverse(node => {
          if (!node.isMesh) return;
          node.material?.dispose();
          node.material = material;
        });
        flipRig.add(object);
        outline = object.clone(true);
        outline.traverse(node => { if (node.isMesh) node.material = outlineMaterial; });
        outline.visible = false;
        flipRig.add(outline);
        readyModel = true;
        applyLighting(latestLighting.current);
        resize();
        if (!contextLost) onStatusChange("ready");
      }, undefined, () => { if (!disposed) { onStatusChange("fallback"); fallbackPose(poseRef.current || initialPose); } });
      observer = new ResizeObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(resize);
      });
      observer.observe(host.current);
      element.addEventListener("webglcontextlost", lost);
      element.addEventListener("webglcontextrestored", restored);
      resize();
    } catch {
      onStatusChange("fallback");
      renderer?.dispose();
      renderer = undefined;
    }
    return () => {
      disposed = true;
      controller.current = null;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      element.removeEventListener("webglcontextlost", lost);
      element.removeEventListener("webglcontextrestored", restored);
      object?.traverse(node => { if (node.isMesh) node.geometry.dispose(); });
      material?.dispose();
      outlineMaterial?.dispose();
      environment?.dispose();
      renderer?.dispose();
    };
  }, [poseRef, onStatusChange]);

  useEffect(() => {
    controller.current?.applyLighting(lighting);
  }, [lighting]);

  // Expose pose updates without triggering React renders on animation frames.
  useEffect(() => {
    const ref = poseRef;
    ref.current ||= initialPose;
    ref.current.render = pose => controller.current?.renderPose(pose);
    return () => { if (ref.current) delete ref.current.render; };
  }, [poseRef]);

  const glow = lighting.glowStrength > 0
    ? `drop-shadow(${lighting.glowX}px ${lighting.glowY}px ${lighting.glowRadius}px ${lighting.glow}${Math.round(lighting.glowStrength * 2.55).toString(16).padStart(2,"0")})`
    : undefined;
  return (
    <span ref={host} className={styles.model} style={{ filter: glow }} aria-hidden="true">
      <img ref={preview} src={previewUrl} alt="" draggable={false} className={styles.modelPreview}
        style={{ visibility: status === "fallback" ? "visible" : "hidden", opacity: lighting.opacity / 100 }} />
      <canvas ref={canvas} className={styles.modelCanvas} style={{ visibility: status === "ready" ? "visible" : "hidden" }} />
    </span>
  );
}

