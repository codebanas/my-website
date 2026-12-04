import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import styles from "./navigation.module.css";

export default function Navigation({ onClear, menuOpen, onMenuToggle, menuButtonRef }) {
  const clearLabelRef = useRef(null);

  useLayoutEffect(() => {
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const label = clearLabelRef.current;
      const interval = 10;
      const halfFlip = 0.28;

      gsap.timeline({ delay: interval, repeat: -1, repeatDelay: interval - 2 * halfFlip })
        .to(label, { rotationX: 90, duration: halfFlip, ease: "power2.in" })
        .fromTo(label, { rotationX: -90 }, {
          rotationX: 0,
          duration: halfFlip,
          ease: "power2.out",
          immediateRender: false,
        });
    });

    return () => motion.revert();
  }, []);

  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main navigation">
        <a className={styles.brand} href="/">
          <span className={styles.logo}>
            <img src="/nav/logo.svg" alt="" />
          </span>
          <span>Codebanas™</span>
        </a>
        <div className={styles.actions} aria-label="CLI controls">
          <button className={styles.clear} type="button" onClick={onClear}>
            <span ref={clearLabelRef}>Clear all</span>
          </button>
          <button
            ref={menuButtonRef}
            className={styles.menuToggle}
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="cli-menu"
            onClick={onMenuToggle}
          >
            <span className={styles.menuIcon} aria-hidden="true">
              <img src="/nav/close-up.svg" alt="" />
              <img src="/nav/close-down.svg" alt="" />
            </span>
          </button>
        </div>
      </nav>
    </header>
  );
}
