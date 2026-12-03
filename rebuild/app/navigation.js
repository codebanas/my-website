import styles from "./navigation.module.css";

export default function Navigation() {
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
            <img src="/nav/clear.svg" alt="" />
            <span>Clear CLI</span>
          </button>
          <button className={styles.close} type="button" aria-label="Close CLI" disabled>
            <span className={styles.cross}>
              <img src="/nav/close-up.svg" alt="" />
              <img src="/nav/close-down.svg" alt="" />
            </span>
          </button>
        </div>
      </nav>
    </header>
  );
}
