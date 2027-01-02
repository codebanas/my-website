"use client";

import { useEffect, useState } from "react";
import { studioHeadingFrames } from "../ar/ar-studio-hero.mjs";
import styles from "./checkout.module.css";

const WORDS = ["ALMOST", "THERE"];
const HOLD_MS = 2200;
const FRAME_MS = 45;

export default function CheckoutAlmostThere() {
  const [text, setText] = useState(WORDS[0]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) {
      setText("ALMOST THERE");
      return;
    }

    let cancelled = false;
    let index = 0;
    let timer = 0;

    function runCycle() {
      if (cancelled) return;
      const current = WORDS[index];
      const nextIndex = (index + 1) % WORDS.length;
      const next = WORDS[nextIndex];
      const frames = studioHeadingFrames(current, next);
      let step = 0;

      function advance() {
        if (cancelled) return;
        if (step >= frames.length) {
          index = nextIndex;
          timer = window.setTimeout(runCycle, HOLD_MS);
          return;
        }
        setText(frames[step].text);
        step += 1;
        timer = window.setTimeout(advance, FRAME_MS);
      }

      advance();
    }

    timer = window.setTimeout(runCycle, HOLD_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className={styles.almostThere} aria-hidden="true">
      {text || "\u00A0"}
    </div>
  );
}
