"use client";

import Navigation from "../navigation";
import styles from "../navigation.module.css";

function ToolIcon({ name, drawerOpen }) {
  return (
    <svg className={styles.controlIcon} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === "shake" && (
        <path transform="scale(.25)" fill="currentColor" fillRule="evenodd" stroke="none"
          d="M49.58 8.50 L53.50 8.08 L56.50 9.05 L58.54 10.50 L60.72 13.50 L77.67 67.50 L78.12 71.50 L76.97 75.50 L73.50 78.90 L45.50 87.80 L42.50 87.92 L39.50 86.95 L37.50 85.50 L35.32 82.50 L18.33 28.50 L17.88 24.50 L19.03 20.50 L22.50 17.09 Z M50.50 14.47 L25.50 22.32 L24.15 23.50 L23.91 24.50 L24.30 27.50 L40.24 78.50 L41.50 81.01 L43.50 81.95 L70.50 73.67 L71.84 72.50 L72.09 71.50 L71.70 68.50 L55.77 17.50 L54.95 15.50 L53.50 14.19 Z M71.47 21.50 L72.50 21.00 L74.50 21.11 L75.93 22.50 L76.67 24.50 L84.81 50.50 L85.23 53.50 L84.98 54.50 L83.50 55.87 L81.50 55.93 L79.31 53.50 L70.27 24.50 L70.22 23.50 Z M11.81 40.50 L14.50 39.83 L15.50 40.13 L16.59 41.50 L25.74 70.50 L25.72 72.50 L24.50 73.98 L22.50 74.44 L20.72 73.50 L20.02 72.50 L11.17 44.50 L11.03 41.50 Z M56.30 66.50 L59.50 65.82 L61.27 66.50 L62.23 68.50 L61.77 70.50 L59.50 71.87 L52.50 73.99 L50.50 74.40 L48.20 73.50 L47.43 71.50 L48.50 69.16 Z" />
      )}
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
