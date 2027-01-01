"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./pricing.module.css";

const HEADING_TEXT = "Pricing";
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
    const page = document.querySelector("[data-pricing-page]");
    const group = document.querySelector("[data-pricing-group]");
    const backBtn = document.querySelector("[data-pricing-back]");

    function clearTimer() {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }

    function updateGroupShift(isScrolled) {
      if (!page || !group) return;
      if (!isScrolled) {
        page.style.setProperty("--pricing-group-shift", "0px");
        return;
      }
      // Measure the group's natural unshifted position on the page.
      const prevShift = parseFloat(page.style.getPropertyValue("--pricing-group-shift")) || 0;
      const rect = group.getBoundingClientRect();
      const naturalTop = rect.top - prevShift;
      const topEdge = backBtn ? backBtn.getBoundingClientRect().bottom : 52;
      const available = window.innerHeight - topEdge;
      const targetTop = topEdge + Math.max(24, (available - rect.height) / 2);
      const shift = targetTop - naturalTop;
      page.style.setProperty("--pricing-group-shift", `${Math.round(shift)}px`);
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
    updateGroupShift(lastScrolled);
    if (lastScrolled) animateTo(0);

    function onScroll() {
      const next = window.scrollY > 24;
      if (next !== lastScrolled) {
        lastScrolled = next;
        setScrolled(next);
        animateTo(next ? 0 : HEADING_TEXT.length);
      }
      updateGroupShift(next);
    }

    function onResize() {
      updateGroupShift(lastScrolled);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      clearTimer();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      page?.style.removeProperty("--pricing-group-shift");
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
