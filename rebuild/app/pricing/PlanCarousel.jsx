"use client";

import { useEffect, useRef, useState } from "react";
import { planProgress } from "./pricing-swipe.mjs";
import styles from "./pricing.module.css";

export default function PlanCarousel({ names, children }) {
  const trackRef = useRef(null);
  const stepRef = useRef(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    const slides = Array.from(track.children);
    let frame = 0;
    let current = 0;

    function paint() {
      frame = 0;
      if (!stepRef.current) return;
      const progress = planProgress(track.scrollLeft, stepRef.current, slides.length);
      slides.forEach((slide, i) => {
        slide.style.setProperty("--plan-scale", progress.scales[i]);
      });
      if (current !== progress.active) {
        current = progress.active;
        setActive(current);
      }
    }

    function measure() {
      // Snap the unscaled wrapper so transforms never move the snap points.
      const step = slides.length > 1
        ? slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left
        : 0;
      stepRef.current = track.scrollWidth > track.clientWidth ? step : 0;
      if (stepRef.current) track.scrollLeft = current * step;
      cancelAnimationFrame(frame);
      paint();
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(paint);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(track);
    if (slides.length) observer.observe(slides[0]);
    track.addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  function goTo(index) {
    const left = index * stepRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trackRef.current.scrollTo({ left, behavior: reduce ? "instant" : "smooth" });
  }

  function onKeyDown(event) {
    if (!stepRef.current || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const index = active + (event.key === "ArrowLeft" ? -1 : 1);
    if (index < 0 || index >= names.length) return;
    if (event.target.closest('[role="group"]')) {
      event.target.parentElement.children[index].focus({ preventScroll: true });
    }
    goTo(index);
  }

  return (
    <section className={styles.plans} aria-label="Pricing plans" onKeyDown={onKeyDown}>
      <div className={styles.grid} ref={trackRef}>{children}</div>
      <div className={styles.pagination} role="group" aria-label="Choose a plan to view">
        {names.map((name, i) => (
          <button
            key={name}
            type="button"
            className={styles.dot}
            aria-label={`Show ${name} plan, ${i + 1} of ${names.length}`}
            aria-current={active === i ? "true" : undefined}
            onClick={() => goTo(i)}
          />
        ))}
      </div>
    </section>
  );
}
