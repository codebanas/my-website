"use client";

import { useEffect, useRef } from "react";
import styles from "./checkout.module.css";

export default function CheckoutDancer() {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const wide = window.matchMedia("(min-width: 1344px)");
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
      if (!wide.matches) return;
      controller = new AbortController();
      const { signal } = controller;
      raf = requestAnimationFrame(() => {
        if (signal.aborted) return;
        const nextCanvas = document.createElement("canvas");
        nextCanvas.className = styles.dancerCanvas;
        nextCanvas.setAttribute("aria-hidden", "true");
        host.appendChild(nextCanvas);
        canvas = nextCanvas;
        import("./checkout-dancer.mjs")
          .then(({ mountCheckoutDancer }) => {
            if (!signal.aborted) return mountCheckoutDancer(nextCanvas, signal);
          })
          .catch((error) => {
            if (!signal.aborted) console.warn("Checkout dancer unavailable", error);
          });
      });
    }

    sync();
    wide.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      wide.removeEventListener("change", sync);
      controller?.abort();
      clearCanvas();
    };
  }, []);

  return <div ref={hostRef} className={styles.dancerHost} aria-hidden="true" />;
}
