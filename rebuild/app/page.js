"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import Navigation from "./navigation";
import styles from "./command.module.css";

const menuItems = ["CLI Pricing", "What’s a CLI?", "Contact", "Legal"];

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [command, setCommand] = useState("");
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  const menuTimeline = useRef(null);

  useLayoutEffect(() => {
    const menu = menuRef.current;
    const animation = gsap.context(() => {
      const timeline = gsap.timeline({
        paused: true,
        onReverseComplete: () => { menu.hidden = true; },
      });
      menuTimeline.current = timeline;

      timeline.fromTo(menu.querySelector("h2"), { opacity: 0 }, {
        opacity: 1,
        duration: 0.16,
      }, 0);

      menu.querySelectorAll("li").forEach((row, index) => {
        const start = index * 0.055;
        timeline
          .fromTo(row, { y: 12 }, { y: 0, duration: 0.44, ease: "back.out(1.8)", force3D: false }, start)
          .fromTo(row.querySelectorAll("[data-menu-letter]"), { opacity: 0 }, {
            opacity: 1,
            duration: 0.1,
            stagger: 0.018,
            ease: "power1.out",
          }, start);
      });
    }, menu);

    return () => animation.revert();
  }, []);

  useLayoutEffect(() => {
    const menu = menuRef.current;
    const timeline = menuTimeline.current;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timeline.pause().progress(menuOpen ? 1 : 0, true);
      menu.hidden = !menuOpen;
    } else if (menuOpen) {
      menu.hidden = false;
      timeline.play();
    } else if (timeline.time() > 0) {
      timeline.reverse();
    } else {
      timeline.pause();
      menu.hidden = true;
    }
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
        <section id="cli-menu" ref={menuRef} className={styles.menu} aria-labelledby="cli-menu-heading" aria-hidden={!menuOpen} inert={!menuOpen} hidden>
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
        <section className={styles.welcome} aria-labelledby="welcome-heading">
          <picture className={styles.homeAnimation}>
            <source media="(prefers-reduced-motion: reduce)" srcSet="/cli/home-animation-still.webp" />
            <img src="/cli/home-animation.webp" width="137" height="48" alt="" />
          </picture>
          <h1 id="welcome-heading">Hello, what's for today?</h1>
        </section>
          <section className={styles.panel} aria-label="Codebanas CLI">
            <div className={styles.controls}>
              <div className={styles.commandEntry}>
                <span className={styles.commandPrefix} aria-hidden="true">/</span>
                <div className={styles.commandField} data-command={command}>
                  <textarea
                    className={styles.input}
                    aria-label="Type command"
                    placeholder="Type Command"
                    rows={1}
                    value={command}
                    onChange={event => setCommand(event.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
              </div>
              <button className={styles.submit} type="button" aria-label="Run command" disabled>
                <img src="/cli/submit.svg" width="32" height="32" alt="" />
              </button>
            </div>
            <footer className={styles.footer}>
              <p>
                By using the Codebanas CLI, you agree to the <strong>Terms of Use</strong>.
                {" "}Our <strong>Privacy Policy</strong> explains how we handle your information.
              </p>
              <p className={styles.version}>
                <span>Version</span>{" "}<span>1.0</span>
              </p>
            </footer>
          </section>
      </main>
    </>
  );
}
