"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./vayn-viewer.module.css";
import SphericalVayn from "./vayn-spherical";

const clickable = "a[href], button, input[type=button], input[type=submit], input[type=reset], input[type=checkbox], input[type=radio], select, summary, [role=button], [role=link], [role=menuitem], [role=tab], [role=switch], label[for]";
const idleLooks = [
  [0, 0],
  [-.9, -.3],
  [-.38, .72],
  [.84, .25],
  [.55, -.66],
  [0, 0],
];
const lookStepMs = 1300;
const inactivityDelay = 2500;

function getIdleLook(elapsed) {
  const step = (elapsed / lookStepMs) % idleLooks.length;
  const index = Math.floor(step);
  const from = idleLooks[index];
  const to = idleLooks[(index + 1) % idleLooks.length];
  const progress = Math.min(1, (step - index) / .72);
  const eased = progress * progress * (3 - 2 * progress);
  return [
    from[0] + (to[0] - from[0]) * eased,
    from[1] + (to[1] - from[1]) * eased,
  ];
}
const lightingDefaults = {
  "face": "#ffffff",
  "edge": "#ffffff",
  "key": "#ffffff",
  "shade": "#ffffff",
  "rim": "#ffffff",
  "glow": "#ffffff",
  "backdrop": "#b8c8ff",
  "brightness": 0,
  "edgeBrightness": 0,
  "opacity": 90,
  "keyStrength": 100,
  "shadeStrength": 100,
  "angle": 180,
  "spread": 10,
  "rimStrength": 0,
  "rimWidth": 1,
  "glowStrength": 0,
  "glowRadius": 0,
  "glowX": 0,
  "glowY": 0,
  "backdropStrength": 0,
  "backdropSize": 20
};

const lightingGroups = [
  ["Surface", [
    ["face", "Face color"], ["edge", "Edge color"], ["brightness", "Face brightness", 0, 130, "%"],
    ["edgeBrightness", "Edge brightness", 0, 150, "%"], ["opacity", "Opacity", 10, 100, "%"],
  ]],
  ["Directional light", [
    ["key", "Light color"], ["keyStrength", "Light strength", 0, 100, "%"],
    ["shade", "Shadow color"], ["shadeStrength", "Shadow strength", 0, 100, "%"],
    ["angle", "Direction", 0, 360, "°"], ["spread", "Spread", 10, 140, "%"],
  ]],
  ["Rim and glow", [
    ["rim", "Rim color"], ["rimStrength", "Rim strength", 0, 100, "%"], ["rimWidth", "Rim width", 1, 8, "px"],
    ["glow", "Glow color"], ["glowStrength", "Glow strength", 0, 100, "%"],
    ["glowRadius", "Glow radius", 0, 40, "px"], ["glowX", "Glow offset X", -24, 24, "px"],
    ["glowY", "Glow offset Y", -24, 24, "px"],
  ]],
  ["Backdrop", [
    ["backdrop", "Backdrop color"], ["backdropStrength", "Backdrop strength", 0, 65, "%"],
    ["backdropSize", "Backdrop size", 20, 100, "%"],
  ]],
];

function colorWithOpacity(hex, percent) {
  return hex + Math.round(percent * 2.55).toString(16).padStart(2, "0");
}

function LightingSettings({ lighting, onChange, onReset, onClose }) {
  const [copyStatus, setCopyStatus] = useState("");
  const [showValues, setShowValues] = useState(false);
  const values = JSON.stringify(lighting, null, 2);

  async function copySettings() {
    try {
      await navigator.clipboard.writeText(values);
      setCopyStatus("Settings copied");
    } catch {
      setShowValues(true);
      setCopyStatus("Select and copy the settings below");
    }
  }

  return (
    <aside className="vayn-lighting-settings" aria-label="Vayn lighting settings" style={{
      position: "fixed", top: 64, right: 12, zIndex: 60,
      width: "min(320px, calc(100vw - 24px))", maxHeight: "calc(100dvh - 82px)",
      overflow: "auto", boxSizing: "border-box", padding: 14, borderRadius: 14,
      background: "#171717", border: "1px solid #424242", color: "var(--color-text)",
      fontSize: 12, boxShadow: "0 8px 24px #0006",
    }}>
      <style>{`@media (max-width: 600px) { .vayn-lighting-settings { max-height: min(38dvh, 320px) !important; } }`}</style>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <h2 style={{ fontSize: 22, margin: 0 }}>Vayn lighting</h2>
        <button type="button" onClick={onClose}>Done</button>
      </div>
      {lightingGroups.map(([label, controls], index) => (
        <details key={label} open={index === 0 ? true : undefined} style={{ marginBlock: 12 }}>
          <summary style={{ cursor: "pointer", fontWeight: 600 }}>{label}</summary>
          {controls.map(([key, name, min, max, unit]) => (
            <label key={key} style={{
              display: "grid", gridTemplateColumns: "minmax(0, 1fr) 108px 36px",
              alignItems: "center", gap: 6, marginTop: 8,
            }}>
              {name}
              <input
                type={unit ? "range" : "color"} min={min} max={max} value={lighting[key]}
                onChange={event => {
                  setCopyStatus("");
                  onChange(key, unit ? Number(event.target.value) : event.target.value);
                }}
                style={{ width: unit ? "100%" : 32, margin: 0, accentColor: "#99eab2" }}
              />
              <span aria-hidden="true" style={{ textAlign: "right" }}>{unit && lighting[key] + unit}</span>
            </label>
          ))}
        </details>
      ))}
      <div style={{ display: "flex", gap: 12 }}>
        <button type="button" onClick={copySettings}>Copy settings</button>
        <button type="button" onClick={() => { setCopyStatus(""); onReset(); }}>Reset</button>
      </div>
      <div role="status" style={{ marginTop: copyStatus ? 8 : 0 }}>{copyStatus}</div>
      {showValues && <textarea aria-label="Lighting values" readOnly value={values} rows={6}
        onFocus={event => event.target.select()} style={{ width: "100%", marginTop: 8 }} />}
    </aside>
  );
}

