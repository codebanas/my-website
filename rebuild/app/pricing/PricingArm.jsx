"use client";

import { useEffect, useRef } from "react";
import styles from "./pricing.module.css";

export default function PricingArm() {
  const hostRef = useRef(null);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let controller, canvas = null, raf = 0;

    function clearCanvas() {
      if (canvas) {
        canvas.remove();
        canvas = null;
      }
    }

    function sync() {
      cancelAnimationFrame(raf);
      controller?.abort();
      clearCanvas();
      if (reduced.matches) return;
      controller = new AbortController();
      const { signal } = controller;
      raf = requestAnimationFrame(() => {
        if (signal.aborted) return;
        const nextCanvas = document.createElement("canvas");
        nextCanvas.className = styles.pricingArm;
        nextCanvas.width = 460;
        nextCanvas.height = 300;
        nextCanvas.setAttribute("aria-hidden", "true");
        host.appendChild(nextCanvas);
        canvas = nextCanvas;
        import("./pricing-arm.mjs").then(({ mountArm }) => {
          if (!signal.aborted) return mountArm(nextCanvas, signal);
        }).catch((error) => {
          if (!signal.aborted) console.warn("Pricing arm unavailable", error);
        });
      });
    }

    sync();
    reduced.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      reduced.removeEventListener("change", sync);
      controller?.abort();
      clearCanvas();
    };
  }, []);
  return <div ref={hostRef} aria-hidden="true" />;
}
