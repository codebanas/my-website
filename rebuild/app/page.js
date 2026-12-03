"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import Navigation from "./navigation";
import styles from "./command.module.css";

const menuItems = ["CLI Pricing", "What’s a CLI?", "Contact", "Legal"];

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);

  useLayoutEffect(() => {
    if (!menuOpen) return;

    const menu = menuRef.current;
    const motion = gsap.matchMedia();

    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const timeline = gsap.timeline();

      menu.querySelectorAll("li").forEach((row, index) => {
        const start = index * 0.055;
        timeline
          .fromTo(row, { y: 12 }, { y: 0, duration: 0.44, ease: "back.out(1.8)", clearProps: "transform" }, start)
          .fromTo(row.querySelectorAll("[data-menu-letter]"), { opacity: 0 }, {
            opacity: 1,
            duration: 0.1,
            stagger: 0.018,
            ease: "power1.out",
            clearProps: "opacity",
          }, start);
      });
    });

    return () => motion.revert();
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;

    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  return (
    <>
      <Navigation
        menuOpen={menuOpen}
        menuButtonRef={menuButtonRef}
        onMenuToggle={() => setMenuOpen(open => !open)}
      />
      <main className={styles.dock}>
        <section id="cli-menu" ref={menuRef} className={styles.menu} aria-labelledby="cli-menu-heading" hidden={!menuOpen}>
          <h2 id="cli-menu-heading">Menu</h2>
          <ul>
            {menuItems.map(label => (
              <li key={label} className={label === "Legal" ? styles.legal : undefined}>
                <span className={styles.screenReaderOnly}>{label}</span>
                <span aria-hidden="true">
                  {Array.from(label, (letter, index) => (
                    <span key={index} data-menu-letter>{letter}</span>
                  ))}
                </span>
                {label === "Legal" && (
                  <span className={styles.legalArrow} data-menu-letter>
                    <img src="/cli/menu/legal-arrow.svg" width="47.832" height="47.845" alt="" />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
          <section className={styles.panel} aria-label="Codebanas CLI">
            <div className={styles.controls}>
              <input
                className={styles.input}
                aria-label="Type command"
                placeholder="/Type Command"
                autoComplete="off"
                spellCheck={false}
              />
              <button className={styles.submit} type="button" aria-label="Run command" disabled>
                <img src="/cli/submit.svg" width="32" height="32" alt="" />
              </button>
            </div>
            <footer className={styles.footer}>
              <p>
                By using the Codebanas CLI, you agree to the <strong>Terms of Use</strong>.
                {" "}Our <strong>Privacy Policy</strong> explains how we handle your information.
              </p>
              <p className={styles.version}>Version 1.0</p>
            </footer>
          </section>
      </main>
    </>
  );
}
