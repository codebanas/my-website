"use client";

import { useEffect } from "react";

export default function ThemeFavicon() {
  useEffect(() => {
    const theme = window.matchMedia("(prefers-color-scheme: dark)");

    function updateFavicon() {
      const favicon = document.head.querySelector('link[rel="icon"][type="image/svg+xml"]');
      if (favicon) {
        favicon.href = theme.matches ? "/favicon-dark.svg" : "/favicon-light.svg";
      }
    }

    updateFavicon();
    theme.addEventListener("change", updateFavicon);
    return () => theme.removeEventListener("change", updateFavicon);
  }, []);

  return null;
}
