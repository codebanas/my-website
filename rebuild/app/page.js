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

function Welcome({ showTyping }) {
  const welcomeRef = useRef(null);

  useLayoutEffect(() => {
    const motion = gsap.matchMedia();
    const compactMotion = "(max-width: 640px) and (prefers-reduced-motion: no-preference)";
    const touchMotion = "(pointer: coarse) and (prefers-reduced-motion: no-preference)";

    motion.add(`${compactMotion}, ${touchMotion}`, () => {
      const welcome = welcomeRef.current;
      const heading = welcome.querySelector("h1");
      const picture = welcome.querySelector("picture");
      const image = picture.querySelector("img");
      const position = { heading: 0, picture: 0 };
      const offset = { heading: 0, picture: 0 };
      let destination;

      function draw() {
        offset.heading = position.heading - destination.heading;
        offset.picture = position.picture - destination.picture;
        heading.style.translate = offset.heading ? `0 ${offset.heading}px` : "";
        picture.style.translate = offset.picture ? `0 ${offset.picture}px` : "";
      }

      function reset() {
        gsap.killTweensOf(position);
        destination = undefined;
        offset.heading = 0;
        offset.picture = 0;
        heading.style.removeProperty("translate");
        picture.style.removeProperty("translate");
      }

      function syncLayout() {
        if (!welcome.getClientRects().length) {
          reset();
          return;
        }

        const dockTop = welcome.parentElement.getBoundingClientRect().top;
        const imageBox = image.getBoundingClientRect();
        const next = {
          heading: heading.getBoundingClientRect().top - dockTop - offset.heading,
          picture: imageBox.top + imageBox.height / 2 - dockTop - offset.picture,
        };

        if (!destination) {
          destination = next;
          Object.assign(position, next);
          return;
        }
        if (Math.abs(next.heading - destination.heading) < 0.25 && Math.abs(next.picture - destination.picture) < 0.25) return;

        destination = next;
        // Preserve the painted position across the reflow, then ease to the new layout.
        draw();
        gsap.to(position, { ...next, duration: 0.28, ease: "power1.out", overwrite: true, onUpdate: draw });
      }

      syncLayout();
      const observer = new ResizeObserver(syncLayout);
      observer.observe(welcome);
      observer.observe(picture);
      return () => {
        observer.disconnect();
        reset();
      };
    });

    return () => motion.revert();
  }, []);

  return (
    <section ref={welcomeRef} className={styles.welcome} aria-labelledby="welcome-heading">
      <picture className={styles.homeAnimation} data-typing={showTyping}>
        <source media="(prefers-reduced-motion: reduce)" srcSet="/cli/home-animation-still.webp" />
        <img src="/cli/home-animation.webp" width="137" height="48" alt="" />
      </picture>
      <WelcomeHeading showTyping={showTyping} />
    </section>
  );
}

