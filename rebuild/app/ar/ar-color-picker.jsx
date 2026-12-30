"use client";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { hexToHsl, hueColor } from "./ar-color-picker.mjs";
import { PILL_WIDTH,PILL_HEIGHT,PILL_TRACK_WIDTH,PILL_THUMB_SIZE,createPillGeometry } from "./ar-studio-layout.mjs";
import styles from "./ar-color-picker.module.css";

const assets="/ar/color-picker";
const icon=(name)=><img src={`${assets}/${name}.svg`} alt="" width="24" height="24" draggable={false}/>;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const toDraft=hex=>{const {h,l}=hexToHsl(hex);return {h:Math.round(h),l:Math.round(l)};};
const toDrafts=value=>({colorA:toDraft(value.colorA),colorB:toDraft(value.colorB)});
const getColor=d=>hueColor(d.h,d.l);
const SEGMENTS=120;
const Track=memo(function Track({geometry,half,hue=0}){
  // Color progresses by arc length, not by x position, so the rounded
  // portions and both handles faithfully select the color beneath them.
  const path=geometry.tracks[half];
  return <g fill="none" pointerEvents="none" strokeWidth={PILL_TRACK_WIDTH} aria-hidden="true">
    <path d={path} stroke={half==="hue"?hueColor(0):hueColor(hue,50)}/>
    {Array.from({length:SEGMENTS},(_,i)=>{
      const ratio=(i+.5)/SEGMENTS;
      return <path key={i} d={path} pathLength="1" stroke={half==="hue"?hueColor(ratio*360):hueColor(hue,100-ratio*100)} strokeDasharray={`${1/SEGMENTS+.0008} 1`} strokeDashoffset={-i/SEGMENTS}/>;
    })}
  </g>;
});
function Thumb({geometry,ratio,half,color,active,label,value,max,onPointerDown,onKeyDown,onFocus}){
  return <button type="button" role="slider" className={styles.thumbButton} data-active={active}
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
  const revision=useRef(styleRevision);
  const callbacks=useRef({onCancel,onClose});callbacks.current={onCancel,onClose};
  useEffect(()=>{if(open&&!dragRef.current)closeRef.current?.focus({preventScroll:true});},[open]);
  useEffect(()=>{
    if(open&&revision.current===styleRevision)return;
    revision.current=styleRevision;dragRef.current=null;
    const next=toDrafts(value);draftRef.current=next;setDraft(next);
  },[open,styleRevision,value.colorA,value.colorB]);
  function close(){callbacks.current.onCancel();}
  useEffect(()=>{
    if(!open)return;
    const key=e=>{if(e.key==="Escape"){e.preventDefault();close();}};
    window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);
  },[open]);
  function setNext(next){
    draftRef.current=next;setDraft(next);
    onPreview({...value,colorA:getColor(next.colorA),colorB:getColor(next.colorB)});
  }
  function change(key,half,n){
    const field=half==="hue"?"h":"l",max=half==="hue"?360:100;
    setNext({...draftRef.current,[key]:{...draftRef.current[key],[field]:clamp(Math.round(n),0,max)}});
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
    const drag={id:e.pointerId,half,key};dragRef.current=drag;
    surfaceRef.current?.setPointerCapture?.(e.pointerId);
    if(!fromThumb)move(e,drag);
  }
  function end(e){if(dragRef.current?.id===e.pointerId)dragRef.current=null;}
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
    e.preventDefault();setActiveKey(key);change(key,half,next);
  }
  function swap(){setNext({colorA:draftRef.current.colorB,colorB:draftRef.current.colorA});}
  function save(){const d=draftRef.current;onChange({...value,colorA:getColor(d.colorA),colorB:getColor(d.colorB)});onClose();}
  const pill=showPill&&<div className={styles.pill} ref={surfaceRef} data-color-picker-open={open} data-vayn-cursor-solid
      onPointerDown={e=>{if(!open&&enabled&&e.button===0)onOpen();}} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={e=>{if(e.target===surfaceRef.current)end(e);}}>
      <svg className={styles.tracks} viewBox={`0 0 ${geometry.width} ${geometry.height}`} aria-hidden="true">
        <Track geometry={geometry} half="hue"/><Track geometry={geometry} half="light" hue={activeDraft.h}/>
        {enabled&&["hue","light"].map(half=><path key={half} d={geometry.tracks[half]} fill="none" stroke="transparent" strokeWidth="24" className={styles.hitTrack} onPointerDown={e=>start(e,half,activeKey)}/>)}
      </svg>
      {open?<span className={styles.title}>GET VAYN</span>:<button type="button" className={styles.title} aria-label="GET VAYN — customize colors" aria-expanded={false} disabled={!enabled} data-cta="" onClick={onOpen}>GET VAYN</button>}
      {open&&["colorA","colorB"].map(key=><Thumb geometry={geometry} key={key} half="hue" ratio={draft[key].h/360} color={getColor(draft[key])} active={activeKey===key} label={key==="colorA"?"Start color hue":"End color hue"} value={draft[key].h} max={360}
        onPointerDown={e=>{const other=key==="colorA"?"colorB":"colorA";const coincident=Math.abs(draftRef.current.colorA.h-draftRef.current.colorB.h)<8;start(e,"hue",coincident&&activeKey===key?other:key,true);}} onFocus={()=>setActiveKey(key)} onKeyDown={e=>keyboard(e,key,"hue")}/>)}
      {open&&<Thumb geometry={geometry} half="light" ratio={1-activeDraft.l/100} color={activeColor} active={true} label="Color lightness" value={activeDraft.l} max={100} onPointerDown={e=>start(e,"light",activeKey,true)} onKeyDown={e=>keyboard(e,activeKey,"light")}/>}
    </div>;
  return children({
    pill,
    cancel:open&&<button ref={closeRef} type="button" className={`${styles.iconButton} ${styles.close}`} aria-label="Close color picker" title="Cancel colors" onClick={close}>{icon("close")}</button>,
    swap:open&&<button type="button" className={`${styles.iconButton} ${styles.swap}`} onClick={swap} aria-label="Swap colors" title="Swap colors">{icon("swap")}</button>,
    save:open&&<button type="button" className={`${styles.iconButton} ${styles.save}`} aria-label="Save colors" title="Save colors" onClick={save}>{icon("done")}</button>,
  });
}
