import BrandMark from "./brand-mark";
import styles from "./navigation.module.css";

export default function Navigation({ menuOpen, onMenuToggle, menuButtonRef, leftSlot }) {
  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main navigation">
        <a className={styles.brand} href="/" aria-label="Codebanas home">
          <span className={styles.logo}>
            <BrandMark />
          </span>
        </a>
        <div className={styles.actions} aria-label="CLI controls">
          {leftSlot}
          <button
            ref={menuButtonRef}
            className={styles.menuToggle}
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="cli-menu"
            onClick={onMenuToggle}
          >
            <span className={styles.menuIcon} aria-hidden="true" />
          </button>
        </div>
      </nav>
    </header>
  );
}

