import BrandMark from "./brand-mark";
import styles from "./navigation.module.css";

export default function Navigation({ menuOpen, onMenuToggle, menuButtonRef, leftSlot }) {
  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main navigation">
        <div className={styles.brandGroup}>
          <a className={styles.brand} href="/" aria-label="Codebanas home">
            <span className={styles.logo}>
              <BrandMark />
            </span>
          </a>
          {leftSlot}
        </div>
        <div className={styles.actions} aria-label="CLI controls">
          <button
            ref={menuButtonRef}
            className={styles.menuToggle}
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="cli-menu"
            onClick={onMenuToggle}
          >
            <span className={styles.menuIcon} aria-hidden="true">
              <img src="/nav/close-up.svg" width="16" height="1.6" alt="" />
              <img src="/nav/close-down.svg" width="16" height="1.6" alt="" />
            </span>
          </button>
        </div>
      </nav>
    </header>
  );
}

