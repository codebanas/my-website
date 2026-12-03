import styles from "./navigation.module.css";

export default function Navigation({ menuOpen, onMenuToggle, menuButtonRef }) {
  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main navigation">
        <a className={styles.brand} href="/">
          <span className={styles.logo}>
            <img src="/nav/logo.svg" alt="" />
          </span>
          <span>Codebanas™</span>
        </a>
        <div className={styles.actions} aria-label="CLI controls">
          <button className={styles.clear} type="button" disabled>
            <img src="/nav/clear.svg" width="12" height="12" alt="" />
            <span>Clear CLI</span>
          </button>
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
