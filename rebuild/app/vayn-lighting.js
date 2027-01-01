"use client";

import { useState } from "react";

export const lightingDefaults = {
  "face": "#19b87a",
  "edge": "#ffffff",
  "key": "#ffffff",
  "shade": "#000000",
  "rim": "#ffffff",
  "glow": "#ffffff",
  "backdrop": "#b8c8ff",
  "brightness": 5,
  "edgeBrightness": 0,
  "opacity": 100,
  "keyStrength": 25,
  "shadeStrength": 100,
  "angle": 181,
  "spread": 10,
  "rimStrength": 0,
  "rimWidth": 1,
  "glowStrength": 0,
  "glowRadius": 0,
  "glowX": 0,
  "glowY": 0,
  "backdropStrength": 0,
  "backdropSize": 20
};

const lightingGroups = [
  ["Surface", [
    ["face", "Face color"], ["edge", "Edge color"], ["brightness", "Face brightness", 0, 130, "%"],
    ["edgeBrightness", "Edge brightness", 0, 150, "%"], ["opacity", "Opacity", 10, 100, "%"],
  ]],
  ["Directional light", [
    ["key", "Light color"], ["keyStrength", "Light strength", 0, 100, "%"],
    ["shade", "Shadow color"], ["shadeStrength", "Shadow strength", 0, 100, "%"],
    ["angle", "Direction", 0, 360, "°"], ["spread", "Spread", 10, 140, "%"],
  ]],
  ["Rim and glow", [
    ["rim", "Rim color"], ["rimStrength", "Rim strength", 0, 100, "%"], ["rimWidth", "Rim width", 1, 8, "px"],
    ["glow", "Glow color"], ["glowStrength", "Glow strength", 0, 100, "%"],
    ["glowRadius", "Glow radius", 0, 40, "px"], ["glowX", "Glow offset X", -24, 24, "px"],
    ["glowY", "Glow offset Y", -24, 24, "px"],
  ]],
  ["Backdrop", [
    ["backdrop", "Backdrop color"], ["backdropStrength", "Backdrop strength", 0, 65, "%"],
    ["backdropSize", "Backdrop size", 20, 100, "%"],
  ]],
];

export function LightingSettings({ lighting, onChange, onReset, onClose }) {
  const [copyStatus, setCopyStatus] = useState("");
  const [showValues, setShowValues] = useState(false);
  const values = JSON.stringify(lighting, null, 2);

  async function copySettings() {
    try {
      await navigator.clipboard.writeText(values);
      setCopyStatus("Settings copied");
    } catch {
      setShowValues(true);
      setCopyStatus("Select and copy the settings below");
    }
  }

  return (
    <aside className="vayn-lighting-settings" aria-label="Banas lighting settings" style={{
      width: "min(320px, calc(100vw - 60px))", maxHeight: "calc(100dvh - 152px)",
      overflow: "auto", boxSizing: "border-box", padding: 4,
      color: "var(--color-text)", fontSize: "var(--font-size-12)",
    }}>
      <style>{`@media (max-width: 600px) { .vayn-lighting-settings { max-height: min(48dvh, 360px) !important; } }`}</style>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <h2 style={{ fontSize: "var(--heading-size)", margin: 0 }}>Banas lighting</h2>
        <button type="button" onClick={onClose}>Back</button>
      </div>
      <p style={{ color: "var(--color-secondary-text)", margin: "8px 0" }}>Preview only · Live publishing requires private Editor access.</p>
      {lightingGroups.map(([label, controls], index) => (
        <details key={label} open={index === 0 ? true : undefined} style={{ marginBlock: 12 }}>
          <summary style={{ cursor: "var(--cursor-clickable)", fontSize: "var(--heading-size)", fontWeight: "var(--heading-weight)", lineHeight: "var(--heading-line-height)" }}>{label}</summary>
          {controls.map(([key, name, min, max, unit]) => (
            <label key={key} style={{
              display: "grid", gridTemplateColumns: "minmax(0, 1fr) 108px 36px",
              alignItems: "center", gap: 8, marginTop: 8,
            }}>
              {name}
              <input
                type={unit ? "range" : "color"} min={min} max={max} value={lighting[key]}
                onChange={event => {
                  setCopyStatus("");
                  onChange(key, unit ? Number(event.target.value) : event.target.value);
                }}
                style={{ width: unit ? "100%" : 32, margin: 0, accentColor: "var(--color-vayn-accent)" }}
              />
              <span aria-hidden="true" style={{ textAlign: "right" }}>{unit && lighting[key] + unit}</span>
            </label>
          ))}
        </details>
      ))}
      <div style={{ display: "flex", gap: 12 }}>
        <button type="button" onClick={copySettings}>Copy settings</button>
        <button type="button" onClick={() => { setCopyStatus(""); onReset(); }}>Reset</button>
      </div>
      <div role="status" style={{ marginTop: copyStatus ? 8 : 0 }}>{copyStatus}</div>
      {showValues && <textarea aria-label="Lighting values" readOnly value={values} rows={6}
        onFocus={event => event.target.select()} style={{ width: "100%", marginTop: 8 }} />}
    </aside>
  );
}

