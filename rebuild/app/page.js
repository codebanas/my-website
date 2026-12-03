"use client";

import { useEffect, useRef, useState } from "react";
import Navigation from "./navigation";
import styles from "./command.module.css";

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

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
        <section id="cli-menu" className={styles.menu} aria-labelledby="cli-menu-heading" hidden={!menuOpen}>
          <h2 id="cli-menu-heading">Menu</h2>
          <ul>
            <li>CLI Pricing</li>
            <li>What’s a CLI?</li>
            <li>Contact</li>
            <li className={styles.legal}>
              Legal
              <span className={styles.legalArrow}>
                <img src="/cli/menu/legal-arrow.svg" width="47.832" height="47.845" alt="" />
              </span>
            </li>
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
