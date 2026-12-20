// Shared decorative treatment for CLI, account and Editor error messages.
export function formatErrorMessage(message) {
  const text = String(message ?? "").trim().replace(/^\/{4}\s*|\s*\/{4}$/g, "").trim().replace(/^\|\s*/, "");
  return `//// ${text} ////`;
}
