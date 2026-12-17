"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const url = "https://mzfeyfnshuvtscfqwtud.supabase.co/rest/v1/site_ui_settings?id=eq.1&select=popup_theme";
const headers = { apikey: "sb_publishable_E7jf_ZXQvNl7ul_kPgsooQ_jo2EpEpK", "Content-Type": "application/json" };
const validTheme = value => value === "light" || value === "dark";

async function readTheme(init = {}) {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(7000), ...init, headers: { ...headers, ...init.headers } });
  if (!response.ok) throw new Error("Theme request failed.");
  const rows = await response.json();
  if (!validTheme(rows?.[0]?.popup_theme)) throw new Error("Theme setting unavailable.");
  return rows[0].popup_theme;
}

export function usePopupTheme(active) {
  const [theme, setTheme] = useState("light");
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
      current.current = next;
      setTheme(next);
      setAvailable(true);
      setLoaded(true);
    } catch {
      if (request !== revision.current || pending.current) return;
      setAvailable(false);
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    const timer = active ? window.setInterval(refresh, 5000) : null;
    return () => {
      window.removeEventListener("focus", refresh);
      if (timer !== null) window.clearInterval(timer);
      revision.current++;
    };
  }, [active, refresh]);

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
      if (saved !== next) throw new Error("Theme was not saved.");
      current.current = saved;
      setTheme(saved);
    } catch {
      setTheme(previous);
      setError("Couldn't publish. Try again.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };

  return { theme, loaded, available, saving, error, toggle };
}
