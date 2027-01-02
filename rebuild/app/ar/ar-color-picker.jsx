"use client";
import Link from "next/link";
import { pickFaces } from "./profile-style.mjs";
import { savePricingStyle } from "./pricing-style.mjs";
import { skinPlanTier } from "./ar-color-patterns.mjs";
import { useRouter } from "next/navigation";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { hueColor, hslToHex, createPickerColorDraft, pickerDraftColor, editPickerColorDraft } from "./ar-color-picker.mjs";
import { PILL_WIDTH,PILL_HEIGHT,PILL_TRACK_WIDTH,PILL_THUMB_SIZE,createPillGeometry } from "./ar-studio-layout.mjs";
import styles from "./ar-color-picker.module.css";
import {FIRST_LABEL,cycleLabel} from "./ar-cta-label.mjs";

function VaynTitle({open,enabled,onOpen,onPricing}){
  const [text,setText]=useState(FIRST_LABEL);
  useEffect(()=>{
    if(open||!enabled){setText(FIRST_LABEL);return;}
    return cycleLabel(setText,window.matchMedia("(prefers-reduced-motion: reduce)"));
  },[enabled,open]);
  if(open)return <button type="button" className={styles.title} disabled={!enabled} data-cta="" onClick={onPricing}>SEE PRICING</button>;
  return <button type="button" className={styles.title} aria-label="Style Banas / Get Banas — customize colors"
    aria-expanded={false} disabled={!enabled} data-cta=""
    onPointerDown={e=>e.stopPropagation()} onClick={onOpen}>{text}</button>;
}

