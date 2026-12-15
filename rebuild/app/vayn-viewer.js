"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./vayn-viewer.module.css";

const greeting = "Hi, I’m Vayn.";

export default function VaynViewer({ panelRef, canRise, onClose }) {
  const overlayRef = useRef(null);
  const buttonRef = useRef(null);
  const faceRef = useRef(null);
  const interaction = useRef({ lastInput: -Infinity, hoverFace: false, hoverInput: false, x: 0, y: 0, flip: null });
  const [reducedMotion, setReducedMotion] = useState(null);
  const [animatedReady, setAnimatedReady] = useState(false);
  const [landed, setLanded] = useState(false);
  const [heading, setHeading] = useState("");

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

  useEffect(() => {
    if (!landed) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setHeading(greeting);
      return;
    }
    let length = 0;
    const timer = window.setInterval(() => {
      setHeading(greeting.slice(0, ++length));
      if (length === greeting.length) clearInterval(timer);
    }, 48);
    return () => clearInterval(timer);
  }, [landed]);

  useLayoutEffect(() => {
    const form = panelRef.current?.querySelector("form");
    if (!form) return;
    const viewport = window.visualViewport;
    let layoutFrame;
    function place() {
      const rect = form.getBoundingClientRect();
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportWidth = viewport?.width ?? window.innerWidth;
      const visibleLeft = Math.max(rect.left, viewportLeft + 10);
      const visibleRight = Math.min(rect.right, viewportLeft + viewportWidth - 10);
      const room = Math.max(0, rect.top - viewportTop);
      const overlay = overlayRef.current;
      if (!overlay) return;
      const compact = viewportWidth <= 640 || room < 420;
      const headingSize = compact ? Math.min(26, Math.max(16, room * .13)) : 30;
      const headingGap = Math.min(48, room * .13);
      const faceGap = Math.min(72, room * .17);
      const faceBottom = headingGap + headingSize + faceGap;
      const size = Math.max(0, Math.min(260, visibleRight - visibleLeft, room - faceBottom - Math.min(72, room * .16)));
      overlay.style.left = `${(visibleLeft + visibleRight) / 2}px`;
      overlay.style.visibility = size > 0 ? "" : "hidden";
      overlay.style.bottom = `${window.innerHeight - rect.top + faceBottom}px`;
      overlay.style.width = `${size}px`;
      overlay.style.setProperty("--heading-size", `${headingSize}px`);
      overlay.style.setProperty("--heading-offset", `${headingGap - faceBottom}px`);
    }
    function schedulePlacement() {
      cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(place);
    }
    place();
    const observer = new ResizeObserver(schedulePlacement);
    observer.observe(form);
    observer.observe(panelRef.current);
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
    const button = buttonRef.current;
    const face = faceRef.current;
    const state = interaction.current;
    if (!landed || reducedMotion || !face) return;

    let yaw = 0;
    let pitch = 0;
    let previous = performance.now();
    let idleSince = previous;
    let frame;

    function track(event) {
      if (event.pointerType === "touch") return;
      state.x = 2 * event.clientX / window.innerWidth - 1;
      state.y = 2 * event.clientY / window.innerHeight - 1;
    }
    const reset = () => { state.x = 0; state.y = 0; };
    const type = () => { state.lastInput = performance.now(); };
    const enterInput = event => { state.hoverInput = event.pointerType !== "touch"; };
    const leaveInput = () => { state.hoverInput = false; };
    const enterFace = event => { state.hoverFace = event.pointerType !== "touch"; };
    const leaveFace = () => { state.hoverFace = false; };

    function draw(now) {
      const elapsed = Math.min(50, now - previous);
      previous = now;
      const typing = state.hoverInput || now - state.lastInput < 600;
      const engaged = typing || state.hoverFace || state.flip !== null;
      if (engaged) idleSince = now;
      const turning = !engaged && now - idleSince >= 2500;
      const ease = 1 - Math.exp(-elapsed / 240);
      if (turning) {
        yaw = (yaw + elapsed * .024) % 360;
      } else {
        const front = 360 * Math.round(yaw / 360);
        const targetYaw = typing || state.flip !== null ? 0 : state.x * 12;
        yaw += (front + targetYaw - yaw) * ease;
      }
      pitch += ((typing || turning ? 0 : -state.y * 10) - pitch) * ease;
      const progress = state.flip === null ? 0 : Math.min(1, (now - state.flip) / 500);
      const flip = 360 * progress * progress * (3 - 2 * progress);
      face.style.transform = `rotateX(${pitch.toFixed(2)}deg) rotateY(${(yaw + flip).toFixed(2)}deg)`;
      if (progress === 1) state.flip = null;
      frame = requestAnimationFrame(draw);
    }

    window.addEventListener("pointermove", track, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    form?.addEventListener("input", type);
    input?.addEventListener("pointerenter", enterInput);
    input?.addEventListener("pointerleave", leaveInput);
    button.addEventListener("pointerenter", enterFace);
    button.addEventListener("pointerleave", leaveFace);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      face.style.removeProperty("transform");
      window.removeEventListener("pointermove", track);
      document.documentElement.removeEventListener("pointerleave", reset);
      form?.removeEventListener("input", type);
      input?.removeEventListener("pointerenter", enterInput);
      input?.removeEventListener("pointerleave", leaveInput);
      button.removeEventListener("pointerenter", enterFace);
      button.removeEventListener("pointerleave", leaveFace);
    };
  }, [landed, panelRef, reducedMotion]);

  return createPortal(
    <div ref={overlayRef} id="vayn-recorder" className={styles.overlay} role="region" aria-label="Vayn">
      <button
        ref={buttonRef}
        type="button"
        className={styles.avatar}
        data-shown={canRise}
        disabled={!canRise || reducedMotion !== false}
        aria-label="Turn Vayn"
        onAnimationEnd={event => { if (event.target === event.currentTarget) setLanded(true); }}
        onPointerDown={event => {
          if (event.pointerType === "touch") interaction.current.lastInput = performance.now();
        }}
        onClick={() => {
          const state = interaction.current;
          if (state.flip === null && performance.now() - state.lastInput >= 600) state.flip = performance.now();
        }}
      >
        <span ref={faceRef} className={styles.face} aria-hidden="true">
          <img src="/vayn/vayn-face-still.webp" alt="" />
          {reducedMotion === false && (
            <img
              className={styles.animated}
              data-ready={animatedReady && landed}
              src="/vayn/vayn-face-loop.webp"
              alt=""
              onLoad={() => setAnimatedReady(true)}
              onError={() => setAnimatedReady(false)}
            />
          )}
        </span>
      </button>
      {landed && <h2 className={styles.greeting} aria-label={greeting}>{heading}</h2>}
    </div>,
    document.body,
  );
}
