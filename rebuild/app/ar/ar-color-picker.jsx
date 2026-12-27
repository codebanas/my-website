"use client";
import { useEffect, useRef, useState } from "react";
import { VAYN_PALETTE, setVaynColor, shadeColor, shadeRange, shadeTrack, swapVaynColors, SYSTEM_NEUTRAL, resolveColorDraft } from "./ar-color-picker.mjs";
import { watchSystemAppearance } from "../system-appearance.mjs";
import styles from "./ar-color-picker.module.css";

const assets="/ar/color-picker";
const icon=(name)=><img src={`${assets}/${name}.svg`} alt="" width="20" height="20" draggable={false}/>;
export function ArColorPicker({value,onChange,onPreview,onClose}){
  const [neutral,setNeutral]=useState("#fafafa");
  useEffect(()=>watchSystemAppearance(({foreground})=>setNeutral(foreground.toLowerCase())),[]);
  const [editing,setEditing]=useState(null);
  const [choice,setChoice]=useState(value.colorA);
  const [adjustment,setAdjustment]=useState(null);
  const {base,offset}=resolveColorDraft(choice,neutral,adjustment);
  const setOffset=delta=>setAdjustment({base,value:delta});
  const previousNeutral=useRef(neutral);
  useEffect(()=>{
    if(previousNeutral.current===neutral)return;
    previousNeutral.current=neutral;
    if(editing&&choice===SYSTEM_NEUTRAL){
      setAdjustment(null);
      onPreview(setVaynColor(value,editing,neutral,0));
    }
  },[neutral,editing,choice,value,onPreview]);
  const range=shadeRange(base);
  const closeRef=useRef(null);
  const paletteRef=useRef(null),contrastRef=useRef(null);
  const startRef=useRef(null),endRef=useRef(null);
  const restoreFocus=useRef(null);
  useEffect(()=>{closeRef.current?.focus({preventScroll:true});},[]);
  useEffect(()=>{
    if(editing)(paletteRef.current?.querySelector('[aria-pressed="true"]')??contrastRef.current)?.focus({preventScroll:true});
    else if(restoreFocus.current){(restoreFocus.current==="colorA"?startRef:endRef).current?.focus({preventScroll:true});restoreFocus.current=null;}
  },[editing]);
  function close(){
    if(editing)onPreview(value);
    onClose();
  }
  useEffect(()=>{
    const key=e=>{if(e.key==="Escape"){e.preventDefault();close();}};
    window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);
  },[editing,value,onPreview,onClose]);
  function open(key){setEditing(key);setChoice(value[key].toLowerCase()===neutral?SYSTEM_NEUTRAL:value[key]);setAdjustment(null);}
  function pick(hex,system=false){setChoice(system?SYSTEM_NEUTRAL:hex);setAdjustment(null);onPreview(setVaynColor(value,editing,hex,0));}
  function adjust(delta){setOffset(delta);onPreview(setVaynColor(value,editing,base,delta));}
  function save(){
    if(!editing)return;
    onChange(setVaynColor(value,editing,base,offset));
    restoreFocus.current=editing;setEditing(null);setOffset(0);
  }
  function swap(){
    const next=swapVaynColors(value);onChange(next);
    if(editing){
      const other=editing==="colorA"?"colorB":"colorA";
      setEditing(other);onPreview(setVaynColor(next,other,base,offset));
    }
  }
  return <section className={styles.picker} role="dialog" aria-label="Change Vayn colors" data-node-id="6292:117">
    <div className={styles.row}>
      <button type="button" className={`${styles.iconButton} ${styles.swap}`} onClick={swap} aria-label="Swap colors" title="Swap colors">{icon("swap")}</button>
      <div className={styles.colors}>
        {editing?<>
          <div ref={paletteRef} className={styles.palette} role="group" aria-label={editing==="colorA"?"Choose start color":"Choose end color"}>
            <button key={SYSTEM_NEUTRAL} type="button" className={styles.swatch} aria-pressed={base===neutral} data-neutral="true"
              aria-label={neutral==="#000000"?"Select black":"Select white"} title={neutral==="#000000"?"Black":"White"} onClick={()=>pick(neutral,true)}><span style={{backgroundColor:neutral}}/></button>
            {VAYN_PALETTE.slice(1).map(hex=><button key={hex} type="button" className={styles.swatch} aria-pressed={base===hex} aria-label={`Select ${hex}`} title={hex} onClick={()=>pick(hex)}><span style={{backgroundColor:hex}}/></button>)}
          </div>
          <input ref={contrastRef} className={styles.contrast} type="range" min={range.min} max={range.max} data-thumb={range.thumb} step="1" value={offset} aria-label="Color lightness" aria-valuetext={`${offset>0?"+":""}${offset} lightness, ${shadeColor(base,offset)}`} style={{background:shadeTrack(base)}} onChange={e=>adjust(Number(e.target.value))}/>
        </>:<div className={styles.activeColors} role="group" aria-label="Active colors">
          <button type="button" ref={startRef} className={styles.activeColor} style={{backgroundColor:value.colorA}} onClick={()=>open("colorA")} aria-label={`Edit start color ${value.colorA}`}/>
          <button type="button" ref={endRef} className={styles.activeColor} style={{backgroundColor:value.colorB}} onClick={()=>open("colorB")} aria-label={`Edit end color ${value.colorB}`}/>
        </div>}
      </div>
      {editing?<button type="button" className={`${styles.iconButton} ${styles.save}`} aria-label="Save color" title="Save color" onClick={save}>{icon("done")}</button>:<span className={styles.saveSlot} aria-hidden="true"/>}
    </div>
    <button ref={closeRef} type="button" className={`${styles.iconButton} ${styles.close}`} aria-label="Close color picker" title="Close color picker" onClick={close}>{icon("close")}</button>
  </section>;
}
