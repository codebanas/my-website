"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { watchSystemAppearance } from "./system-appearance.mjs";
import { lightingDefaults } from "./vayn-lighting";

const url = "https://mzfeyfnshuvtscfqwtud.supabase.co/rest/v1/site_ui_settings?id=eq.1&select=vayn_lighting";
const headers = { apikey: "sb_publishable_E7jf_ZXQvNl7ul_kPgsooQ_jo2EpEpK", "Content-Type": "application/json" };


async function readTheme(init = {}) {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(7000), ...init, headers: { ...headers, ...init.headers } });
  if (!response.ok) throw new Error("Theme request failed.");
  const rows = await response.json();
  const row = rows[0];
  if (!row?.vayn_lighting ||
      Object.keys(lightingDefaults).some(key => typeof row.vayn_lighting[key] !== typeof lightingDefaults[key])) {
    throw new Error("Site settings unavailable.");
  }
  return {
    lighting: Object.fromEntries(Object.keys(lightingDefaults).map(key => [key, row.vayn_lighting[key]])) };
}

export function usePopupTheme() {
  const [theme, setTheme] = useState("dark");
  const [lighting, setLighting] = useState(lightingDefaults);
  const applySettings = useCallback(settings => {
    setLighting(previous => Object.keys(lightingDefaults).every(key => previous[key] === settings.lighting[key]) ? previous : settings.lighting);
  }, []);
  const [loaded, setLoaded] = useState(false);
  const [available, setAvailable] = useState(false);
  useEffect(() => watchSystemAppearance(appearance => setTheme(appearance.mode)), []);
  const revision = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++revision.current;
    try {
      const next = await readTheme();
      if (request !== revision.current) return;
      applySettings(next);
      setAvailable(true);
      setLoaded(true);
    } catch {
      if (request !== revision.current) return;
      setAvailable(false);
      setLoaded(true);
    }
  }, [applySettings]);

  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(() => { if (!document.hidden) refresh(); }, 5000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      revision.current++;
    };
  }, [refresh]);

  return { theme, lighting, loaded, available };
}
