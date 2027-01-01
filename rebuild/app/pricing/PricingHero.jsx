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
      const { lift, compensation, centered } = pricingPosition(geometry, window.scrollY);
      group.style.setProperty("--pricing-scroll-offset", compensation + "px");
      group.style.setProperty("--pricing-group-shift", -lift + "px");
      page.dataset.centered = String(centered);
    }

    function onScroll() {
      setScrolled(window.scrollY > SCROLL_THRESHOLD);
      updateGroupShift();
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
      <h1 className={styles.heroTitle}><span aria-hidden="true">/ </span>{HEADING_TEXT}</h1>
      <p className={styles.heroSubtitle}>{SUBTITLE_TEXT}</p>
    </header>
  );
}
