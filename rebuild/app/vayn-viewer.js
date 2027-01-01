"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./vayn-viewer.module.css";
import SphericalVayn from "./vayn-spherical";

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
function colorWithOpacity(hex, percent) {
  return hex + Math.round(percent * 2.55).toString(16).padStart(2, "0");
}

export default function VaynViewer({ active, panelRef, canRise, closing, lighting, inline = false, typing = false }) {
  const overlayRef = useRef(null);
  const faceRef = useRef(null);
  const poseRef = useRef({ pitch: 0, yaw: 0, blink: 0, spin: 0 });
  const interaction = useRef({ lastInput: -Infinity, lastPointer: -Infinity, lastTouch: -Infinity, x: 0, y: 0, flip: null, drag: null, touchPose: null, ignoreClick: false });
  const typingRef = useRef(typing);
  typingRef.current = typing;
  const [reducedMotion, setReducedMotion] = useState(null);
  const [landed, setLanded] = useState(false);
  const [modelStatus, setModelStatus] = useState("loading");
  const visible = active && canRise && modelStatus !== "loading";

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!visible) {
      setLanded(false);
      Object.assign(interaction.current, { drag: null, touchPose: null, lastTouch: -Infinity, ignoreClick: false, flip: null });
      const pose = poseRef.current;
      Object.assign(pose, { pitch: 0, yaw: 0, blink: 0, spin: 0 });
      pose.render?.(pose);
    }
    else if (reducedMotion === true || inline) setLanded(true);
  }, [visible, reducedMotion, inline]);

  useLayoutEffect(() => {
    if (!active || inline) return;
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
      const width = compact ? 132 : 158;
      const height = compact ? 144 : 174;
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
  }, [panelRef, active, canRise, inline]);

  useEffect(() => {
    const form = panelRef.current?.querySelector("form");
    const input = form?.querySelector("textarea");
    const face = faceRef.current;
    const state = interaction.current;
    if (!active || !visible || !landed || reducedMotion || !face) return;

    let yaw = 0;
    let pitch = 0;
    let typeYaw = 0;
    let typePitch = 0;
    let nextTypeTarget = 0;
    let previous = performance.now();
    let activeSince = previous;
    let frame;

    function track(event) {
      if (event.pointerType !== "mouse" || state.drag) return;
      const hadTouchPose = state.touchPose !== null;
      state.touchPose = null;
      const x = 2 * event.clientX / window.innerWidth - 1;
      const y = 2 * event.clientY / window.innerHeight - 1;
      if (!hadTouchPose && x === state.x && y === state.y) return;
      state.lastPointer = performance.now();
      state.x = x;
      state.y = y;
    }
    const type = () => { state.lastInput = performance.now(); };

    function draw(now) {
      const elapsed = Math.min(50, now - previous);
      previous = now;
      if (state.flip !== null) activeSince = now;
      const lastActivity = Math.max(activeSince, state.lastPointer, state.lastInput, state.lastTouch);
      const idleElapsed = now - lastActivity - inactivityDelay;
      const pointerWasLast = state.lastPointer > Math.max(state.lastInput, state.lastTouch) && state.lastPointer >= activeSince;
      let lookX = pointerWasLast ? state.x : 0;
      let lookY = pointerWasLast ? state.y : 0;
      if (idleElapsed >= 0) [lookX, lookY] = getIdleLook(idleElapsed);
      if (typingRef.current) {
        if (now >= nextTypeTarget) {
          typeYaw = (Math.random() * 2 - 1) * 32;
          typePitch = (Math.random() * 2 - 1) * 20;
          nextTypeTarget = now + 260 + Math.random() * 220;
        }
        const typeEase = 1 - Math.exp(-elapsed / 180);
        yaw += (typeYaw - yaw) * typeEase;
        pitch += (typePitch - pitch) * typeEase;
      } else {
        const ease = 1 - Math.exp(-elapsed / 240);
        const mouseTilt = pointerWasLast && idleElapsed < 0 ? 1.25 : 1;
        // Hold while dragging and briefly after release, then ease back into the idle loop.
        if (!state.drag && idleElapsed >= 0) state.touchPose = null;
        const touch = state.touchPose;
        if (touch) {
          yaw = touch.yaw;
          pitch = touch.pitch;
        } else {
          yaw += (lookX * 15 * mouseTilt - yaw) * ease;
          pitch += (-lookY * 9 * mouseTilt - pitch) * ease;
        }
      }
      const progress = state.flip === null ? 0 : Math.min(1, (now - state.flip) / 500);
      const flip = 360 * progress * progress * (3 - 2 * progress);
      const pose = poseRef.current;
      pose.pitch = pitch;
      pose.yaw = yaw + flip;
      pose.blink = 0;
      pose.spin = 0;
      pose.render?.(pose);
      if (progress === 1) state.flip = null;
      frame = requestAnimationFrame(draw);
    }

    window.addEventListener("pointermove", track, { passive: true });
    input?.addEventListener("input", type);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      const pose = poseRef.current;
      Object.assign(pose, { pitch: 0, yaw: 0, blink: 0, spin: 0 });
      Object.assign(state, { lastInput: -Infinity, lastPointer: -Infinity, lastTouch: -Infinity, x: 0, y: 0, flip: null, drag: null, touchPose: null, ignoreClick: false });
      pose.render?.(pose);
      window.removeEventListener("pointermove", track);
      input?.removeEventListener("input", type);
    };
  }, [active, visible, landed, panelRef, reducedMotion]);

  function startDrag(event) {
    const state = interaction.current;
    if (state.drag) return;
    state.ignoreClick = false;
    if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
    if (!event.isPrimary) return;
    const pose = poseRef.current;
    const yaw = ((pose.yaw % 360) + 540) % 360 - 180;
    state.flip = null;
    state.lastTouch = performance.now();
    state.touchPose = { yaw, pitch: pose.pitch };
    state.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch: pose.pitch, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    const state = interaction.current;
    const drag = state.drag;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    state.flip = null;
    state.touchPose = {
      yaw: ((drag.yaw + dx * .8) % 360 + 540) % 360 - 180,
      pitch: Math.max(-80, Math.min(80, drag.pitch + dy * .8)),
    };
    const pose = poseRef.current;
    Object.assign(pose, state.touchPose, { blink: 0, spin: 0 });
    pose.render?.(pose);
  }

  function endDrag(event) {
    const state = interaction.current;
    if (state.drag?.id !== event.pointerId) return;
    state.ignoreClick = state.drag.moved || event.type === "pointercancel";
    state.drag = null;
    state.lastTouch = performance.now();
  }

  const content = (
    <div
      ref={overlayRef}
      id={inline ? "vayn-avatar-inline" : "vayn-avatar"}
      className={inline ? undefined : styles.overlay}
      style={inline ? { position: "relative", width: "100%", height: "100%", display: "grid", placeItems: "center" } : undefined}
      role="region"
      aria-label="Banas"
      aria-hidden={!visible}
    >
      <button
        type="button"
        className={styles.avatar}
        style={inline ? { width: "100%", height: "100%", transform: "none", opacity: 1, animation: "none" } : undefined}
        data-shown={visible}
        data-closing={closing && visible}
        disabled={closing || !visible || reducedMotion === null}
        aria-label="Turn Banas (drag on touch screens)"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onAnimationEnd={event => { if (event.target === event.currentTarget && visible && !closing) setLanded(true); }}
        onClick={event => {
          const state = interaction.current;
          if (reducedMotion || (state.ignoreClick && event.detail !== 0)) {
            state.ignoreClick = false;
            return;
          }
          if (state.flip === null && performance.now() - state.lastInput >= 600) state.flip = performance.now();
        }}
      >
        {!inline && lighting.backdropStrength > 0 && <span aria-hidden="true" style={{
          position: "absolute", inset: "-24%", pointerEvents: "none",
          background: `radial-gradient(ellipse at center, ${colorWithOpacity(lighting.backdrop, lighting.backdropStrength)}, transparent ${lighting.backdropSize}%)`,
        }} />}
        <span ref={faceRef} className={styles.face} style={inline ? { width: "100%", height: "100%" } : undefined} aria-hidden="true">
          <SphericalVayn lighting={lighting} poseRef={poseRef} status={modelStatus} onStatusChange={setModelStatus} />
        </span>
      </button>
    </div>
  );

  return inline ? content : createPortal(<>{content}</>, document.body);
}
