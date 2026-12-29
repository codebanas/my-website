"use client";

import Navigation from "../navigation";
import styles from "../navigation.module.css";

function ToolIcon({ name, drawerOpen }) {
  return (
    <svg className={styles.controlIcon} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === "paintbrush" && (
        <>
          <path d="M5 3H7.5L9 5.4L10.5 3H19V10.5C19 12.4 17.2 12.8 15.2 13.3C13.3 13.8 13 14.9 13.5 16.5L14.3 19.2C14.7 20.6 13.6 21 12 21C10.4 21 9.3 20.6 9.7 19.2L10.5 16.5C11 14.9 10.7 13.8 8.8 13.3C6.8 12.8 5 12.4 5 10.5Z" />
          <path d="M5 10.5H19" />
        </>
      )}
      {name === "scan" && (
        <>
          <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
          <rect x="8" y="7" width="8" height="10" rx="1.5" />
          <path d="M5 12h14" />
        </>
      )}
      {name === "drawer" && (
        <>
          <rect x="4" y="13" width="16" height="7" rx="2" />
          <path d={drawerOpen ? "M8 5L12 9L16 5" : "M8 9L12 5L16 9"} />
        </>
      )}
    </svg>
  );
}

export function ArNavbar({ drawerOpen, drawerReady, onDrawerToggle, onShake, shakeReady, motionPrompt }) {
  return (
    <Navigation placement="bottom" menuOpen={false} onMenuToggle={() => { window.location.href = "/"; }}
      centerSlot={
        <>
          <button type="button" className={styles.controlToggle} onClick={onShake} disabled={!shakeReady}
            aria-label={motionPrompt ? "Enable shake for random colors" : "Randomize Vayn colors"}
            title={motionPrompt ? "Enable shake for random colors" : "Randomize colors"}>
            <ToolIcon name="paintbrush" />
          </button>
          <button type="button" className={styles.controlToggle} disabled aria-label="Scan — camera AR coming later" title="Camera AR coming later">
            <ToolIcon name="scan" />
          </button>
          <button type="button" className={styles.controlToggle} onClick={onDrawerToggle} disabled={!drawerReady}
            aria-label={drawerOpen ? "Close Vayn controls" : "Open Vayn controls"}
            aria-expanded={drawerOpen} aria-controls={drawerReady ? "vayn-controls-drawer" : undefined}
            title={drawerOpen ? "Close controls" : "Open controls"}>
            <ToolIcon name="drawer" drawerOpen={drawerOpen} />
          </button>
        </>
      }
    />
  );
}
