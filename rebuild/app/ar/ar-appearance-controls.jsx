"use client";
import { useEffect, useRef } from "react";
import { DEFAULT_APPEARANCE, randomGradientColors } from "./ar-appearance.mjs";
import styles from "./ar-appearance-controls.module.css";

import { COLOR_STYLE_OPTIONS, colorPatternPreview } from "./ar-color-patterns.mjs";
const gradientStyles=COLOR_STYLE_OPTIONS;
const presets=["#a84032","#f2bf9b","#f2eae1","#6f94e0","#91c6ac","#c5a3ed","#252a32"];
function Choice({label,options,value,change}){
  return <div className={styles.field}>
    <span className={styles.label}>{label}</span>
    <div className={styles.chips} role="group" aria-label={label}>{options.map(([id,name])=>
      <button type="button" key={id} className={styles.chip} aria-pressed={id===value} onClick={()=>change(id)}>{name}</button>
    )}</div>
  </div>;
}
function Range({label,value,min=0,max=100,unit="%",change}){
  return <label className={styles.field}>
    <span className={styles.line}><span className={styles.label}>{label}</span><output>{Math.round(value)}{unit}</output></span>
    <input className={styles.range} type="range" min={min} max={max} value={value} onChange={e=>change(Number(e.target.value))}/>
  </label>;
}
function ColorField({label,value,change}){
  return <label className={styles.colorField}>
    <input type="color" aria-label={label} value={value} onChange={e=>change(e.target.value)}/>
    <span><span className={styles.label}>{label}</span><span className={styles.hex}>{value.toUpperCase()}</span></span>
  </label>;
}
export function ArAppearancePanel({open,value,onChange,onClose}){
  const closeRef=useRef(null);
  useEffect(()=>{
    if(!open)return;
    closeRef.current?.focus({preventScroll:true});
    const key=e=>{if(e.key==="Escape")onClose();};
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[open,onClose]);
  if(!open)return null;
  const set=(key,next)=>onChange({...value,[key]:next});
  const midColor=`color-mix(in srgb, ${value.colorA}, ${value.colorB})`;
  const stops=`${value.colorA} 0%,${midColor} ${value.midpoint}%,${value.colorB} 100%`;
  const swatch=colorPatternPreview(value)??(value.gradientStyle==="linear"
    ? `linear-gradient(${value.angle}deg,${stops})`
    : `radial-gradient(circle,${stops})`);
  const reset=()=>onChange({...value,colorA:DEFAULT_APPEARANCE.colorA,colorB:DEFAULT_APPEARANCE.colorB,gradientStyle:DEFAULT_APPEARANCE.gradientStyle,angle:DEFAULT_APPEARANCE.angle,midpoint:DEFAULT_APPEARANCE.midpoint});
  return <section className={styles.panel} role="dialog" aria-label="Robot appearance settings">
    <header className={styles.header}>
      <h2>Appearance</h2>
      <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label="Close appearance settings">×</button>
    </header>
    <div className={styles.scroll}>
      <div className={styles.swatch} style={{background:swatch}} aria-label="Selected color preview"/>
      <div className={styles.colorRow}>
        <ColorField label="Start color" value={value.colorA} change={v=>set("colorA",v)}/>
        <ColorField label="End color" value={value.colorB} change={v=>set("colorB",v)}/>
      </div>
      <div className={styles.palette} role="group" aria-label="Start color presets">
        {presets.map(hex=><button key={hex} type="button" style={{background:hex}} className={styles.preset} aria-label={`Use ${hex} as start color`} aria-pressed={value.colorA===hex} onClick={()=>set("colorA",hex)}/>)}
      </div>
      <Choice label="Gradient style" options={gradientStyles} value={value.gradientStyle} change={v=>set("gradientStyle",v)}/>
      {value.gradientStyle==="linear"&&<Range label="Gradient direction" value={value.angle} max={360} unit="°" change={v=>set("angle",v)}/>}
      <Range label="Color balance" value={value.midpoint} min={10} max={90} change={v=>set("midpoint",v)}/>
      <div className={styles.gradientActions}>
        <button type="button" className={styles.chip} onClick={()=>onChange({...value,...randomGradientColors()})}>Randomize colors</button>
        <button type="button" className={styles.chip} onClick={()=>onChange({...value,colorA:value.colorB,colorB:value.colorA})}>Swap colors</button>
      </div>
    </div>
    <footer className={styles.footer}>
      <button type="button" className={styles.reset} onClick={reset}>Reset gradient</button>
      <button type="button" className={styles.done} onClick={onClose}>Done</button>
    </footer>
  </section>;
}
