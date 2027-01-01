"use client";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { hueColor, hslToHex, createPickerColorDraft, pickerDraftColor, editPickerColorDraft, createPickerIdleTimer } from "./ar-color-picker.mjs";
import { PILL_WIDTH,PILL_HEIGHT,PILL_TRACK_WIDTH,PILL_THUMB_SIZE,createPillGeometry } from "./ar-studio-layout.mjs";
import styles from "./ar-color-picker.module.css";
import {FIRST_LABEL,cycleLabel} from "./ar-cta-label.mjs";

function VaynTitle({open,enabled,onOpen}){
  const [text,setText]=useState(FIRST_LABEL);
  useEffect(()=>{
    if(!enabled){setText(FIRST_LABEL);return;}
    return cycleLabel(setText,window.matchMedia("(prefers-reduced-motion: reduce)"));
  },[enabled]);
  if(open)return <span className={styles.title} aria-hidden="true">{text}</span>;
  const isGetVayn=text.startsWith("GET");
  return <button type="button" className={styles.title} aria-label={isGetVayn?"Get Vayn — view pricing":"Style Vayn — customize colors"}
    aria-expanded={false} disabled={!enabled} data-cta=""
    onPointerDown={e=>{if(isGetVayn)e.stopPropagation();}}
    onClick={e=>{if(isGetVayn){e.stopPropagation();window.location.href="/pricing";}else onOpen();}}>{text}</button>;
}

