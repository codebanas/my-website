"use client";

import { useEffect, useRef } from "react";
import styles from "./pricing.module.css";

export default function PricingArm() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let controller;
    function sync() {
      controller?.abort();
      if (reduced.matches) return;
      controller = new AbortController();
      const {signal} = controller;
      import("./pricing-arm.mjs").then(({mountArm}) => {
        if (!signal.aborted) return mountArm(canvas, signal);
      }).catch(error => {
        if (!signal.aborted) console.warn("Pricing arm unavailable", error);
      });
    }
    sync();
    reduced.addEventListener("change", sync);
    return () => {
      reduced.removeEventListener("change", sync);
      controller?.abort();
    };
  }, []);
  return <canvas ref={ref} className={styles.pricingArm} width="460" height="300" aria-hidden="true" />;
}
