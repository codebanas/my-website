import styles from "./command.module.css";

export default function HomePage() {
  return (
    <main>
      <section className={styles.panel} aria-label="Codebanas CLI">
        <div className={styles.controls}>
          <input
            className={styles.input}
            aria-label="Type command"
            placeholder="/Type Command"
            autoComplete="off"
            spellCheck={false}
          />
          <button className={styles.submit} type="button" aria-label="Run command" disabled>
            <img src="/cli/submit.svg" width="32" height="32" alt="" />
          </button>
        </div>
        <footer className={styles.footer}>
          <p>
            By using the Codebanas CLI, you agree to the <strong>Terms of Use</strong>.
            {" "}Our <strong>Privacy Policy</strong> explains how we handle your information.
          </p>
          <p className={styles.version}>Version 1.0</p>
        </footer>
      </section>
    </main>
  );
}
