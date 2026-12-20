import styles from "./status-badge.module.css";

const icons = {
  warning: <><path d="M10.3 3.9 2.5 17.5A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.5L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 3h.01" /></>,
  success: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
  error: <><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6m0-6-6 6" /></>,
};

/**
 * @param {{ variant: "warning" | "success" | "error", label?: string, children?: import("react").ReactNode, className?: string }} props
 */
export default function StatusBadge({ variant = "warning", label, children, className = "" }) {
  return (
    <span className={[styles.badge, className].filter(Boolean).join(" ")} data-variant={variant}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {icons[variant]}
      </svg>
      <span>{label ?? children}</span>
    </span>
  );
}
