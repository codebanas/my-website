"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./pricing.module.css";

const HEADING_TEXT = "Power up Vayn";
const SUBTITLE_TEXT = "Start free with the essentials. Upgrade when you want more.";
const DELETE_MS = 28;
const TYPE_MS = 38;

export default function PricingHero() {
  const [text, setText] = useState(HEADING_TEXT);
  const [scrolled, setScrolled] = useState(false);
  const lenRef = useRef(HEADING_TEXT.length);
  const timerRef = useRef(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function clearTimer() {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }

    function animateTo(targetLen) {
      clearTimer();
      if (reduceMotion.matches) {
        lenRef.current = targetLen;
        setText(HEADING_TEXT.slice(0, targetLen));
        return;
      }
      function step() {
        if (lenRef.current === targetLen) {
          timerRef.current = null;
          return;
        }
        const deleting = targetLen < lenRef.current;
        lenRef.current += deleting ? -1 : 1;
        setText(HEADING_TEXT.slice(0, lenRef.current));
        timerRef.current = window.setTimeout(step, deleting ? DELETE_MS : TYPE_MS);
      }
      step();
    }

    let lastScrolled = window.scrollY > 24;
    setScrolled(lastScrolled);
    if (lastScrolled) animateTo(0);

    function onScroll() {
      const next = window.scrollY > 24;
      if (next === lastScrolled) return;
      lastScrolled = next;
      setScrolled(next);
      animateTo(next ? 0 : HEADING_TEXT.length);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimer();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header className={styles.hero} data-scrolled={scrolled}>
      <h1 className={styles.heroTitle} aria-label={HEADING_TEXT}>
        <span className={styles.heroTitleSizer} aria-hidden="true">{HEADING_TEXT}</span>
        <span className={styles.heroTitleLive} aria-hidden="true">{text}</span>
      </h1>
      <p className={styles.heroSubtitle}>{SUBTITLE_TEXT}</p>
    </header>
  );
}