export default function VaynViewer({ panelRef, canRise, closing, onClose }) {
  const overlayRef = useRef(null);
  const faceRef = useRef(null);
  const poseRef = useRef({ pitch: 0, yaw: 0, blink: 0, spin: 0 });
  const interaction = useRef({ lastInput: -Infinity, lastPointer: -Infinity, x: 0, y: 0, flip: null });
  const [reducedMotion, setReducedMotion] = useState(null);
  const [landed, setLanded] = useState(false);
  const [lightingOpen, setLightingOpen] = useState(false);
  const [lighting, setLighting] = useState(lightingDefaults);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (canRise && reducedMotion === true) setLanded(true);
  }, [canRise, reducedMotion]);

  useLayoutEffect(() => {
    const form = panelRef.current?.querySelector("form");
    if (!form) return;
    const viewport = window.visualViewport;
    const nav = document.querySelector('nav[aria-label="Main navigation"]');
    const headingElement = document.getElementById("welcome-heading");
    let layoutFrame;
    function place() {
      const rect = form.getBoundingClientRect();
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportWidth = viewport?.width ?? window.innerWidth;
      const visibleLeft = Math.max(rect.left, viewportLeft + 10);
      const visibleRight = Math.min(rect.right, viewportLeft + viewportWidth - 10);
      const overlay = overlayRef.current;
      if (!overlay || !headingElement) return;
      const compact = viewportWidth <= 640;
      const headingTop = document.getElementById("welcome-heading")?.getBoundingClientRect().top ?? rect.top - 64;
      const navBottom = Math.max(viewportTop, nav?.getBoundingClientRect().bottom ?? viewportTop);
      const available = Math.max(0, headingTop - navBottom);
      const width = compact ? 80 : 158;
      const height = compact ? 80 : 174;
      const preferredGap = compact ? 32 : 48;
      const faceGap = Math.min(preferredGap, Math.max(0, (available - 16) / 4));
      const scale = Math.max(0, Math.min(1, (visibleRight - visibleLeft) / width, (available - faceGap - 16) / height));
      const faceHeight = height * scale;
      const faceBottom = headingTop - faceGap;
      overlay.style.left = `${(visibleLeft + visibleRight) / 2}px`;
      overlay.style.bottom = `${window.innerHeight - faceBottom}px`;
      overlay.style.width = `${width * scale}px`;
      overlay.style.height = `${faceHeight}px`;
      if (faceRef.current) faceRef.current.parentElement.style.visibility = scale > 0 ? "" : "hidden";
    }
    function schedulePlacement() {
      cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(place);
    }
    place();
    const observer = new ResizeObserver(schedulePlacement);
    observer.observe(form);
    observer.observe(panelRef.current);
    if (headingElement) observer.observe(headingElement);
    if (nav) observer.observe(nav);
    window.addEventListener("resize", schedulePlacement);
    window.addEventListener("scroll", schedulePlacement, true);
    viewport?.addEventListener("resize", schedulePlacement);
    viewport?.addEventListener("scroll", schedulePlacement);
    return () => {
      cancelAnimationFrame(layoutFrame);
      observer.disconnect();
      window.removeEventListener("resize", schedulePlacement);
      window.removeEventListener("scroll", schedulePlacement, true);
      viewport?.removeEventListener("resize", schedulePlacement);
      viewport?.removeEventListener("scroll", schedulePlacement);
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
    const form = panelRef.current?.querySelector("form");
    const input = form?.querySelector("textarea");
    const face = faceRef.current;
    const state = interaction.current;
    if (!landed || reducedMotion || !face) return;

    let blinkStart = -Infinity;
    let spinStart = -Infinity;
    let spinDirection = 1;
    function blink() {
      if (!document.hidden) blinkStart = performance.now();
    }
    function spinOnHover(event) {
      if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
      const control = event.target.closest(clickable);
      if (!control || control.closest(":disabled, [aria-disabled=true], [inert]")) return;
      if (event.relatedTarget instanceof Node && control.contains(event.relatedTarget)) return;
      const now = performance.now();
      if (now - spinStart < 480) return;
      spinDirection *= -1;
      spinStart = now;
    }

    const blinkTimer = window.setInterval(blink, 4600);
    document.addEventListener("pointerover", spinOnHover);

    let yaw = 0;
    let pitch = 0;
    let previous = performance.now();
    let activeSince = previous;
    let frame;

    function track(event) {
      if (event.pointerType === "touch") return;
      const x = 2 * event.clientX / window.innerWidth - 1;
      const y = 2 * event.clientY / window.innerHeight - 1;
      if (x === state.x && y === state.y) return;
      state.lastPointer = performance.now();
      state.x = x;
      state.y = y;
    }
    const type = () => { state.lastInput = performance.now(); };

    function draw(now) {
      const elapsed = Math.min(50, now - previous);
      previous = now;
      if (state.flip !== null) activeSince = now;
      const lastActivity = Math.max(activeSince, state.lastPointer, state.lastInput);
      const idleElapsed = now - lastActivity - inactivityDelay;
      const pointerWasLast = state.lastPointer > state.lastInput && state.lastPointer >= activeSince;
      let lookX = pointerWasLast ? state.x : 0;
      let lookY = pointerWasLast ? state.y : 0;
      if (idleElapsed >= 0) [lookX, lookY] = getIdleLook(idleElapsed);
      const ease = 1 - Math.exp(-elapsed / 240);
      const mouseTilt = pointerWasLast && idleElapsed < 0 ? 1.25 : 1;
      yaw += (lookX * 15 * mouseTilt - yaw) * ease;
      pitch += (-lookY * 9 * mouseTilt - pitch) * ease;
      const progress = state.flip === null ? 0 : Math.min(1, (now - state.flip) / 500);
      const flip = 360 * progress * progress * (3 - 2 * progress);
      const blinkProgress = Math.min(1, Math.max(0, (now - blinkStart) / 460));
      const spinProgress = Math.min(1, Math.max(0, (now - spinStart) / 480));
      const smooth = t => t * t * (3 - 2 * t);
      const pose = poseRef.current;
      pose.pitch = pitch;
      pose.yaw = yaw + flip;
      pose.blink = blinkProgress < 1 ? 360 * smooth(blinkProgress) : 0;
      pose.spin = spinProgress < 1 ? 360 * spinDirection * smooth(spinProgress) : 0;
      pose.render?.(pose);
      if (progress === 1) state.flip = null;
      frame = requestAnimationFrame(draw);
    }

    window.addEventListener("pointermove", track, { passive: true });
    input?.addEventListener("input", type);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(blinkTimer);
      document.removeEventListener("pointerover", spinOnHover);
      const pose = poseRef.current;
      Object.assign(pose, { pitch: 0, yaw: 0, blink: 0, spin: 0 });
      pose.render?.(pose);
      window.removeEventListener("pointermove", track);
      input?.removeEventListener("input", type);
    };
  }, [landed, panelRef, reducedMotion]);

  return createPortal(
    <>
    <div ref={overlayRef} id="vayn-recorder" className={styles.overlay} role="region" aria-label="Vayn">
      <button
        type="button"
        className={styles.avatar}
        data-shown={canRise}
        data-closing={closing}
        disabled={closing || !canRise || reducedMotion !== false}
        aria-label="Turn Vayn"
        onAnimationEnd={event => { if (event.target === event.currentTarget) setLanded(true); }}
        onClick={() => {
          const state = interaction.current;
          if (state.flip === null && performance.now() - state.lastInput >= 600) state.flip = performance.now();
        }}
      >
        {lighting.backdropStrength > 0 && <span aria-hidden="true" style={{
          position: "absolute", inset: "-24%", pointerEvents: "none",
          background: `radial-gradient(ellipse at center, ${colorWithOpacity(lighting.backdrop, lighting.backdropStrength)}, transparent ${lighting.backdropSize}%)`,
        }} />}
        <span ref={faceRef} className={styles.face} aria-hidden="true">
          <SphericalVayn lighting={lighting} poseRef={poseRef} />
        </span>
      </button>
    </div>
    {landed && !closing && (lightingOpen ? (
      <LightingSettings
        lighting={lighting}
        onChange={(key, value) => setLighting(current => ({ ...current, [key]: value }))}
        onReset={() => setLighting(lightingDefaults)}
        onClose={() => setLightingOpen(false)}
      />
    ) : (
      <button type="button" onClick={() => setLightingOpen(true)} style={{
        position: "fixed", top: 64, right: 12, zIndex: 60, borderRadius: 8,
        padding: "7px 10px", background: "#171717", border: "1px solid #424242",
        color: "var(--color-text)", fontSize: 12, cursor: "pointer",
      }}>Vayn lighting</button>
    ))}
    </>,
    document.body,
  );
}
