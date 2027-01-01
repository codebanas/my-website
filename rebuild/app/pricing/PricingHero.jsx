"use client";

import { useEffect, useRef, useState } from "react";
import { pricingPosition, SCROLL_THRESHOLD } from "./pricing-scroll.mjs";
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

    let geometry;
    function measure() {
      if (!page || !group) return;
      geometry = {
        top: group.offsetTop + page.getBoundingClientRect().top + window.scrollY,
        height: group.offsetHeight,
        viewport: window.innerHeight,
        back: backBtn?.getBoundingClientRect().bottom ?? 52,
      };
      updateGroupShift();
    }

    function updateGroupShift() {
      if (!geometry) return;
      const { lift, compensation, centered } = pricingPosition(geometry, window.scrollY);
      group.style.setProperty("--pricing-scroll-offset", compensation + "px");
      group.style.setProperty("--pricing-group-shift", -lift + "px");
      page.dataset.centered = String(centered);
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

    let lastScrolled = window.scrollY > SCROLL_THRESHOLD;
    setScrolled(lastScrolled);
    measure();
    if (lastScrolled) animateTo(0);

    function onScroll() {
      const next = window.scrollY > SCROLL_THRESHOLD;
      if (next !== lastScrolled) {
        lastScrolled = next;
        setScrolled(next);
        animateTo(next ? 0 : HEADING_TEXT.length);
      }
      updateGroupShift();
    }

    const observer = new ResizeObserver(measure);
    if (group) observer.observe(group);
    if (group?.parentElement) observer.observe(group.parentElement);
    if (backBtn) observer.observe(backBtn);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      clearTimer();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      observer.disconnect();
      group?.style.removeProperty("--pricing-group-shift");
      group?.style.removeProperty("--pricing-scroll-offset");
      if (page) delete page.dataset.centered;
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
