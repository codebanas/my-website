"use client";
import { useEffect } from "react";
import { watchSystemAppearance } from "./system-appearance.mjs";
export default function ThemeFavicon() {
  useEffect(() => watchSystemAppearance(({mode}) => {
    const favicon = document.head.querySelector('link[rel="icon"][type="image/svg+xml"]');
    if (favicon) favicon.href = mode === "dark" ? "/favicon-dark.svg?v=6212-12-padded-v2" : "/favicon-light.svg?v=6212-12-padded-v2";
  }), []);
  return null;
}
