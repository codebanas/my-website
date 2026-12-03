"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import Navigation from "./navigation";
import styles from "./command.module.css";

const menuItems = ["CLI Pricing", "What’s a CLI?", "Contact", "Legal"];
const welcomeMessage = "Hello, what's for today?";
const typingMessage = "Typing...";
const scrambleLetters = "abcdefghijklmnopqrstuvwxyz".split("");

function WelcomeHeading({ showTyping }) {
  const textRef = useRef(null);
  const animationRef = useRef(null);

  useLayoutEffect(() => {
    const text = textRef.current;
    const flickerFrames = Array(4).fill(welcomeMessage);
    const eraseFrames = Array.from({ length: welcomeMessage.length - 1 }, (_, frame) => welcomeMessage.slice(0, -(frame + 1)));
    const scrambleFrames = [...flickerFrames, ...eraseFrames];
    const typingFrames = Array.from({ length: typingMessage.length + 1 }, (_, length) => typingMessage.slice(0, length));
    const frames = [welcomeMessage, ...scrambleFrames, ...typingFrames];
    const position = { frame: 0 };

    const animation = gsap.to(position, {
      paused: true,
      frame: frames.length - 1,
      duration: 0.46,
      ease: "none",
      onStart: () => {
        scrambleFrames.forEach((frame, index) => {
          frames[index + 1] = frame.replace(/[a-z]/gi, () => gsap.utils.random(scrambleLetters));
        });
      },
      onUpdate: () => {
        const frame = frames[Math.round(position.frame)];
        if (text.textContent !== frame) text.textContent = frame;
      },
    });
    animationRef.current = animation;
    return () => animation.kill();
  }, []);

  useLayoutEffect(() => {
    const animation = animationRef.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animation.pause().progress(showTyping ? 1 : 0);
    } else if (showTyping) {
      animation.play();
    } else if (animation.progress() > 0) {
      animation.reverse();
    } else {
      animation.pause();
    }
  }, [showTyping]);

  return (
    <h1 id="welcome-heading" aria-label={showTyping ? typingMessage : welcomeMessage}>
      <span className={styles.headingPlaceholder} aria-hidden="true">{welcomeMessage}</span>
      <span className={styles.headingText} ref={textRef} aria-hidden="true">{welcomeMessage}</span>
    </h1>
  );
}

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [command, setCommand] = useState("");
  const [commandFocused, setCommandFocused] = useState(false);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  const menuTimeline = useRef(null);

  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const rootStyle = document.documentElement.style;
    function updateViewportInsets() {
      const unzoomed = viewport.scale === 1;
      const top = unzoomed ? Math.max(0, viewport.offsetTop) : 0;
      const bottom = unzoomed ? Math.max(0, window.innerHeight - viewport.height - top) : 0;
      rootStyle.setProperty("--visual-viewport-top", `${top}px`);
      rootStyle.setProperty("--visual-viewport-bottom", `${bottom}px`);
    }

    updateViewportInsets();
    viewport.addEventListener("resize", updateViewportInsets);
    viewport.addEventListener("scroll", updateViewportInsets);
    window.addEventListener("resize", updateViewportInsets);
    return () => {
      viewport.removeEventListener("resize", updateViewportInsets);
      viewport.removeEventListener("scroll", updateViewportInsets);
      window.removeEventListener("resize", updateViewportInsets);
      rootStyle.removeProperty("--visual-viewport-top");
      rootStyle.removeProperty("--visual-viewport-bottom");
    };
  }, []);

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

  const showTyping = commandFocused || command.length > 0;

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
          <picture className={styles.homeAnimation} data-typing={showTyping}>
            <source media="(prefers-reduced-motion: reduce)" srcSet="/cli/home-animation-still.webp" />
            <img src="/cli/home-animation.webp" width="137" height="48" alt="" />
          </picture>
          <WelcomeHeading showTyping={showTyping} />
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
                    onFocus={() => setCommandFocused(true)}
                    onBlur={() => setCommandFocused(false)}
                    inputMode="text"
                    autoCapitalize="none"
                    autoComplete="off"
                    autoCorrect="off"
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