function OnboardingScreen({ definition }) {
  const [copyStatus, setCopyStatus] = useState("");
  const [visibleCharacters, setVisibleCharacters] = useState(0);
  const heading = Array.from(definition.heading);
  const instructions = Array.from(definition.instructions);
  const headingLength = heading.length;
  const totalCharacters = headingLength + instructions.length;
  const finished = visibleCharacters >= totalCharacters;

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisibleCharacters(totalCharacters);
      return;
    }

    let frame;
    let start;

    function type(now) {
      start ??= now;
      const count = Math.min(totalCharacters, 1 + Math.floor((now - start) / 14));
      setVisibleCharacters(count);
      if (count < totalCharacters) frame = requestAnimationFrame(type);
    }

    setVisibleCharacters(0);
    frame = requestAnimationFrame(type);
    return () => cancelAnimationFrame(frame);
  }, [definition, totalCharacters]);

  async function copyEditCommand() {
    try {
      await navigator.clipboard.writeText(definition.editCommand);
      setCopyStatus("Command copied.");
    } catch {
      setCopyStatus("Couldn’t copy the command.");
    }
  }

  return (
    <section className={styles.commandScreen} aria-labelledby="onboarding-heading">
      <p className={styles.commandLabel}>/getstarted</p>
      <div className={styles.commandIntro}>
        <h1 id="onboarding-heading" aria-label={definition.heading}>
          <span aria-hidden="true">{heading.slice(0, visibleCharacters).join("")}</span>
        </h1>
        <p>
          <span aria-hidden="true">{instructions.slice(0, Math.max(0, visibleCharacters - headingLength)).join("")}</span>
          <span className={styles.screenReaderOnly}>{definition.instructions}</span>{" "}
          {finished && (
            <button type="button" className={styles.commandChip} onClick={copyEditCommand}>
              {definition.editCommand}
              <img src="/cli/copy.svg" alt="" />
            </button>
          )}
        </p>
      </div>
      <div className={styles.profileFields} hidden={!finished}>
        {definition.fields.map(field => (
          <label key={field.name}>
            <strong>{field.label}</strong>
            <span className={styles.bracketField}>
              <span aria-hidden="true">[</span>
              <input
                name={field.name}
                size={field.placeholder.length}
                type={field.name === "email" ? "email" : "text"}
                placeholder={field.placeholder}
              />
              <span aria-hidden="true">]</span>
            </span>
          </label>
        ))}
      </div>
      <button type="button" className={styles.saveChip} hidden={!finished} disabled>{definition.saveCommand}</button>
      <span className={styles.screenReaderOnly} role="status">{copyStatus}</span>
    </section>
  );
}

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [command, setCommand] = useState("");
  const [commandFocused, setCommandFocused] = useState(false);
  const [definition, setDefinition] = useState(null);
  const [commandError, setCommandError] = useState("");
  const [running, setRunning] = useState(false);
  const commandRequest = useRef(null);
  const resultsRef = useRef(null);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  const menuTimeline = useRef(null);

  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const rootStyle = document.documentElement.style;
    let frame = 0;
    function updateViewportInsets() {
      frame = 0;
      const unzoomed = viewport.scale === 1;
      const top = unzoomed ? Math.max(0, viewport.offsetTop) : 0;
      const bottom = unzoomed ? Math.max(0, window.innerHeight - viewport.height - top) : 0;
      rootStyle.setProperty("--visual-viewport-top", `${top}px`);
      rootStyle.setProperty("--visual-viewport-bottom", `${bottom}px`);
    }

    function scheduleViewportUpdate() {
      if (!frame) frame = requestAnimationFrame(updateViewportInsets);
    }

    updateViewportInsets();
    viewport.addEventListener("resize", scheduleViewportUpdate);
    viewport.addEventListener("scroll", scheduleViewportUpdate);
    window.addEventListener("resize", scheduleViewportUpdate);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", scheduleViewportUpdate);
      viewport.removeEventListener("scroll", scheduleViewportUpdate);
      window.removeEventListener("resize", scheduleViewportUpdate);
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

  function clearCli() {
    commandRequest.current?.abort();
    commandRequest.current = null;
    setRunning(false);
    setCommand("");
    setCommandFocused(false);
    setCommandError("");
    setDefinition(null);
    setMenuOpen(false);
  }

  useLayoutEffect(() => {
    if (resultsRef.current) resultsRef.current.scrollTop = 0;
  }, [definition]);

  async function runCommand(event) {
    event.preventDefault();
    const normalized = command.trim().replace(/^\//, "").toLowerCase();
    if (!normalized || commandRequest.current) return;
    const request = new AbortController();
    commandRequest.current = request;
    setRunning(true);
    setCommandError("");
    try {
      const params = new URLSearchParams({ command: `/${normalized}` });
      const response = await fetch(`/api/cli-command?${params}`, { cache: "no-store", signal: request.signal });
      const result = await response.json();
      if (commandRequest.current !== request) return;
      if (!response.ok) {
        setCommandError(result.error);
      } else if (result.type === "onboarding") {
        setDefinition(result);
        setCommand("");
      } else {
        setCommandError("This command isn’t available in the CLI yet.");
      }
    } catch {
      if (commandRequest.current === request) setCommandError("Couldn’t load the command. Try again.");
    } finally {
      if (commandRequest.current === request) {
        commandRequest.current = null;
        setRunning(false);
      }
    }
  }

  const showTyping = commandFocused || command.length > 0;
  const showResults = Boolean(definition || running || commandError);

  return (
    <>
      <Navigation
        onClear={clearCli}
        menuOpen={menuOpen}
        menuButtonRef={menuButtonRef}
        onMenuToggle={() => setMenuOpen(open => !open)}
      />
      <main className={styles.dock} data-command-screen={showResults}>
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
        {showResults ? (
          <div className={styles.results} ref={resultsRef} role="region" aria-label="Command results" tabIndex={0}>
            {definition && <OnboardingScreen definition={definition} />}
            {running && <p className={styles.commandStatus} role="status">Running command…</p>}
            {commandError && <p className={styles.commandStatus} role="alert">{commandError}</p>}
          </div>
        ) : <Welcome showTyping={showTyping} />}
          <section className={styles.panel} aria-label="Codebanas CLI">
            <form className={styles.controls} onSubmit={runCommand}>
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
                    onKeyDown={event => {
                      if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        event.currentTarget.form.requestSubmit();
                      }
                    }}
                    onFocus={() => setCommandFocused(true)}
                    onBlur={() => setCommandFocused(false)}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
              </div>
              <button className={styles.submit} type="submit" aria-label="Run command" disabled={running || !command.trim()}>
                <img src="/cli/submit.svg" width="32" height="32" alt="" />
              </button>
            </form>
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