// Exact 24x24 icons exported from Figma.
const iconMap={close:"/nav/close-4954-22.svg?v=2",swap:"/nav/swap-4950-164.svg?v=2",done:"/nav/tick-4954-19.svg?v=2"};
const icon=name=><span aria-hidden="true" style={{display:"block",width:24,height:24,backgroundColor:"currentColor",mask:`url("${iconMap[name]}") center / contain no-repeat`,WebkitMask:`url("${iconMap[name]}") center / contain no-repeat`}}/>;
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
export function ArColorPicker({userCode,sceneMode,value,onChange,onPreview,onCancel,onOpen,open,enabled,showPill,styleRevision=0,children}){
  const router=useRouter();
  const [faces,setFaces]=useState([]);
  useEffect(()=>{
    if(userCode)setFaces(pickFaces());
  },[userCode]);
  const [draft,setDraft]=useState(()=>toDrafts(value));
  const draftRef=useRef(draft);
  const [activeKey,setActiveKey]=useState("colorA");
  const activeDraft=draft[activeKey],activeColor=getColor(activeDraft);
  const surfaceRef=useRef(null),dragRef=useRef(null);
  const [size,setSize]=useState({width:PILL_WIDTH,height:PILL_HEIGHT});
  const geometry=useMemo(()=>createPillGeometry(size.width,size.height),[size]);
  useLayoutEffect(()=>{
    const node=surfaceRef.current;if(!node)return;
    const measure=()=>{const {width,height}=node.getBoundingClientRect();if(width>height&&height>PILL_TRACK_WIDTH)setSize(old=>old.width===width&&old.height===height?old:{width,height});};
    measure();const observer=typeof ResizeObserver==="function"?new ResizeObserver(measure):null;observer?.observe(node);
    window.addEventListener("resize",measure);return()=>{observer?.disconnect();window.removeEventListener("resize",measure);};
  },[showPill]);
  const revision=useRef(styleRevision),dirtyRef=useRef(false);
  const callbacks=useRef({onCancel});callbacks.current={onCancel};
  useEffect(()=>{
    if(open&&revision.current===styleRevision)return;
    revision.current=styleRevision;dragRef.current=null;dirtyRef.current=false;
    const next=toDrafts(value);draftRef.current=next;setDraft(next);
  },[open,styleRevision,value.colorA,value.colorB]);
  function close(){callbacks.current.onCancel();}
  useEffect(()=>{
    if(!open)return;
    const key=e=>{if(e.key==="Escape"){e.preventDefault();close();}};
    window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);
  },[open]);
  function setNext(next){
    dirtyRef.current=true;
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
    const drag={id:e.pointerId,half,key};dragRef.current=drag;
    surfaceRef.current?.setPointerCapture?.(e.pointerId);
    if(!fromThumb)move(e,drag);
  }
  function end(e){if(dragRef.current?.id===e.pointerId){dragRef.current=null;}}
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
  function commitStyle(){
    const d=draftRef.current;
    const style=dirtyRef.current?{...value,colorA:getColor(d.colorA),colorB:getColor(d.colorB)}:value;
    if(dirtyRef.current)onChange(style);
    savePricingStyle(style);
    return style;
  }
  function getVayn(){
    commitStyle();
    router.push("/pricing");
  }
  function openCheckout(){
    const style=commitStyle();
    router.push(`/checkout?plan=${skinPlanTier(style.gradientStyle)}&from=studio`);
  }
  if(userCode){
    const href=sceneMode ? `/${userCode}` : `/${userCode}/personalize`;
    const pill=showPill&&(
      <div className={styles.pill} ref={surfaceRef} data-color-picker-open="false" data-vayn-cursor-solid="">
        <svg className={styles.tracks} viewBox={`0 0 ${geometry.width} ${geometry.height}`} aria-hidden="true">
          <Track geometry={geometry} half="hue"/>
          <Track geometry={geometry} half="light" hue={activeDraft.h} neutral={activeDraft.neutral}/>
        </svg>
        <Link className={`${styles.title} ${styles.profileLink}`} data-cta="" href={href}>
          {sceneMode ? "PROFILE" : "PERSONALIZE"}
        </Link>
        {faces.map((face,i)=>(
          <span key={i} aria-hidden="true" className={styles.emotion}
            style={{...geometry.thumbStyle(i/2,"hue"),"--face-ring":i===1?value.colorB:value.colorA}}>
            {face}
          </span>
        ))}
      </div>
    );
    return children({pill});
  }
  const pill=showPill&&<div className={styles.pill} ref={surfaceRef} data-color-picker-open={open} data-vayn-cursor-solid
      onPointerDown={e=>{if(enabled&&e.button===0&&!open)onOpen();}} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={e=>{if(e.target===surfaceRef.current)end(e);}}>
      <svg className={styles.tracks} viewBox={`0 0 ${geometry.width} ${geometry.height}`} aria-hidden="true">
        <Track geometry={geometry} half="hue"/><Track geometry={geometry} half="light" hue={activeDraft.h} neutral={activeDraft.neutral}/>
        {enabled&&["hue","light"].map(half=><path key={half} d={geometry.tracks[half]} fill="none" stroke="transparent" strokeWidth="24" className={styles.hitTrack} onPointerDown={e=>start(e,half,activeKey)}/>)}
      </svg>
      <VaynTitle open={open} enabled={enabled} onOpen={onOpen} onPricing={getVayn}/>
      {["colorA","colorB"].map(key=><Thumb enabled={enabled} geometry={geometry} key={key} half="hue" ratio={draft[key].h/360} color={getColor(draft[key])} active={activeKey===key} label={key==="colorA"?"Start color hue":"End color hue"} value={draft[key].h} max={360}
        onPointerDown={e=>{const other=key==="colorA"?"colorB":"colorA";const coincident=Math.abs(draftRef.current.colorA.h-draftRef.current.colorB.h)<8;start(e,"hue",coincident&&activeKey===key?other:key,true);}} onFocus={()=>setActiveKey(key)} onKeyDown={e=>keyboard(e,key,"hue")}/>)}
      <Thumb enabled={enabled} geometry={geometry} half="light" ratio={1-activeDraft.l/100} color={activeColor} active={true} label="Color lightness" value={activeDraft.l} max={100} onPointerDown={e=>start(e,"light",activeKey,true)} onKeyDown={e=>keyboard(e,activeKey,"light")}/>
    </div>;
  return children({
    pill,
    cancel:<button type="button" className={`${styles.iconButton} ${styles.close}`} aria-label="Close color picker" title="Cancel colors" onClick={close}>{icon("close")}</button>,
    swap:<button type="button" className={`${styles.iconButton} ${styles.swap}`} onClick={swap} aria-label="Swap colors" title="Swap colors">{icon("swap")}</button>,
    pricing:<button type="button" className={`${styles.iconButton} ${styles.getVayn}`} onClick={openCheckout}>GET BANAS</button>,
  });
}
