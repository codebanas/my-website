"use client";
import { useEffect, useRef } from "react";
import { DEFAULT_APPEARANCE, FUR_PRESETS, SURFACE_OPTIONS, selectFurPreset } from "./ar-appearance.mjs";
import styles from "./ar-appearance-controls.module.css";

const modes=SURFACE_OPTIONS;
const colors=[["original","Original"],["solid","Solid"],["gradient","Gradient"]];
const gradientStyles=[["linear","Linear"],["radial","Radial"],["diamond","Diamond"]];
const qualities=[["auto","Auto"],["low","Low"],["balanced","Balanced"],["high","High"]];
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
  const advanced=FUR_PRESETS[value.mode];
  const fur=value.mode!=="rubber",gradient=value.colorMode==="gradient",color=value.colorMode!=="original";
  // CSS 0deg points upward, matching the shader's gradient direction.
  const swatch=gradient
    ? value.gradientStyle==="radial"
      ? `radial-gradient(circle,${value.colorA} 0%,color-mix(in srgb,${value.colorA},${value.colorB}) ${value.midpoint}%,${value.colorB} 100%)`
      : `linear-gradient(${value.angle}deg,${value.colorA} 0%,color-mix(in srgb,${value.colorA},${value.colorB}) ${value.midpoint}%,${value.colorB} 100%)`
    : value.colorMode==="solid"?value.colorA:DEFAULT_APPEARANCE.colorA;
  return <section className={styles.panel} role="dialog" aria-label="Robot appearance settings">
    <header className={styles.header}>
      <h2>Appearance</h2>
      <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label="Close appearance settings">×</button>
    </header>
    <div className={styles.scroll}>
      <Choice label="Surface" options={modes} value={value.mode} change={v=>{if(v!==value.mode)onChange(selectFurPreset(value,v));}}/>
      {fur&&<>
        <Range label="Fur length" value={value.length} change={v=>set("length",v)}/>
        <Range label="Fur density" value={value.density} change={v=>set("density",v)}/>
        <Choice label="Fur quality" options={qualities} value={value.quality} change={v=>set("quality",v)}/>
        <label className={styles.toggle}><span>Fur movement</span><input type="checkbox" checked={value.motion} onChange={e=>set("motion",e.target.checked)}/></label>
        {advanced&&<>
          <Range label="Texture detail" value={value.furDetail} change={v=>set("furDetail",v)}/>
          {(value.mode==="shaggy"||value.mode==="mohair")&&<Range label="Groom direction" value={value.furDirection} max={360} unit="°" change={v=>set("furDirection",v)}/>}
          <Range label="Fur sheen" value={value.furShine} change={v=>set("furShine",v)}/>
          {value.motion&&<Range label="Movement strength" value={value.furSway} change={v=>set("furSway",v)}/>}
          <button type="button" className={styles.textButton} onClick={()=>onChange(selectFurPreset(value,value.mode))}>Reset fur settings</button>
        </>}
      </>}
      <Choice label="Color" options={colors} value={value.colorMode} change={v=>set("colorMode",v)}/>
      {color&&<>
        <div className={styles.swatch} style={{background:swatch}} aria-label="Selected color preview"/>
        <div className={styles.colorRow}>
          <ColorField label={gradient?"Start color":"Body color"} value={value.colorA} change={v=>set("colorA",v)}/>
          {gradient&&<ColorField label="End color" value={value.colorB} change={v=>set("colorB",v)}/>}
        </div>
        <div className={styles.palette} role="group" aria-label="Color presets">
          {presets.map(hex=><button key={hex} type="button" style={{background:hex}} className={styles.preset} aria-label={`Use ${hex} as ${gradient?"start":"body"} color`} aria-pressed={value.colorA===hex} onClick={()=>set("colorA",hex)}/>)}
        </div>
        {gradient&&<>
          <Choice label="Gradient style" options={gradientStyles} value={value.gradientStyle} change={v=>set("gradientStyle",v)}/>
          {value.gradientStyle==="linear"&&<Range label="Gradient direction" value={value.angle} max={360} unit="°" change={v=>set("angle",v)}/>}
          <Range label="Color balance" value={value.midpoint} min={10} max={90} change={v=>set("midpoint",v)}/>
          <button type="button" className={styles.textButton} onClick={()=>onChange({...value,colorA:value.colorB,colorB:value.colorA})}>Swap colors</button>
        </>}
      </>}
    </div>
    <footer className={styles.footer}>
      <button type="button" className={styles.reset} onClick={()=>onChange({...DEFAULT_APPEARANCE})}>Reset look</button>
      <button type="button" className={styles.done} onClick={onClose}>Done</button>
    </footer>
  </section>;
}
