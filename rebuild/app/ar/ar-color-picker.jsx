"use client";
import { useEffect, useRef, useState } from "react";
import { VAYN_PALETTE, shadeColor, shadeTrack, swapVaynColors, isNeutralColor, neutralSlider, neutralColorAt } from "./ar-color-picker.mjs";
import styles from "./ar-color-picker.module.css";
import { STUDIO_COLOR_STYLES } from "./ar-color-patterns.mjs";

const assets="/ar/color-picker";
const icon=(name)=><img src={`${assets}/${name}.svg`} alt="" width="20" height="20" draggable={false}/>;
export function ArColorPicker({value,onChange,onPreview,onClose}){
  // Use the same physical white swatch in both appearances.
  const neutral=neutralColorAt(0);
  const [editing,setEditing]=useState(null);
  const [base,setBase]=useState(value.colorA.toLowerCase());
  const [offset,setOffset]=useState(0);
  const isNeutral=isNeutralColor(base);
  const selectedColor=isNeutral?base:shadeColor(base,offset);
  const range=isNeutral?neutralSlider(base):{min:-15,max:15,value:offset,track:shadeTrack(base)};
  const thumbPosition=100*(range.value-range.min)/(range.max-range.min);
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
  function open(key){setEditing(key);setBase(value[key].toLowerCase());setOffset(0);}
  function pick(hex){setBase(hex);setOffset(0);onPreview({...value,[editing]:hex});}
  function adjust(position){
    if(isNeutral){
      const color=neutralColorAt(position);
      setBase(color);onPreview({...value,[editing]:color});
    }else{
      setOffset(position);onPreview({...value,[editing]:shadeColor(base,position)});
    }
  }
  function save(){
    if(!editing)return;
    onChange({...value,[editing]:selectedColor});
    restoreFocus.current=editing;setEditing(null);setOffset(0);
  }
  function swap(){
    const next=swapVaynColors(value);onChange(next);
    if(editing){
      const other=editing==="colorA"?"colorB":"colorA";
      setEditing(other);onPreview({...next,[other]:selectedColor});
    }
  }
  return <section className={styles.picker} role="dialog" aria-label="Change Vayn colors" data-node-id="6292:117">
    {!editing&&<div className={styles.styleRow} role="group" aria-label="Color style">
      {STUDIO_COLOR_STYLES.map(([id,label])=><button key={id} type="button" className={styles.styleChip}
        aria-pressed={id==="linear"?!["stripes","plaid"].includes(value.gradientStyle):value.gradientStyle===id}
        onClick={()=>onChange({...value,gradientStyle:id})}>{label}</button>)}
    </div>}
    <div className={styles.row} data-editing={!!editing}>
      <button type="button" className={`${styles.iconButton} ${styles.swap}`} onClick={swap} aria-label="Swap colors" title="Swap colors">{icon("swap")}</button>
      <div className={styles.colors}>
        {editing?<>
          <div ref={paletteRef} className={styles.palette} role="group" aria-label={editing==="colorA"?"Choose start color":"Choose end color"}>
            <button key="neutral" type="button" className={styles.swatch} aria-pressed={isNeutral} data-neutral="true"
              aria-label="Select white" title="White" onClick={()=>pick(neutral)}><span style={{backgroundColor:neutral}}/></button>
            {VAYN_PALETTE.slice(1).map(hex=><button key={hex} type="button" className={styles.swatch} aria-pressed={base===hex} aria-label={`Select ${hex}`} title={hex} onClick={()=>pick(hex)}><span style={{backgroundColor:hex}}/></button>)}
          </div>
          <div className={styles.contrast} data-node-id="6296:148" data-neutral={isNeutral}
            style={{backgroundImage:range.track,"--thumb-position":`${thumbPosition}%`}}>
            <input ref={contrastRef} className={styles.contrastInput} type="range" min={range.min} max={range.max}
              step="1" value={range.value} aria-label={isNeutral?"White to black color":"Color lightness"} aria-valuetext={selectedColor}
              onChange={e=>adjust(Number(e.target.value))}/>
            <span className={styles.thumbRail} aria-hidden="true">
              <span className={styles.thumbFill}/>
              <span className={styles.thumbOutline}/>
            </span>
          </div>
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
