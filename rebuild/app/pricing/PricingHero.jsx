"use client";

import { useEffect, useState } from "react";
import { pricingPosition, SCROLL_THRESHOLD } from "./pricing-scroll.mjs";
import styles from "./pricing.module.css";

const HEADING_TEXT = "POWER UP BANAS";
const SUBTITLE_TEXT = "Start free with the essentials. Upgrade when you want more.";

export default function PricingHero() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const page = document.querySelector("[data-pricing-page]");
    const group = document.querySelector("[data-pricing-group]");
    const backBtn = document.querySelector("[data-pricing-back]");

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
      if (!desktopSpring.matches) {
        group?.style.removeProperty("--pricing-scroll-offset");
        group?.style.removeProperty("--pricing-group-shift");
        if (page) delete page.dataset.centered;
        return;
      }
      const { lift, compensation, centered } = pricingPosition(geometry, window.scrollY);
      group.style.setProperty("--pricing-scroll-offset", compensation + "px");
      group.style.setProperty("--pricing-group-shift", -lift + "px");
      page.dataset.centered = String(centered);
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktopSpring = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 961px)");
    const plusCard = page?.querySelector('[data-plan="plus"]');
    const crownCard = page?.querySelector('[data-plan="pro"]');
    let lastScrollY = window.scrollY;
    let lastTime = performance.now();
    let rafId = 0;
    const springs = {
      plus: { y: 0, v: 0, k: 260, d: 11, el: plusCard, prop: "--pricing-plus-y", rot: "--pricing-plus-r", tilt: 0.4, impulse: 1.0 },
      crown: { y: 0, v: 0, k: 210, d: 10, el: crownCard, prop: "--pricing-crown-y", rot: "--pricing-crown-r", tilt: -0.35, impulse: 1.15 },
    };

    function stepSprings(now) {
      rafId = 0;
      const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      let active = false;
      for (const s of Object.values(springs)) {
        const accel = -s.k * s.y - s.d * s.v;
        s.v += accel * dt;
        s.y += s.v * dt;
        if (Math.abs(s.y) > 0.05 || Math.abs(s.v) > 0.05) {
          active = true;
        } else {
          s.y = 0;
          s.v = 0;
        }
        s.el?.style.setProperty(s.prop, s.y.toFixed(2) + "px");
        s.el?.style.setProperty(s.rot, (s.y * s.tilt).toFixed(2) + "deg");
      }
      if (active) rafId = requestAnimationFrame(stepSprings);
    }

    function nudgeSprings(dy) {
      if (reduceMotion.matches || !desktopSpring.matches || Math.abs(dy) < 0.5) return;
      const clamped = Math.max(-48, Math.min(48, dy));
      for (const s of Object.values(springs)) {
        s.v = Math.max(-320, Math.min(320, s.v + clamped * 5.2 * s.impulse));
      }
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(stepSprings);
      }
    }

    function onScroll() {
      const y = window.scrollY;
      const dy = y - lastScrollY;
      lastScrollY = y;
      setScrolled(y > SCROLL_THRESHOLD);
      updateGroupShift();
      nudgeSprings(dy);
    }

    measure();
    setScrolled(window.scrollY > SCROLL_THRESHOLD);

    const observer = new ResizeObserver(measure);
    if (group) observer.observe(group);
    if (group?.parentElement) observer.observe(group.parentElement);
    if (backBtn) observer.observe(backBtn);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      observer.disconnect();
      group?.style.removeProperty("--pricing-group-shift");
      group?.style.removeProperty("--pricing-scroll-offset");
      if (page) delete page.dataset.centered;
      for (const s of Object.values(springs)) {
        s.el?.style.removeProperty(s.prop);
        s.el?.style.removeProperty(s.rot);
      }
    };
  }, []);

  return (
    <header className={styles.hero} data-scrolled={scrolled}>
      <h1 className={styles.heroTitle}>{HEADING_TEXT}</h1>
      <p className={styles.heroSubtitle}>{SUBTITLE_TEXT}</p>
    </header>
  );
}
