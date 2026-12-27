"use client";

import { useCallback, useRef, useState } from "react";
import { createHeadPoseController, HEAD_POSES } from "./head-pose-controller.mjs";
import styles from "./ar-head-controls.module.css";

export function useArHeadControls() {
  const controller = useRef(null);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState("neutral");

  const attach = useCallback(model => {
    controller.current?.reset();
    controller.current = createHeadPoseController(model);
    setReady(!!controller.current);
    setSelected("neutral");
  }, []);

  const reset = useCallback(() => {
    controller.current?.reset();
    setSelected("neutral");
  }, []);

  const detach = useCallback(() => {
    controller.current?.reset();
    controller.current = null;
    setReady(false);
    setSelected("neutral");
  }, []);

  const beforeMixer = useCallback(() => controller.current?.beforeMixer(), []);
  const afterMixer = useCallback(delta => controller.current?.afterMixer(delta), []);

  const select = useCallback(id => {
    const c = controller.current;
    if (!c) return;
    const next = c.selected === id ? "neutral" : id;
    const instant = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (c.setPose(next, instant)) setSelected(next);
  }, []);

  return { ready, selected, attach, detach, reset, beforeMixer, afterMixer, select };
}

export function ArHeadControls({ ready, selected, onSelect, disabled = false }) {
  return (
    <section className={styles.section} aria-label="Head controls">
      <h2 className={styles.heading}>Head</h2>
      <div className={styles.row} role="group" aria-label="Head direction">
        {HEAD_POSES.map(pose => (
          <button
            key={pose.id}
            type="button"
            className={styles.chip}
            aria-label={pose.description}
            aria-pressed={selected === pose.id}
            disabled={disabled || !ready}
            onClick={() => onSelect(pose.id)}
          >
            {pose.label}
          </button>
        ))}
      </div>
    </section>
  );
}
