"use client";
import { useEffect, useRef, useState } from "react";
import { hexToHsl, hueColor, hueTrack, lockSaturation, shadeColor, shadeTrack, swapVaynColors } from "./ar-color-picker.mjs";
import styles from "./ar-color-picker.module.css";
import { STUDIO_COLOR_STYLES } from "./ar-color-patterns.mjs";

const assets="/ar/color-picker";
const icon=(name)=><img src={`${assets}/${name}.svg`} alt="" width="20" height="20" draggable={false}/>;

export function ArColorPicker({value,onChange,onPreview,onClose}){
  const [editing,setEditing]=useState(null);
  const [hue,setHue]=useState(()=>Math.round(hexToHsl(value.colorA).h));
  const [lightness,setLightness]=useState(()=>Math.round(hexToHsl(value.colorA).l));
  const [offset,setOffset]=useState(0);
  const baseColor=hueColor(hue,lightness);
  const selectedColor=shadeColor(baseColor,offset);
  const huePosition=(hue/360)*100;
  const shadePosition=100*(offset+15)/30;
  const closeRef=useRef(null);
  const hueRef=useRef(null);
  const startRef=useRef(null),endRef=useRef(null);
  const restoreFocus=useRef(null);

  useEffect(()=>{closeRef.current?.focus({preventScroll:true});},[]);
  useEffect(()=>{
    if(editing)hueRef.current?.focus({preventScroll:true});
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

  function open(key){
    const hsl=hexToHsl(value[key]);
    const nextHue=Math.round(hsl.h)%360;
    const nextLight=Math.max(20,Math.min(80,Math.round(hsl.l)));
    setEditing(key);
    setHue(nextHue);
    setLightness(nextLight);
    setOffset(0);
    onPreview({...value,[key]:hueColor(nextHue,nextLight)});
  }
  function adjustHue(nextHue){
    const clamped=Math.max(0,Math.min(360,nextHue));
    setHue(clamped);
    onPreview({...value,[editing]:shadeColor(hueColor(clamped,lightness),offset)});
  }
  function adjustShade(position){
    setOffset(position);
    onPreview({...value,[editing]:shadeColor(baseColor,position)});
  }
  function save(){
    if(!editing)return;
    onChange({...value,[editing]:lockSaturation(selectedColor)});
    restoreFocus.current=editing;setEditing(null);setOffset(0);
  }
  function swap(){
    const next=swapVaynColors(value);onChange(next);
    if(editing){
      const other=editing==="colorA"?"colorB":"colorA";
      setEditing(other);onPreview({...next,[other]:lockSaturation(selectedColor)});
    }
  }

  return <section className={styles.picker} role="dialog" aria-label="Change Vayn colors" data-node-id="6292:117" data-vayn-cursor-solid>
    <button ref={closeRef} type="button" className={`${styles.iconButton} ${styles.close}`} aria-label="Close color picker" title="Close color picker" onClick={close}>{icon("close")}</button>
    {!editing&&<div className={styles.styleRow} role="group" aria-label="Color style">
      {STUDIO_COLOR_STYLES.map(([id,label])=><button key={id} type="button" className={styles.styleChip}
        aria-pressed={id==="linear"?!["stripes","plaid"].includes(value.gradientStyle):value.gradientStyle===id}
        onClick={()=>onChange({...value,gradientStyle:id})}>{label}</button>)}
    </div>}
    <div className={styles.row} data-editing={!!editing}>
      <button type="button" className={`${styles.iconButton} ${styles.swap}`} onClick={swap} aria-label="Swap colors" title="Swap colors">{icon("swap")}</button>
      <div className={styles.colors}>
        {editing?<>
          <div className={styles.sliderTrack} style={{backgroundImage:hueTrack(lightness),"--thumb-position":`${huePosition}%`,"--thumb-color":baseColor}}>
            <input ref={hueRef} className={styles.sliderInput} type="range" min="0" max="360"
              step="1" value={hue} aria-label={editing==="colorA"?"Choose start color hue":"Choose end color hue"} aria-valuetext={baseColor}
              onChange={e=>adjustHue(Number(e.target.value))}/>
            <span className={styles.thumbRail} aria-hidden="true">
              <span className={styles.thumb}/>
            </span>
          </div>
          <div className={styles.sliderTrack} data-node-id="6296:148"
            style={{backgroundImage:shadeTrack(baseColor),"--thumb-position":`${shadePosition}%`,"--thumb-color":selectedColor}}>
            <input className={styles.sliderInput} type="range" min="-15" max="15"
              step="1" value={offset} aria-label="Color lightness" aria-valuetext={selectedColor}
              onChange={e=>adjustShade(Number(e.target.value))}/>
            <span className={styles.thumbRail} aria-hidden="true">
              <span className={styles.thumb}/>
            </span>
          </div>
        </>:<div className={styles.activeColors} role="group" aria-label="Active colors">
          <button type="button" ref={startRef} className={styles.activeColor} style={{backgroundColor:value.colorA}} onClick={()=>open("colorA")} aria-label={`Edit start color ${value.colorA}`}/>
          <button type="button" ref={endRef} className={styles.activeColor} style={{backgroundColor:value.colorB}} onClick={()=>open("colorB")} aria-label={`Edit end color ${value.colorB}`}/>
        </div>}
      </div>
      {editing?<button type="button" className={`${styles.iconButton} ${styles.save}`} aria-label="Save color" title="Save color" onClick={save}>{icon("done")}</button>:<span className={styles.saveSlot} aria-hidden="true"/>}
    </div>
  </section>;
}
