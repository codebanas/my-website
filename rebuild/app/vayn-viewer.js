"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./vayn-viewer.module.css";

const greeting = "Hi, I’m Vayn.";

function FallbackScreen() {
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAnimate(!motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  return animate && <video className={styles.fallbackScreen} src="/vayn/phone-full-screen.mp4" autoPlay loop muted playsInline />;
}

export default function VaynViewer({ panelRef, canRise, onClose }) {
  const viewerRef = useRef(null);
  const overlayRef = useRef(null);
  const fallbackRef = useRef(null);
  const fallbackFlip = useRef(null);
  const tilt = useRef({ x: 0, y: 0 });
  const flipStart = useRef(null);
  const [status, setStatus] = useState("loading");
  const [posterReady, setPosterReady] = useState(false);
  const [posterDone, setPosterDone] = useState(false);
  const revealStart = useRef(null);
  const [landed, setLanded] = useState(false);
  const [heading, setHeading] = useState("");
  const revealed = canRise && posterDone && (status === "ready" || status === "fallback");

  useLayoutEffect(() => {
    if (revealed && revealStart.current === null) revealStart.current = performance.now();
  }, [revealed]);

  useEffect(() => {
    if (!revealed) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setLanded(true);
  }, [revealed]);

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
    function place() {
      const rect = form.getBoundingClientRect();
      const viewportTop = window.visualViewport?.offsetTop ?? 0;
      const room = Math.max(0, rect.top - viewportTop);
      const overlay = overlayRef.current;
      if (!overlay) return;
      const headingSize = window.innerWidth <= 640 ? 26 : 30;
      const headingGap = Math.min(48, room * .13);
      const modelGap = Math.min(96, room * .21);
      const stackHeight = headingGap + headingSize + modelGap;
      const topSpace = Math.min(256, Math.max(0, room - stackHeight - 144));
      // The front of the model occupies about 68% of its viewer canvas.
      const size = Math.max(0, Math.min(rect.width - 20, (room - stackHeight - topSpace) / .68));
      const canvasBottom = stackHeight - size * .16;
      overlay.style.left = `${rect.left + rect.width / 2}px`;
      overlay.style.bottom = `${window.innerHeight - rect.top + canvasBottom}px`;
      overlay.style.width = `${size}px`;
      overlay.style.setProperty("--heading-size", `${headingSize}px`);
      overlay.style.setProperty("--heading-offset", `${headingGap - canvasBottom}px`);
      const boxBottom = rect.height + canvasBottom;
      const peekHeight = Math.min(64, size * .32, rect.height * .6);
      overlay.style.setProperty("--box-bottom", `${boxBottom}px`);
      overlay.style.setProperty("--peek-distance", `${boxBottom + size * .58 * .84 - peekHeight}px`);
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
    const viewer = viewerRef.current;
    const request = new AbortController();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let active = true;
    let fallback = false;
    let modelReady = false;
    let url;
    let video;
    let frame;
    let videoDeadline;
    let lastOrbit;
    let yaw = 0;
    let lastFrame = null;
    let idleSince = null;
    let lastInput = -Infinity;
    let hoveringPhone = false;
    let hoveringComposer = false;
    const form = panelRef.current?.querySelector("form");
    const input = form?.querySelector("textarea");
    const phone = viewer.closest("button");
    const enterPhone = () => { hoveringPhone = true; };
    const leavePhone = () => { hoveringPhone = false; };
    const enterComposer = () => { hoveringComposer = true; };
    const leaveComposer = () => { hoveringComposer = false; };
    const type = () => { lastInput = performance.now(); };
    phone.addEventListener("pointerenter", enterPhone);
    phone.addEventListener("pointerleave", leavePhone);
    input?.addEventListener("pointerenter", enterComposer);
    input?.addEventListener("pointerleave", leaveComposer);
    form?.addEventListener("input", type);
    let frontImage;

    function showFallback() {
      if (!active || fallback) return;
      fallback = true;
      request.abort();
      clearTimeout(deadline);
      cancelAnimationFrame(frame);
      video?.pause();
      frontImage = new Image();
      frontImage.onload = () => { if (active) setStatus("fallback"); };
      frontImage.onerror = () => { if (active) setStatus("error"); };
      frontImage.src = "/vayn/phone-full.webp";
    }
    const deadline = window.setTimeout(showFallback, 8000);

    function draw(now) {
      if (!active || fallback) return;
      if (revealStart.current === null) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const entry = motion.matches ? 1 : Math.max(0, Math.min(1, (now - revealStart.current) / 1180));
      const flipping = flipStart.current !== null;
      const flip = flipping ? Math.min(1, (now - flipStart.current) / 440) : 0;
      const elapsed = lastFrame === null ? 0 : Math.min(50, now - lastFrame);
      lastFrame = now;
      const engaged = hoveringPhone || hoveringComposer || now - lastInput < 500;
      const returnToFront = () => {
        const nearestFront = 360 * Math.round(yaw / 360);
        yaw += (nearestFront - yaw) * (1 - Math.exp(-elapsed / 300));
        if (Math.abs(nearestFront - yaw) < .05) yaw = nearestFront;
      };
      if (motion.matches || entry < 1) {
        idleSince = null;
        yaw = 0;
      } else if (engaged || flipping) {
        idleSince = null;
        if (!flipping) returnToFront();
      } else {
        idleSince ??= now;
        if (now - idleSince >= 2500) yaw = (yaw + elapsed * .024) % 360;
        else returnToFront();
      }
      const spin = -360 * (1 - entry) ** 3 + 360 * flip * flip * (3 - 2 * flip);
      const orbit = `${(yaw + spin).toFixed(2)}deg 90deg auto`;
      if (orbit !== lastOrbit) {
        viewer.cameraOrbit = orbit;
        viewer.jumpCameraToGoal();
        lastOrbit = orbit;
      }
      if (flip === 1) flipStart.current = null;
      frame = requestAnimationFrame(draw);
    }

    async function loaded() {
      if (!active || fallback || modelReady) return;
      modelReady = true;
      clearTimeout(deadline);
      if (!motion.matches) {
        try {
          const material = viewer.model?.materials.find(item => item.name === "Vayn video screen");
          if (!material) throw Error("The phone display material is missing");
          const texture = viewer.createVideoTexture("/vayn/phone-full-screen-glb.mp4");
          video = texture.source.element;
          video.muted = true;
          video.loop = true;
          video.playsInline = true;
          await Promise.race([
            video.play().then(() => {
              if (active && !fallback) material.emissiveTexture.setTexture(texture);
            }),
            new Promise(resolve => { videoDeadline = window.setTimeout(resolve, 1800); }),
          ]);
        } catch {
          // The embedded still stays on the screen if playback is unavailable.
        } finally {
          clearTimeout(videoDeadline);
        }
      }
      if (!active || fallback) return;
      setStatus("ready");
      frame = requestAnimationFrame(draw);
    }

    viewer.addEventListener("load", loaded);
    viewer.addEventListener("error", showFallback);
    const model = fetch("/vayn/phone-full.glb.gz", { signal: request.signal })
      .then(response => {
        if (!response.ok || !response.body) throw Error("Could not load the phone");
        const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
        return new Response(stream).blob();
      });
    Promise.all([import("@google/model-viewer"), model]).then(([, blob]) => {
      if (!active || fallback) return;
      url = URL.createObjectURL(new Blob([blob], { type: "model/gltf-binary" }));
      viewer.setAttribute("src", url);
    }).catch(showFallback);

    return () => {
      active = false;
      request.abort();
      clearTimeout(deadline);
      clearTimeout(videoDeadline);
      cancelAnimationFrame(frame);
      phone.removeEventListener("pointerenter", enterPhone);
      phone.removeEventListener("pointerleave", leavePhone);
      input?.removeEventListener("pointerenter", enterComposer);
      input?.removeEventListener("pointerleave", leaveComposer);
      form?.removeEventListener("input", type);
      viewer.removeEventListener("load", loaded);
      viewer.removeEventListener("error", showFallback);
      if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      if (url) URL.revokeObjectURL(url);
    };
  }, [panelRef]);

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
      const x = Math.max(-1, Math.min(1, event.clientX / window.innerWidth * 2 - 1));
      const y = Math.max(-1, Math.min(1, event.clientY / window.innerHeight * 2 - 1));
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
    <div ref={overlayRef} id="vayn-recorder" className={styles.overlay} data-status={status} data-revealed={revealed} role="region" aria-label="Vayn phone">
      {status === "error" && <p role="status">The phone couldn’t load.</p>}
      {!revealed && status !== "error" && (
        <span
          className={styles.loadingPoster}
          data-ready={posterReady}
          aria-hidden="true"
          onAnimationEnd={() => setPosterDone(true)}
        >
          <span className={styles.frontFace}>
            <img
              src="/vayn/phone-full.webp"
              alt=""
              onLoad={() => setPosterReady(true)}
              onError={() => setPosterDone(true)}
            />
          </span>
        </span>
      )}
      {landed && <h2 className={styles.greeting} aria-label={greeting}>{heading}</h2>}
      <button
        onAnimationEnd={event => { if (event.target === event.currentTarget) setLanded(true); }}
        className={styles.recorder}
        type="button"
        aria-label={showingFallback ? "Tilt the Vayn preview" : "Flip the Vayn phone"}
        disabled={!revealed}
        onClick={() => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          if (showingFallback) {
            if (fallbackFlip.current?.playState === "running") return;
            fallbackFlip.current = fallbackRef.current.animate(
              [{ transform: "rotateY(0deg)" }, { transform: "rotateY(18deg)" }, { transform: "rotateY(0deg)" }],
              { duration: 440, easing: "ease-in-out" },
            );
          } else if (flipStart.current === null) {
            flipStart.current = performance.now();
          }
        }}
      >
        <model-viewer
          ref={viewerRef}
          alt="Vayn phone"
          aria-hidden="true"
          tabIndex={-1}
          loading="eager"
          interaction-prompt="none"
          camera-orbit="0deg 90deg auto"
          field-of-view="28deg"
          exposure="1.12"
          hidden={showingFallback}
        />
        {showingFallback && (
          <span className={styles.fallbackPerspective} aria-hidden="true">
            <span className={styles.fallbackTilt}>
              <span ref={fallbackRef} className={styles.fallbackBody}>
                <span className={styles.frontFace}>
                  <img src="/vayn/phone-full.webp" alt="" />
                  <FallbackScreen />
                </span>
              </span>
            </span>
          </span>
        )}
      </button>
    </div>,
    document.body,
  );
}
