import BrandMark from "./brand-mark";
import styles from "./navigation.module.css";

export default function Navigation({ menuOpen, onMenuToggle, menuButtonRef, leftSlot, centerSlot, brandSlot, menuSlot, menuLabel = "inventory", menuPanelId = "inventory-panel", menuDisabled = false, placement = "top" }) {
  return (
    <header className={styles.header} data-placement={placement === "bottom" ? "bottom" : undefined}>
      <nav className={styles.nav} data-centered={centerSlot ? "true" : undefined} aria-label="Main navigation">
        {brandSlot ?? <a className={styles.brand} href="/" aria-label="Codebanas home">
          <span className={styles.logo}>
            <BrandMark />
          </span>
        </a>}
        {centerSlot && <div className={styles.centerControls} role="group" aria-label="Vayn tools">{centerSlot}</div>}
        <div className={styles.actions} aria-label="CLI controls">
          {leftSlot}
          {menuSlot ?? <button
            ref={menuButtonRef}
            className={styles.menuToggle}
            type="button"
            aria-label={(menuOpen ? "Close " : "Open ") + menuLabel}
            disabled={menuDisabled}
            aria-expanded={menuOpen}
            aria-controls={menuPanelId}
            onClick={onMenuToggle}
          >
            <span className={styles.menuIcon} aria-hidden="true">
              {placement === "bottom" && <>
                <img src="/nav/close-up.svg" width="20" height="2" alt="" />
                <img src="/nav/close-down.svg" width="20" height="2" alt="" />
              </>}
            </span>
          </button>}
        </div>
      </nav>
    </header>
  );
}

