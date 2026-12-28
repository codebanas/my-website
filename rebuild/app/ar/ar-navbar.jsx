"use client";

import Navigation from "../navigation";
import styles from "../navigation.module.css";

function ToolIcon({ name, drawerOpen }) {
  if (name === "shake") {
    return (
      <span className={styles.controlIcon} aria-hidden="true" style={{ display: "grid", placeItems: "center" }}>
        <span style={{
          display: "block", width: 18.0021, height: 19.5,
          transform: "rotate(-18deg)", backgroundColor: "currentColor",
          mask: 'url("/nav/shake-4910-25.svg") center / contain no-repeat',
          WebkitMask: 'url("/nav/shake-4910-25.svg") center / contain no-repeat'
        }} />
      </span>
    );
  }
  return (
    <svg className={styles.controlIcon} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === "scan" && (
        <g transform="translate(12 12) scale(1.08) translate(-12 -12)" strokeWidth="1.85">
          <path d="M3.75 7.5V6a2.25 2.25 0 0 1 2.25-2.25h1.5M16.5 3.75H18A2.25 2.25 0 0 1 20.25 6v1.5M20.25 16.5V18A2.25 2.25 0 0 1 18 20.25h-1.5M7.5 20.25H6A2.25 2.25 0 0 1 3.75 18v-1.5" />
          <path d="M7.5 12V6.75h9v2.25M16.5 12v5.25h-9V15M3.75 12h16.5" />
        </g>
      )}
      {name === "drawer" && (
        <g transform="translate(12 12) scale(1.1) translate(-12 -12)" strokeWidth="1.82">
          <rect x="4" y="13" width="16" height="7" rx="2" />
          <path d={drawerOpen ? "M8 5L12 9L16 5" : "M8 9L12 5L16 9"} />
        </g>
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
            <ToolIcon name="shake" />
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
