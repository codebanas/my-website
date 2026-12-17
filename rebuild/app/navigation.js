import BrandMark from "./brand-mark";
import styles from "./navigation.module.css";

export default function Navigation({ menuOpen, onMenuToggle, menuButtonRef, accountAction }) {
  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main navigation">
        <a className={styles.brand} href="/">
          <span className={styles.logo}>
            <BrandMark />
          </span>
          <span>Codebanas</span>
        </a>
        <div className={styles.actions} aria-label="CLI controls">
          {accountAction}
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
              <img src="/nav/close-up.svg" alt="" />
              <img src="/nav/close-down.svg" alt="" />
            </span>
          </button>
        </div>
      </nav>
    </header>
  );
}

