"use client";
import {useEffect,useState} from "react";
import styles from "./ar.module.css";
const directions=[["back","↑","Walk away"],["left","←","Walk left"],["front","↓","Walk toward you"],["right","→","Walk right"]];
const actions=[["jump","Jump","Jump or stand up"],["sit","Sit","Sit"],["fall","Fall","Hold to fall, release to recover"],["stepForward","Step in","Step forward"],["stepBack","Step out","Step backward"]];
export default function ArTouchControls({input}){
  const [held,setHeld]=useState({});
  useEffect(()=>{
    const clear=()=>{input.clear();setHeld({});};
    const visibility=()=>{if(document.hidden)clear();};
    window.addEventListener("blur",clear);document.addEventListener("visibilitychange",visibility);
    return ()=>{input.clear();window.removeEventListener("blur",clear);document.removeEventListener("visibilitychange",visibility);};
  },[input]);
  function button([action,label,title]){
    const release=e=>{
      input.up(e.pointerId);
      setHeld(prev=>{const next={...prev};delete next[e.pointerId];return next;});
    };
    return <button key={action} type="button" className={styles.touchButton} data-action={action}
      data-held={Object.values(held).includes(action)} aria-label={title} title={title}
      onPointerDown={e=>{
        if(e.button!==0)return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        if(input.down(e.pointerId,action))setHeld(prev=>({...prev,[e.pointerId]:action}));
      }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onClick={e=>{if(e.detail===0){input.down("accessible",action);input.up("accessible");}}}
      onContextMenu={e=>e.preventDefault()}>{label}</button>;
  }
  return <div className={styles.touchControls} aria-label="Touch controls">
    <div className={styles.directionPad} role="group" aria-label="Walk">{directions.map(button)}</div>
    <div className={styles.touchActions} role="group" aria-label="Actions">{actions.map(button)}</div>
  </div>;
}