// Original icon-tree paths, optically fitted to a shared 24px box.
const icon=name=><svg width="24" height="24" viewBox={name==="close"?"3 3 14 14":name==="done"?"2.5 2.5 15 15":"1.5 1.5 17 17"} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
  {name==="close"&&<path d="M15 5L5 15M5 5L15 15" strokeLinecap="square" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>}
  {name==="swap"&&<path d="M15 6.66667H3.33333M6.66667 10L3.33333 6.66667L6.66667 3.33333M5 13.3333H16.6667M13.3333 16.6667L16.6667 13.3333L13.3333 10" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>}
  {name==="done"&&<path d="M4.16667 11.6667L7.5 14.1667L15 5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>}
</svg>;
const toDrafts=value=>({colorA:createPickerColorDraft(value.colorA),colorB:createPickerColorDraft(value.colorB)});
const getColor=pickerDraftColor;
const SEGMENTS=120;
const Track=memo(function Track({geometry,half,hue=0,neutral=false}){
  // Color progresses by arc length, not by x position, so the rounded
  // portions and both handles faithfully select the color beneath them.
  const path=geometry.tracks[half];
  const shade=l=>neutral?hslToHex({h:0,s:0,l}):hueColor(hue,l);
  return <g fill="none" pointerEvents="none" strokeWidth={PILL_TRACK_WIDTH} aria-hidden="true">
    <path d={path} stroke={half==="hue"?hueColor(0):shade(50)}/>
    {Array.from({length:SEGMENTS},(_,i)=>{
      const ratio=(i+.5)/SEGMENTS;
      return <path key={i} d={path} pathLength="1" stroke={half==="hue"?hueColor(ratio*360):shade(100-ratio*100)} strokeDasharray={`${1/SEGMENTS+.0008} 1`} strokeDashoffset={-i/SEGMENTS}/>;
    })}
  </g>;
});
function Thumb({geometry,ratio,half,color,active,label,value,max,enabled,onPointerDown,onKeyDown,onFocus}){
  return <button type="button" role="slider" className={styles.thumbButton} data-active={active} disabled={!enabled}
    data-half={half} style={{...geometry.thumbStyle(ratio,half),"--thumb-color":color,"--thumb-size":`${PILL_THUMB_SIZE}px`}}
    aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={color}
    onPointerDown={onPointerDown} onKeyDown={onKeyDown} onFocus={onFocus}/>;
}
export function ArColorPicker({value,onChange,onPreview,onClose,onCancel,onOpen,open,enabled,showPill,styleRevision=0,children}){
  const [draft,setDraft]=useState(()=>toDrafts(value));
  const draftRef=useRef(draft);
  const [activeKey,setActiveKey]=useState("colorA");
  const activeDraft=draft[activeKey],activeColor=getColor(activeDraft);
  const closeRef=useRef(null),surfaceRef=useRef(null),dragRef=useRef(null);
  const [size,setSize]=useState({width:PILL_WIDTH,height:PILL_HEIGHT});
  const geometry=useMemo(()=>createPillGeometry(size.width,size.height),[size]);
  useLayoutEffect(()=>{
    const node=surfaceRef.current;if(!node)return;
    const measure=()=>{const {width,height}=node.getBoundingClientRect();if(width>height&&height>PILL_TRACK_WIDTH)setSize(old=>old.width===width&&old.height===height?old:{width,height});};
    measure();const observer=typeof ResizeObserver==="function"?new ResizeObserver(measure):null;observer?.observe(node);
    window.addEventListener("resize",measure);return()=>{observer?.disconnect();window.removeEventListener("resize",measure);};
  },[showPill]);
  const revision=useRef(styleRevision),dirtyRef=useRef(false);
  const saveRef=useRef(null),idleRef=useRef(null);
  if(!idleRef.current)idleRef.current=createPickerIdleTimer(()=>saveRef.current?.());
  const idle=idleRef.current;
  useEffect(()=>{if(!open)return;idle.open();return ()=>idle.close();},[open,idle]);
  const callbacks=useRef({onCancel,onClose});callbacks.current={onCancel,onClose};
  useEffect(()=>{if(open&&!dragRef.current&&!surfaceRef.current?.contains(document.activeElement))closeRef.current?.focus({preventScroll:true});},[open]);
  useEffect(()=>{
    if(open&&revision.current===styleRevision)return;
    revision.current=styleRevision;dragRef.current=null;dirtyRef.current=false;
    if(open)idle.release();
    const next=toDrafts(value);draftRef.current=next;setDraft(next);
  },[open,styleRevision,value.colorA,value.colorB]);
  function close(){idle.close();callbacks.current.onCancel();}
  useEffect(()=>{
    if(!open)return;
    const key=e=>{if(e.key==="Escape"){e.preventDefault();close();}};
    window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);
  },[open]);
  function setNext(next){
    dirtyRef.current=true;idle.activity();
    draftRef.current=next;setDraft(next);
    onPreview({...value,colorA:getColor(next.colorA),colorB:getColor(next.colorB)});
  }
  function change(key,half,n){
    setNext({...draftRef.current,[key]:editPickerColorDraft(draftRef.current[key],half,n)});
  }
  function coordinates(e){
    const rect=surfaceRef.current?.getBoundingClientRect();
    if(!rect||!rect.width||!rect.height)return null;
    return {x:e.clientX-rect.left,y:e.clientY-rect.top};
  }
  function move(e,drag=dragRef.current){
    if(!drag||drag.id!==e.pointerId)return;
    const p=coordinates(e);if(!p)return;
    const ratio=geometry.ratio(p.x,p.y,drag.half);
    change(drag.key,drag.half,drag.half==="hue"?ratio*360:(1-ratio)*100);
  }
  function start(e,half,key,fromThumb=false){
    if(!enabled||dragRef.current||e.button!==0)return;
    e.stopPropagation();e.preventDefault();
    if(!open)onOpen();
    setActiveKey(key);
    const drag={id:e.pointerId,half,key};dragRef.current=drag;idle.hold();
    surfaceRef.current?.setPointerCapture?.(e.pointerId);
    if(!fromThumb)move(e,drag);
  }
  function end(e){if(dragRef.current?.id===e.pointerId){dragRef.current=null;idle.release();}}
  function keyboard(e,key,half){
    const field=half==="hue"?"h":"l",max=half==="hue"?360:100;
    let next=draftRef.current[key][field];
    const step=e.shiftKey?(half==="hue"?15:10):(half==="hue"?3:1);
    if(e.key==="Home")next=0;
    else if(e.key==="End")next=max;
    else if(e.key==="ArrowUp")next+=step;
    else if(e.key==="ArrowDown")next-=step;
    else if(e.key==="ArrowRight")next+=half==="light"?-step:step;
    else if(e.key==="ArrowLeft")next+=half==="light"?step:-step;
    else return;
    if(!enabled)return;
    if(!open)onOpen();
    e.preventDefault();setActiveKey(key);change(key,half,next);
  }
  function swap(){setNext({colorA:draftRef.current.colorB,colorB:draftRef.current.colorA});}
  function save(){
    idle.close();
    const d=draftRef.current;
    if(dirtyRef.current)onChange({...value,colorA:getColor(d.colorA),colorB:getColor(d.colorB)});
    onClose();
  }
  saveRef.current=save;
  const pill=showPill&&<div className={styles.pill} ref={surfaceRef} data-color-picker-open={open} data-vayn-cursor-solid
      onPointerDown={e=>{if(enabled&&e.button===0){if(!open)onOpen();else idle.activity();}}} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={e=>{if(e.target===surfaceRef.current)end(e);}}>
      <svg className={styles.tracks} viewBox={`0 0 ${geometry.width} ${geometry.height}`} aria-hidden="true">
        <Track geometry={geometry} half="hue"/><Track geometry={geometry} half="light" hue={activeDraft.h} neutral={activeDraft.neutral}/>
        {enabled&&["hue","light"].map(half=><path key={half} d={geometry.tracks[half]} fill="none" stroke="transparent" strokeWidth="24" className={styles.hitTrack} onPointerDown={e=>start(e,half,activeKey)}/>)}
      </svg>
      <VaynTitle open={open} enabled={enabled} onOpen={onOpen}/>
      {["colorA","colorB"].map(key=><Thumb enabled={enabled} geometry={geometry} key={key} half="hue" ratio={draft[key].h/360} color={getColor(draft[key])} active={activeKey===key} label={key==="colorA"?"Start color hue":"End color hue"} value={draft[key].h} max={360}
        onPointerDown={e=>{const other=key==="colorA"?"colorB":"colorA";const coincident=Math.abs(draftRef.current.colorA.h-draftRef.current.colorB.h)<8;start(e,"hue",coincident&&activeKey===key?other:key,true);}} onFocus={()=>{setActiveKey(key);if(open)idle.activity();}} onKeyDown={e=>keyboard(e,key,"hue")}/>)}
      <Thumb enabled={enabled} geometry={geometry} half="light" ratio={1-activeDraft.l/100} color={activeColor} active={true} label="Color lightness" value={activeDraft.l} max={100} onPointerDown={e=>start(e,"light",activeKey,true)} onFocus={()=>{if(open)idle.activity();}} onKeyDown={e=>keyboard(e,activeKey,"light")}/>
    </div>;
  return children({
    pill,
    cancel:<button ref={closeRef} type="button" className={`${styles.iconButton} ${styles.close}`} aria-label="Close color picker" title="Cancel colors" onClick={close}>{icon("close")}</button>,
    swap:<button type="button" className={`${styles.iconButton} ${styles.swap}`} onClick={swap} aria-label="Swap colors" title="Swap colors">{icon("swap")}</button>,
    save:<button type="button" className={`${styles.iconButton} ${styles.save}`} aria-label="Save colors" title="Save colors" onClick={save}>{icon("done")}</button>,
  });
}
