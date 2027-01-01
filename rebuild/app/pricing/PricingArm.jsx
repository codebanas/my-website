"use client";

import { useEffect, useRef } from "react";
import styles from "./pricing.module.css";

export default function PricingArm() {
  const hostRef = useRef(null);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let controller, canvas = null, raf = 0, retryTimer = 0, retries = 0;

    function clearCanvas() {
      if (canvas) {
        canvas.remove();
        canvas = null;
      }
    }

    function mount() {
      if (!host || reduced.matches) return;
      cancelAnimationFrame(raf);
      clearTimeout(retryTimer);
      controller?.abort();
      clearCanvas();
      controller = new AbortController();
      const { signal } = controller;
      raf = requestAnimationFrame(() => {
        if (signal.aborted) return;
        const nextCanvas = document.createElement("canvas");
        nextCanvas.className = styles.pricingArm;
        nextCanvas.width = 460;
        nextCanvas.height = 300;
        nextCanvas.setAttribute("aria-hidden", "true");
        nextCanvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          if (!signal.aborted && retries < 3) {
            retries += 1;
            retryTimer = window.setTimeout(mount, 180);
          }
        }, { signal });
        host.appendChild(nextCanvas);
        canvas = nextCanvas;
        import("./pricing-arm.mjs").then(({ mountArm }) => {
          if (!signal.aborted) return mountArm(nextCanvas, signal);
        }).then((mounted) => {
          if (signal.aborted) return;
          if (mounted === false && retries < 3) {
            retries += 1;
            retryTimer = window.setTimeout(mount, 180);
          } else if (mounted !== false) {
            retries = 0;
          }
        }).catch((error) => {
          if (!signal.aborted) console.warn("Pricing arm unavailable", error);
        });
      });
    }

    function onPageShow() {
      retries = 0;
      mount();
    }

    mount();
    reduced.addEventListener("change", mount);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(retryTimer);
      reduced.removeEventListener("change", mount);
      window.removeEventListener("pageshow", onPageShow);
      controller?.abort();
      clearCanvas();
    };
  }, []);
  return <div ref={hostRef} aria-hidden="true" />;
}
