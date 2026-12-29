"use client";
import { useEffect, useRef, useState } from "react";
import { VAYN_LIGHTNESS_MAX, VAYN_LIGHTNESS_MIN, hexToHsl, hueColor, hueTrack, lightnessTrack } from "./ar-color-picker.mjs";
import styles from "./ar-color-picker.module.css";

const assets="/ar/color-picker";
const icon=(name)=><img src={`${assets}/${name}.svg`} alt="" width="24" height="24" draggable={false}/>;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

function toDraft(hex){
  const hsl=hexToHsl(hex);
  return {
    h:Math.round(((hsl.h%360)+360)%360),
    l:Math.round(clamp(hsl.l,VAYN_LIGHTNESS_MIN,VAYN_LIGHTNESS_MAX)),
  };
}

export function ArColorPicker({value,onChange,onPreview,onClose,styleRevision=0}){
  const [draft,setDraft]=useState(()=>({
    colorA:toDraft(value.colorA),
    colorB:toDraft(value.colorB),
  }));
  const [activeKey,setActiveKey]=useState("colorA");
  const closeRef=useRef(null);
  const hueTrackRef=useRef(null);
  const dragKeyRef=useRef(null);

  const colorA=hueColor(draft.colorA.h,draft.colorA.l);
  const colorB=hueColor(draft.colorB.h,draft.colorB.l);
  const activeDraft=draft[activeKey];
  const activeColor=activeKey==="colorA"?colorA:colorB;
  const lightnessPosition=100*(activeDraft.l-VAYN_LIGHTNESS_MIN)/(VAYN_LIGHTNESS_MAX-VAYN_LIGHTNESS_MIN);

  useEffect(()=>{closeRef.current?.focus({preventScroll:true});},[]);
  // Synchronize both hue handles with the new committed appearance without
  // remounting the picker or moving focus to its close icon.
  const lastStyleRevision=useRef(styleRevision);
  useEffect(()=>{
    if(lastStyleRevision.current===styleRevision)return;
    lastStyleRevision.current=styleRevision;
    dragKeyRef.current=null;
    setDraft({colorA:toDraft(value.colorA),colorB:toDraft(value.colorB)});
  },[styleRevision,value.colorA,value.colorB]);

  function close(){
    onPreview(value);
    onClose();
  }
  useEffect(()=>{
    const key=e=>{if(e.key==="Escape"){e.preventDefault();close();}};
    window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);
  },[value,onPreview,onClose]);

  function previewDraft(next){
    onPreview({
      ...value,
      colorA:hueColor(next.colorA.h,next.colorA.l),
      colorB:hueColor(next.colorB.h,next.colorB.l),
    });
  }

  function updateHueFromClientX(key,clientX){
    const rect=hueTrackRef.current?.getBoundingClientRect();
    if(!rect||rect.width<=0)return;
    const inset=Math.min(12,rect.width/2);
    const usable=Math.max(1,rect.width-inset*2);
    const ratio=clamp((clientX-(rect.left+inset))/usable,0,1);
    const h=Math.round(ratio*360);
    setDraft(prev=>{
      const next={...prev,[key]:{...prev[key],h}};
      previewDraft(next);
      return next;
    });
  }

  function onHueTrackPointerDown(e){
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const key=dragKeyRef.current??activeKey;
    dragKeyRef.current=key;
    updateHueFromClientX(key,e.clientX);
  }
  function onHueTrackPointerMove(e){
    if(!dragKeyRef.current)return;
    updateHueFromClientX(dragKeyRef.current,e.clientX);
  }
  function onHueTrackPointerEnd(){
    dragKeyRef.current=null;
  }

  function onThumbPointerDown(key,e){
    e.stopPropagation();
    setActiveKey(key);
    dragKeyRef.current=key;
    hueTrackRef.current?.setPointerCapture?.(e.pointerId);
  }

  function onThumbKeyDown(key,e){
    let step=0;
    if(e.key==="ArrowRight"||e.key==="ArrowUp")step=e.shiftKey?15:3;
    else if(e.key==="ArrowLeft"||e.key==="ArrowDown")step=e.shiftKey?-15:-3;
    else return;
    e.preventDefault();
    setActiveKey(key);
    setDraft(prev=>{
      const h=clamp(prev[key].h+step,0,360);
      const next={...prev,[key]:{...prev[key],h}};
      previewDraft(next);
      return next;
    });
  }

  function adjustLightness(nextLight){
    const l=clamp(Math.round(nextLight),VAYN_LIGHTNESS_MIN,VAYN_LIGHTNESS_MAX);
    setDraft(prev=>{
      const next={...prev,[activeKey]:{...prev[activeKey],l}};
      previewDraft(next);
      return next;
    });
  }

  function swap(){
    setDraft(prev=>{
      const next={colorA:prev.colorB,colorB:prev.colorA};
      previewDraft(next);
      return next;
    });
  }

  function save(){
    onChange({
      ...value,
      colorA,
      colorB,
    });
    onClose();
  }

  return <section className={styles.picker} role="dialog" aria-label="Change Vayn colors" data-node-id="6292:117" data-color-picker-open="true" data-vayn-cursor-solid>
    <button ref={closeRef} type="button" className={`${styles.iconButton} ${styles.close}`} aria-label="Close color picker" title="Close color picker" onClick={close}>{icon("close")}</button>
    <div className={styles.bar}>
      <button type="button" className={`${styles.iconButton} ${styles.swap}`} onClick={swap} aria-label="Shuffle colors" title="Swap colors">{icon("swap")}</button>
      <div
        ref={hueTrackRef}
        className={styles.sliderTrack}
        style={{backgroundImage:hueTrack(50)}}
        onPointerDown={onHueTrackPointerDown}
        onPointerMove={onHueTrackPointerMove}
        onPointerUp={onHueTrackPointerEnd}
        onPointerCancel={onHueTrackPointerEnd}
      >
        <span className={styles.thumbRail}>
          {[["colorA",colorA,"Start color"],["colorB",colorB,"End color"]].map(([key,hex,label])=>{
            const isActive=activeKey===key;
            const pos=(draft[key].h/360)*100;
            return (
              <button
                key={key}
                type="button"
                role="slider"
                className={styles.thumbButton}
                data-active={isActive}
                style={{left:`${pos}%`,"--thumb-color":hex}}
                aria-label={`${label} hue`}
                aria-valuemin={0}
                aria-valuemax={360}
                aria-valuenow={draft[key].h}
                aria-valuetext={hex}
                onPointerDown={e=>onThumbPointerDown(key,e)}
                onFocus={()=>setActiveKey(key)}
                onKeyDown={e=>onThumbKeyDown(key,e)}
              />
            );
          })}
        </span>
      </div>
      <div
        className={styles.sliderTrack}
        data-node-id="6296:148"
        style={{backgroundImage:lightnessTrack(activeDraft.h),"--thumb-position":`${lightnessPosition}%`,"--thumb-color":activeColor}}
      >
        <input
          className={styles.sliderInput}
          type="range"
          min={VAYN_LIGHTNESS_MIN}
          max={VAYN_LIGHTNESS_MAX}
          step="1"
          value={activeDraft.l}
          aria-label="Color lightness"
          aria-valuetext={activeColor}
          onChange={e=>adjustLightness(Number(e.target.value))}
        />
        <span className={styles.thumbRail} aria-hidden="true">
          <span className={styles.thumb}/>
        </span>
      </div>
      <button type="button" className={`${styles.iconButton} ${styles.save}`} aria-label="Save colors" title="Save colors" onClick={save}>{icon("done")}</button>
    </div>
  </section>;
}
