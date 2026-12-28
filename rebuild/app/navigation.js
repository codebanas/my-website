import BrandMark from "./brand-mark";
import styles from "./navigation.module.css";

export default function Navigation({ menuOpen, onMenuToggle, menuButtonRef, leftSlot, placement = "top" }) {
  return (
    <header className={styles.header} data-placement={placement === "bottom" ? "bottom" : undefined}>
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
            aria-label={menuOpen ? "Close inventory" : "Open inventory"}
            aria-expanded={menuOpen}
            aria-controls="inventory-panel"
            onClick={onMenuToggle}
          >
            <span className={styles.menuIcon} aria-hidden="true" />
          </button>
        </div>
      </nav>
    </header>
  );
}

