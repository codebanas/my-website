"use client";

import { useEffect, useState } from "react";
import styles from "./pricing.module.css";

export default function PricingBottomFade() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    function update() {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      setHidden(maxScroll <= 16 || window.scrollY >= maxScroll - 24);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  function scrollDown() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: reduce ? "instant" : "smooth",
    });
  }

  return (
    <div className={styles.bottomFade} data-hidden={hidden} aria-hidden={hidden}>
      <button
        type="button"
        className={styles.scrollCue}
        onClick={scrollDown}
        tabIndex={hidden ? -1 : 0}
        aria-label="Scroll down to view full plans"
      >
        <span className={styles.scrollCueIcon} aria-hidden="true" />
      </button>
    </div>
  );
}
