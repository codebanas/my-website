"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { lightingDefaults } from "./vayn-lighting";

const url = "https://mzfeyfnshuvtscfqwtud.supabase.co/rest/v1/site_ui_settings?id=eq.1&select=popup_theme,typebox_trigger,vayn_lighting";
const headers = { apikey: "sb_publishable_E7jf_ZXQvNl7ul_kPgsooQ_jo2EpEpK", "Content-Type": "application/json" };
const validTheme = value => value === "light" || value === "dark";

async function readTheme(init = {}) {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(7000), ...init, headers: { ...headers, ...init.headers } });
  if (!response.ok) throw new Error("Theme request failed.");
  const rows = await response.json();
  if (!validTheme(rows?.[0]?.popup_theme)) throw new Error("Theme setting unavailable.");
  const row = rows[0];
  if (typeof row.typebox_trigger !== "boolean" || !row.vayn_lighting ||
      Object.keys(lightingDefaults).some(key => typeof row.vayn_lighting[key] !== typeof lightingDefaults[key])) {
    throw new Error("Site settings unavailable.");
  }
  return { theme: row.popup_theme, typeboxTrigger: row.typebox_trigger,
    lighting: Object.fromEntries(Object.keys(lightingDefaults).map(key => [key, row.vayn_lighting[key]])) };
}

export function usePopupTheme() {
  const [theme, setTheme] = useState("light");
  const [typeboxTrigger, setTypeboxTrigger] = useState(true);
  const [lighting, setLighting] = useState(lightingDefaults);
  const applySettings = useCallback(settings => {
    setTypeboxTrigger(settings.typeboxTrigger);
    setLighting(previous => Object.keys(lightingDefaults).every(key => previous[key] === settings.lighting[key]) ? previous : settings.lighting);
  }, []);
  const [loaded, setLoaded] = useState(false);
  const [available, setAvailable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const current = useRef("light");
  const pending = useRef(false);
  const revision = useRef(0);

  const refresh = useCallback(async () => {
    if (pending.current) return;
    const request = ++revision.current;
    try {
      const next = await readTheme();
      if (request !== revision.current || pending.current) return;
      current.current = next.theme;
      setTheme(next.theme);
      applySettings(next);
      setAvailable(true);
      setLoaded(true);
    } catch {
      if (request !== revision.current || pending.current) return;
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

  const toggle = async () => {
    if (!available || pending.current) return;
    const previous = current.current;
    const next = previous === "light" ? "dark" : "light";
    pending.current = true;
    revision.current++;
    setSaving(true);
    setError("");
    setTheme(next);
    try {
      const saved = await readTheme({
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ popup_theme: next }),
      });
      if (saved.theme !== next) throw new Error("Theme was not saved.");
      current.current = saved.theme;
      setTheme(saved.theme);
      applySettings(saved);
    } catch {
      setTheme(previous);
      setError("Couldn't publish. Try again.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };

  return { theme, typeboxTrigger, lighting, loaded, available, saving, error, toggle };
}
