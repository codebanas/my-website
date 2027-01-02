"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { readSystemAppearance, watchSystemAppearance } from "../system-appearance.mjs";
import {studioLaunchColors,followsLaunchColors} from "./ar-launch-colors.mjs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import styles from "./ar.module.css";
import { ArHeadControls, useArHeadControls } from "./ar-head-controls";
import { DANCE_OPTIONS, isDanceClip, createDanceClips } from "./ar-dances.mjs";
import { SCENE_HEADING_PARTS, SCENE_ANIMATIONS, nextSceneIndex, createTurnPoseClip } from "./ar-scene-list.mjs";
import { createPersonalityController } from "./ar-personality-controller.mjs";
import { createDesktopKeyboard, createDesktopWheel } from "./ar-desktop-input.mjs";
import { createTouchInput, createStudioGestures, createStudioMotion } from "./ar-touch-input.mjs";
import { watchStudioMotionAccess, requestStudioMotionAccess, showStudioMotionAccess } from "./ar-motion-access.mjs";
import { spreadSeatedArm } from "./ar-idle-gestures.mjs";
import { createTapBurst } from "./ar-limb-poke.mjs";
import { pickRobotRegion } from "./ar-pointer-target.mjs";
import { createStudioCursor } from "./ar-studio-cursor.mjs";
import { createWalkPinch } from "./ar-walk-controller.mjs";
import { createFootstepPlayer, JUMP_WHOOSH_SOURCE } from "./ar-footsteps.mjs";
import { createArAppearance, DEFAULT_APPEARANCE, robotAppearanceDefaults, normalizeRobotGradient, randomGradientColors } from "./ar-appearance.mjs";
import { ArAppearancePanel } from "./ar-appearance-controls.jsx";
import {hexToHsl,hueColor,VAYN_LIGHTNESS_MIN,VAYN_LIGHTNESS_MAX} from "./ar-color-picker.mjs";
import { ArNavbar } from "./ar-navbar.jsx";
import HomePage from "../home-page";
import {watchAccountFace,watchActivePlus} from "../account-sheet";
import { STUDIO_COMPOSER_MS, studioComposerFont, studioResultsVisible, studioComposerBlocked } from "./ar-studio-composer.mjs";
import { createMobileRobotLook } from "./ar-mobile-realism.mjs";
import {createRobotHorizontalBounds,stageCorrection,limitStageStride,depthCorrection,limitDepthStride} from "./ar-stage-boundary.mjs";
import { createDesktopPreview, isDesktopPreviewViewport, DEFAULT_PREVIEW_ZOOM } from "./ar-desktop-preview.mjs";
import {skinPlanTier} from "./ar-color-patterns.mjs";
import {readPricingStyle} from "./pricing-style.mjs";
import { styleHeadingParts,fitStudioHeroTypography,measureHeroFont,heroRowOffset,heroFirstGap,heroBaselineInset,fitGridHeroPair,studioHeadingFrames,nextStylePattern } from "./ar-studio-hero.mjs";
import { HINT_CYCLE_MS, TOUCH_HINT_QUERY, studioInteractionHints, studioHintTop } from "./ar-interaction-hints.mjs";
import { createStudioMusicPlayer } from "./ar-music-player.mjs";
import { MUSIC_TRACKS } from "./ar-music-tracks.mjs";
import { createFartEffect } from "./ar-fart-effect.mjs";
import {createVaynSpeaker,musicSpeakerVisible,randomSpeakerYaw,randomSpeakerSide} from "./ar-speaker.mjs";
import {createVerifiedBadge} from "./ar-verified-badge.mjs";
import {createVaynEyes,EYE_OPTIONS,EYE_STORAGE_KEY,normalizeEyeStyle} from "./ar-eyes.mjs";
import { createVaynObjects, OBJECT_OPTIONS, DEFAULT_OBJECT, OBJECT_STORAGE_KEY, normalizeObject, objectOptionActive, toggleObjectSelection } from "./ar-objects.mjs";

// Camera placement remains implemented, but is not a launch mode until explicitly enabled.
const CAMERA_AR_ENABLED = false;
const TOUCH_QUERY = "(max-width: 767px), (any-pointer: coarse)";
const MODEL = { id: "ar-robot", label: "AR Robot", src: "/cli/ar-robot.glb" };
const DEFAULT_SCALE_METERS = 0.25;

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("data-preload-chunks", "slam");
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

function waitForXr8(timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    if (window.XR8 && window.XR8.Threejs && window.XR8.XrController) {
      resolve(window.XR8);
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      window.removeEventListener("xrloaded", finish);
      resolve(window.XR8);
    };
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      window.removeEventListener("xrloaded", finish);
      if (window.XR8) resolve(window.XR8);
      else reject(new Error("8th Wall XR8 engine timed out while initializing."));
    }, timeoutMs);
    window.addEventListener("xrloaded", finish, { once: true });
  });
}

function StudioHello({capRef}={}){
  return <span className={styles.studioHello} data-hero-word>HELLO,{capRef&&<span ref={capRef} className={styles.studioMusicCap} aria-hidden="true" />}</span>;
}

function StudioInteractionHints({touch,appearance,motion,music,sceneLabel=null,sceneCounter=null}){
  const hints=studioInteractionHints({touch,appearance,motion,music});
  const [index,setIndex]=useState(0);
  useEffect(()=>{
    if(sceneLabel!==null)return;
    setIndex(0);
    if(hints.length<2)return;
    const timer=window.setInterval(()=>setIndex(current=>(current+1)%hints.length),HINT_CYCLE_MS);
    return ()=>window.clearInterval(timer);
  },[touch,appearance,motion,music,hints.length,sceneLabel]);
  if(sceneLabel!==null){
    return <div className={styles.studioInteractionHints} data-touch-hints={touch}>
      <span className={styles.studioHintScreenReader}>{sceneLabel} {sceneCounter}</span>
      <span key={sceneLabel+":"+sceneCounter} className={styles.studioHintFrame} aria-hidden="true">
        <span className={styles.studioHintText}><strong>/ {sceneLabel}</strong></span>
        <span className={styles.studioHintCount}>({sceneCounter})</span>
      </span>
    </div>;
  }
  const activeIndex=hints.length?index%hints.length:0;
  const hint=hints[activeIndex];
  if(!hint)return null;
  return <div className={styles.studioInteractionHints} data-touch-hints={touch}>
    <span className={styles.studioHintScreenReader}>{hints.map(([gesture,action])=>gesture+" "+action).join(". ")}</span>
    <span key={hints.length+":"+hint.join(" ")} className={styles.studioHintFrame} aria-hidden="true" style={{animationDuration:HINT_CYCLE_MS+"ms"}}>
      <span className={styles.studioHintText}><strong>/ {hint[0]}</strong>{" "+hint[1]}</span>
      <span className={styles.studioHintCount}>({activeIndex+1}/{hints.length})</span>
    </span>
  </div>;
}

function StudioHero({musicState,overlayBoundsRef,styleMode=false,styleTier=null,motionPermission,interactionReady=true,musicActive=false,composerOpen=false,composerTyping=false,composerResults=false,composerClock,sceneMode=false,sceneIndex=-1}){
  const titleRef=useRef(null),topMeasureRef=useRef(null),bottomMeasureRef=useRef(null);
  const measureCapRef=useRef(null),firstCapRef=useRef(null);
  const firstMeasureRef=useRef(null),secondMeasureRef=useRef(null);
  const musicCapRef=useRef(null),topCapRef=useRef(null);
  const styleRef=useRef(null),gridRef=useRef(null),gridSignatureRef=useRef("");
  const [gridLayout,setGridLayout]=useState(null);
  const visibleModeRef=useRef("normal");
  const composerRefs=useRef({});
  const heroMode=composerOpen?(composerTyping?"typing":"ready"):(styleMode?"style":"normal");
  const headings={normal:sceneMode?SCENE_HEADING_PARTS.join(" "):"HELLO, I'M BANAS NICE TO MEET YOU",style:styleHeadingParts(styleTier).join(" "),ready:"I'M READY",typing:"TYPING..."};
  const [touchHints,setTouchHints]=useState(false);
  useEffect(()=>{
    const query=window.matchMedia(TOUCH_HINT_QUERY);
    const update=()=>setTouchHints(query.matches);
    update();
    if(query.addEventListener)query.addEventListener("change",update);
    else query.addListener?.(update);
    return ()=>{if(query.removeEventListener)query.removeEventListener("change",update);else query.removeListener?.(update);};
  },[]);
  useLayoutEffect(()=>{
    const title=titleRef.current;
    if(!title||visibleModeRef.current===heroMode)return;
    const startMode=visibleModeRef.current;
    const clear=()=>title.querySelectorAll("[data-hero-transition-text]").forEach(node=>node.removeAttribute("data-hero-transition-text"));
    const show=mode=>{
      visibleModeRef.current=mode;
      title.dataset.styleVisible=String(mode==="style");
      title.dataset.heroMode=mode;
      title.parentElement.dataset.hintStyle=String(mode==="style");
    };
    if(composerResults||window.matchMedia("(prefers-reduced-motion: reduce)").matches){clear();show(heroMode);return;}
    const frames=studioHeadingFrames(headings[startMode],headings[heroMode]);
    const shared= (heroMode==="ready"&&startMode==="normal")||(heroMode==="normal"&&(startMode==="ready"||startMode==="typing"))?composerClock?.current:0;
    const start=shared&&performance.now()-shared<STUDIO_COMPOSER_MS?shared:performance.now();
    let raf=0,last=-1;
    const tick=now=>{
      const progress=Math.min(1,Math.max(0,(now-start)/STUDIO_COMPOSER_MS)),index=Math.round(progress*(frames.length-1));
      if(index!==last){
        last=index;
        const frame=frames[index],mode=frame.next?heroMode:startMode;
        clear();show(mode);
        const selector=mode==="normal"?"[data-fixed-heading] [data-hero-from]":mode==="style"?"[data-style-heading] [data-hero-from]":'[data-composer-heading="'+mode+'"] [data-hero-from]';
        title.querySelectorAll(selector).forEach(node=>{
          const from=Number(node.dataset.heroFrom),length=Number(node.dataset.heroLength);
          const chunk=frame.text.slice(from,from+length);
          node.setAttribute("data-hero-transition-text",chunk+(node.dataset.heroHyphen==="true"&&chunk.length===length?"-":""));
        });
      }
      if(progress<1)raf=requestAnimationFrame(tick);
      else{clear();show(heroMode);}
    };
    tick(performance.now());
    return ()=>{cancelAnimationFrame(raf);clear();};
  },[heroMode,composerResults,styleTier]);

  useLayoutEffect(()=>{
    const title=titleRef.current;
    if(!title)return;
    let disposed=false;
    const fit=()=>{
      if(disposed)return;
      const {width,height}=title.getBoundingClientRect();
      const topAt100=topMeasureRef.current?.getBoundingClientRect().width;
      const compact=window.matchMedia("(max-width: 767px)").matches;
      const bottomAt100=compact
        ? Math.max(firstMeasureRef.current?.getBoundingClientRect().width||0,secondMeasureRef.current?.getBoundingClientRect().width||0)
        : bottomMeasureRef.current?.getBoundingClientRect().width;
      const capRatio=(measureCapRef.current?.getBoundingClientRect().height||73)/100;
      const metrics=measureHeroFont(title);
      const sizes=fitStudioHeroTypography(width,height,topAt100,bottomAt100,compact?2:1,capRatio,metrics.stem);
      if(sizes){
        title.style.setProperty("--studio-hero-font",sizes.font+"px");
        const capHeight=topCapRef.current?.getBoundingClientRect().height||sizes.arrowHeight;
        title.style.setProperty("--studio-cap-height",capHeight+"px");
        // Measure the letter boxes, not the fixed-height title frame. Negative
        // margin removes the font's built-in leading; retain clearance for the comma.
        const top=topCapRef.current?.getBoundingClientRect();
        const first=(compact?firstCapRef.current:musicCapRef.current)?.getBoundingClientRect();
        const last=musicCapRef.current?.getBoundingClientRect();
        if(top&&first&&last){
          const bottom=title.querySelector("[data-hero-bottom]");
          const second=bottom?.lastElementChild;
          const priorFirst=bottom?parseFloat(getComputedStyle(bottom).marginTop)||0:0;
          const priorNext=compact&&second?parseFloat(getComputedStyle(second).marginTop)||0:0;
          title.style.setProperty("--studio-first-offset",heroRowOffset(first.top-top.bottom,priorFirst,heroFirstGap(metrics.comma*sizes.font))+"px");
          if(compact)title.style.setProperty("--studio-next-offset",heroRowOffset(last.top-first.bottom,priorNext,16)+"px");
        }
        // The final capital marker anchors the unchanged walk rail.
        const cap=musicCapRef.current?.getBoundingClientRect();
        if(cap&&cap.height>0){
          const bounds=title.getBoundingClientRect();
          if(overlayBoundsRef?.current){
            overlayBoundsRef.current.heroBottom=bounds.bottom;
            overlayBoundsRef.current.heroLeft=bounds.left;
            overlayBoundsRef.current.heroRight=bounds.right;
          }
          // The normal greeting remains the only walk-rail reference.
          // Read its real cap baselines AFTER adjusting normal line spacing.
          // The alternate cap markers use the same font metrics, not the
          // containing title box or a guessed line-height.
          const originalTop=topCapRef.current?.getBoundingClientRect();
          const originalFirst=(compact?firstCapRef.current:musicCapRef.current)?.getBoundingClientRect();
          const originalLast=musicCapRef.current?.getBoundingClientRect();
          if(originalTop&&originalFirst&&originalLast){
            const firstGap=Math.max(0,originalFirst.top-originalTop.bottom);
            const nextGap=compact?Math.max(0,originalLast.top-originalFirst.bottom):16;
            const stageTop=title.parentElement?.getBoundingClientRect().top??0;
            const legal=title.closest("main")?.querySelector("[data-studio-legal]")?.getBoundingClientRect().bottom??stageTop;
            const hintLineHeight=24;
            const hintClearance=hintLineHeight+16;
            const available=Math.max(36,originalLast.bottom-Math.max(stageTop+24,legal+8+hintClearance));
            const ctx=document.createElement("canvas").getContext("2d");
            const computed=getComputedStyle(title);
            if(ctx){
              const measure=(word,font)=>{
                ctx.font=computed.fontWeight+" "+font+"px "+computed.fontFamily;
                return ctx.measureText(word).width-.045*font*word.length+1;
              };
              const pair=fitGridHeroPair(width,window.innerWidth,available,measure,capRatio,metrics.comma,firstGap,nextGap,styleTier,sceneMode?SCENE_HEADING_PARTS:undefined);
              // React renders only the word rows. Fractional gap measurements
              // can fluctuate between passes and are applied directly below.
              const signature=pair&&JSON.stringify([pair.normal.rows,pair.style.rows]);
              if(pair&&gridSignatureRef.current!==signature){
                gridSignatureRef.current=signature;setGridLayout(pair);return;
              }
              if(pair)for(const [heading,layout] of [[gridRef.current,pair.normal],[styleRef.current,pair.style]]){
                if(!heading)continue;
                heading.style.setProperty("--studio-hero-font",layout.font+"px");
                heading.style.setProperty("--studio-word-gap",layout.wordGap+"px");
                heading.style.setProperty("--studio-cap-height",layout.font*capRatio+"px");
                const rows=[...heading.querySelectorAll("[data-style-row]")];
                const caps=rows.map(row=>row.querySelector("[data-style-cap]"));
                if(rows.length!==layout.rows.length||!caps.every(Boolean))continue;
                for(let i=1;i<rows.length;i++){
                  const previous=caps[i-1].getBoundingClientRect(),current=caps[i].getBoundingClientRect();
                  const offset=heroRowOffset(current.top-previous.bottom,parseFloat(getComputedStyle(rows[i]).marginTop)||0,i===1?pair.gap:pair.nextGap);
                  rows[i].style.marginTop=offset+"px";
                }
                const measuredStyleBaseline=caps.at(-1).getBoundingClientRect().bottom;
                const priorInset=parseFloat(getComputedStyle(heading).bottom)||0;
                const correctedInset=heroBaselineInset(priorInset,measuredStyleBaseline,originalLast.bottom);
                heading.style.setProperty("--studio-style-bottom",correctedInset+"px");
                // Read the visible first cap only after the baseline is pinned.
                const hintTop=studioHintTop(caps[0].getBoundingClientRect().top,stageTop,legal,hintLineHeight);
                const key=heading===styleRef.current?"style":"normal";
                title.parentElement.style.setProperty("--studio-hint-"+key+"-top",hintTop===null?"0px":hintTop+"px");
                title.parentElement.dataset[key+"HintFit"]=String(hintTop!==null);
              }
              if(pair){
                const font=studioComposerFont(width,pair.normal.font,measure);
                for(const node of Object.values(composerRefs.current)){
                  if(!node)continue;
                  node.style.setProperty("--studio-hero-font",font+"px");
                  const cap=node.querySelector("[data-style-cap]")?.getBoundingClientRect();
                  if(cap){
                    const inset=parseFloat(getComputedStyle(node).bottom)||0;
                    node.style.setProperty("--studio-style-bottom",heroBaselineInset(inset,cap.bottom,originalLast.bottom)+"px");
                  }
                }
                title.closest("main")?.dispatchEvent(new Event("vayn-studio-heading"));
              }
            }
          }

        }
      }
    };
    fit();
    const observer=typeof ResizeObserver==="function"?new ResizeObserver(fit):null;
    observer?.observe(title);
    if(title.parentElement)observer?.observe(title.parentElement);
    window.addEventListener("resize",fit);
    const shell=title.closest("main");shell?.addEventListener("vayn-studio-frame",fit);
    document.fonts?.ready?.then(fit);
    document.fonts?.addEventListener?.("loadingdone",fit);
    return ()=>{
      disposed=true;
      observer?.disconnect();
      window.removeEventListener("resize",fit);
      shell?.removeEventListener("vayn-studio-frame",fit);
      document.fonts?.removeEventListener?.("loadingdone",fit);
    };
  },[gridLayout,touchHints,styleTier]);
  return (
    <>
    <div className={styles.studioHero}>
      {interactionReady&&!composerOpen&&<StudioInteractionHints touch={touchHints} appearance={styleMode} motion={motionPermission==="enabled"} music={musicActive} sceneLabel={sceneMode?(sceneIndex<0?"STANDING":SCENE_ANIMATIONS[sceneIndex].label):null} sceneCounter={sceneMode?`${sceneIndex+1}/${SCENE_ANIMATIONS.length}`:null}/>}
      <h1 ref={titleRef} className={styles.studioHeroTitle} data-composer-results={composerResults} aria-hidden={composerResults} aria-label={headings[heroMode]}>
        <span className={styles.studioHeroTop} data-hero-top><span className={styles.studioHeroGreeting}><StudioHello capRef={topCapRef} />{" "}<span data-hero-word>I&apos;M</span></span></span>
        <span className={styles.studioHeroBottom} data-hero-bottom>
          <span className={styles.studioHeroBottomLine}><span data-hero-word>BANAS<span ref={firstCapRef} className={styles.studioMusicCap} aria-hidden="true" /></span>{" "}<span data-hero-word>NICE</span></span>{" "}
          <span className={styles.studioHeroBottomLine}><span data-hero-word>TO</span>{" "}<span data-hero-word>MEET</span>{" "}<span data-hero-word>YOU<span ref={musicCapRef} className={styles.studioMusicCap} aria-hidden="true" /></span></span>
        </span>

        {gridLayout&&[[false,gridLayout.normal,gridRef],[true,gridLayout.style,styleRef]].map(([alternate,layout,ref])=>
          <span key={String(alternate)} ref={ref} className={styles.studioStyleHeading}
            data-style-heading={alternate?"":undefined} data-fixed-heading={alternate?undefined:""} aria-hidden="true">
            {layout.rows.map((row,i)=><span key={i} className={i===0?styles.studioHeroTop:styles.studioStyleRow} data-style-row>
              <span className={styles.studioGridWords}>
                {row.map((token,j)=><span key={token.from} data-hero-word data-hero-from={token.from} data-hero-length={token.length} data-hero-hyphen={!!token.hyphen}>
                  {token.text}
                  {j===row.length-1&&<span className={styles.studioMusicCap} data-style-cap aria-hidden="true" />}
                </span>)}
              </span>
            </span>)}
          </span>)}
        {["ready","typing"].map(mode=><span key={mode} ref={node=>{composerRefs.current[mode]=node;}} className={styles.studioComposerHeading} data-composer-heading={mode} aria-hidden="true">
          <span data-hero-word data-hero-from={0} data-hero-length={headings[mode].length}>{headings[mode]}<span className={styles.studioMusicCap} data-style-cap aria-hidden="true" /></span>
        </span>)}
        <span className={styles.studioHeroMeasure} aria-hidden="true">
          <span ref={topMeasureRef}><StudioHello capRef={measureCapRef} />{" "}I&apos;M</span>
          <span ref={bottomMeasureRef}>BANAS NICE TO MEET YOU<span className={styles.studioMusicCap} /></span>
          <span ref={firstMeasureRef}>BANAS NICE</span>
          <span ref={secondMeasureRef}>TO MEET YOU<span className={styles.studioMusicCap} /></span>
        </span>
      </h1>
    </div>
    <span className={styles.studioMusicAnnouncement} role="status">{musicState==="error"?"Music could not play. Try again.":""}</span>
    </>
  );
}

export default function ArHarness({ sceneMode = false } = {}) {
  const headControls = useArHeadControls();
  const canvasRef = useRef(null);
  const sceneClipsRef = useRef(new Map());
  const sceneActionRef = useRef(null);
  const sceneTouchRef = useRef(null);
  const [sceneIndex, setSceneIndex] = useState(-1);
  const desktopSessionRef = useRef(null);
  const desktopSessionIdRef = useRef(0);
  const desktopAutoStartedRef=useRef(false);
  const botRootRef = useRef(null);
  const shadowPlaneRef = useRef(null);
  const reticleRef = useRef(null);
  const xrContextRef = useRef(null);
  const placedRef = useRef(false);
  const mixerRef = useRef(null);
  const personalityRef = useRef(null);
  const footstepsRef = useRef(null);
  useEffect(() => {
    const player = createFootstepPlayer({jumpSource:JUMP_WHOOSH_SOURCE});
    footstepsRef.current = player;
    // Web Audio is unlocked by real user interaction, including keyboard
    // walking and mobile touch release. No extra permission UI.
    const unlock = event => {
      if (event.type !== "wheel" || navigator.userActivation?.hasBeenActive) player.unlock();
    };
    const events = ["keydown", "pointerdown", "pointerup", "touchend", "click", "wheel"];
    for (const event of events) window.addEventListener(event, unlock, {capture:true, passive:true});
    return () => {
      for (const event of events) window.removeEventListener(event, unlock, true);
      player.dispose();
      footstepsRef.current = null;
    };
  }, []);
  const musicPlayerRef=useRef(null),pendingMusicDanceRef=useRef(null);
  const [musicState,setMusicState]=useState("idle");
  const musicActive=musicState==="loading"||musicState==="playing";
  const musicActiveRef=useRef(false);
  musicActiveRef.current=musicActive;
  useEffect(()=>()=>{musicPlayerRef.current?.dispose();musicPlayerRef.current=null;},[]);
  const mobileLookRef = useRef(null);
  const fartEffectRef = useRef(null);
  const fartImgRef = useRef(null);
  const overlayBoundsRef = useRef({heroBottom:null,heroLeft:null,heroRight:null});
  useEffect(() => watchSystemAppearance(appearance => {
    desktopSessionRef.current?.setTheme(appearance);
    mobileLookRef.current?.setTheme(appearance);
    objectsRef.current?.setTheme(appearance);
    syncStudioLaunchColors(appearance);
  }), []);
  const appearanceRef = useRef(null);
  const objectsRef = useRef(null);
  // Manual badge previews last only for this visit.
  const badgeRef=useRef(null),badgeEnabled=useRef(false);
  const [badgeOn,setBadgeOn]=useState(false);
  function toggleBadge(){
    const on=!badgeEnabled.current;
    badgeEnabled.current=on;
    setBadgeOn(on);
  }
  const eyesRef=useRef(null),eyeSelectionRef=useRef("photo");
  const accountFace=useRef("");
  useEffect(()=>watchAccountFace(src=>{
    accountFace.current=src;
    eyesRef.current?.setFace(src);
  }),[]);
  const [eyeSelection,setEyeSelection]=useState("photo");
  useEffect(()=>{
    try{const saved=normalizeEyeStyle(localStorage.getItem(EYE_STORAGE_KEY)??"photo");eyeSelectionRef.current=saved;setEyeSelection(saved);eyesRef.current?.select(saved);}catch{}
  },[]);
  function selectEyes(id){
    const next=normalizeEyeStyle(id);eyeSelectionRef.current=next;setEyeSelection(next);
    eyesRef.current?.select(next);
    try{localStorage.setItem(EYE_STORAGE_KEY,next);}catch{}
  }
  const speakerRef=useRef(null);
  const speakerPlaybackRef=useRef({active:false,yaw:0,side:1});
  const [activePlus,setActivePlus]=useState(false);
  const [previewPlus,setPreviewPlus]=useState(false);
  const showPlus=activePlus||previewPlus;
  const plusRef=useRef(false);
  useEffect(()=>watchActivePlus(setActivePlus),[]);
  useEffect(()=>{
    plusRef.current=showPlus;
    objectsRef.current?.setPlus(showPlus);
    if(activePlus)setPreviewPlus(false);
  },[showPlus,activePlus]);
  const objectSelectionRef = useRef([DEFAULT_OBJECT]);
  const [objectSelection,setObjectSelection] = useState([DEFAULT_OBJECT]);
  const visibleSelection=showPlus?objectSelection.filter(item=>item!=="crown"):objectSelection;
  const [objectsReady,setObjectsReady] = useState(false);
  useEffect(()=>{
    try {
      const saved=normalizeObject(localStorage.getItem(OBJECT_STORAGE_KEY));
      objectSelectionRef.current=saved;
      setObjectSelection(saved);
      objectsRef.current?.select(saved,{immediate:true});
    } catch { /* Storage may be unavailable; keep the default. */ }
  },[]);
  function selectObject(id) {
    const next=toggleObjectSelection(objectSelectionRef.current,id);
    objectSelectionRef.current=next;
    setObjectSelection(next);
    objectsRef.current?.select(next);
    try { localStorage.setItem(OBJECT_STORAGE_KEY,JSON.stringify(next)); } catch { /* Session selection still works. */ }
  }
  const appearanceSettingsRef = useRef({...DEFAULT_APPEARANCE});
  const launchPaletteRef=useRef(null);
  const appearanceButtonRef = useRef(null);
  const headSelectedRef = useRef("neutral");
  const lastTimeRef = useRef(0);
  const swipeStartRef = useRef(null);
  const headHoldTimerRef = useRef(null);
  const headDragActiveRef = useRef(false);
  const analogTargetRef = useRef({ x: 0, y: 0 }); // -1..1 normalized analog stick
  const analogSmoothRef = useRef({ x: 0, y: 0 });
  const analogPitchQuatRef = useRef(new THREE.Quaternion());
  const analogPitchAxisRef = useRef(new THREE.Vector3(1, 0, 0));
  const facingIdxRef = useRef(0); // 0: front, 1: right, 2: back, 3: left
  const prevCamPosRef = useRef(new THREE.Vector3());
  const prevCamQuatRef = useRef(new THREE.Quaternion());
  const camInitRef = useRef(false);
  const camDanceDwellRef = useRef(0);
  const camStillDwellRef = useRef(0);
  const danceSquintRef = useRef(0); // 0 = normal eyes, 1 = happy 25% height dancing squint
  const lockedDancePosRef = useRef(null);
  const headMeshRef = useRef(null);
  const bodyMeshRef = useRef(null);
  const robotModelRef = useRef(null);
  const tapBurstRef = useRef(null);
  const suppressClickUntilRef = useRef(0);
  const desktopPressRef = useRef(null);
  const desktopHoverRef = useRef(null);
  const desktopHotRef = useRef(false);
  const studioCursorDotRef = useRef(null);
  const studioCursorRef = useRef(null);
  const settingsOpenRef=useRef(false);
  const desktopHoverSampleRef = useRef(-Infinity);
  const desktopPointerAimRef = useRef(null);
  const touchAimRef = useRef(null);
  const gestureRef = useRef(null);
  const touchSampleRef=useRef({at:-Infinity,hot:false});
  const gestureTapRef=useRef(null);
  const motionRef=useRef(null);
  if(!motionRef.current)motionRef.current=createStudioMotion();
  const motionAimRef=useRef(null);
  const motionEnabledRef=useRef(false);
  const motionGrantsRef=useRef(new Set());
  const motionRequestPendingRef=useRef(false);
  const motionProbeStopRef=useRef(null);
  const hudHiddenRef=useRef(true);
  const touchDeviceRef=useRef(false);
  const desktopHeadProjectionRef = useRef(new THREE.Vector3());
  // Styling owns taps and color shortcuts. Only the active composer blocks movement.
  const requestDesktopStep=direction=>{
    if(composerGateRef.current||musicActiveRef.current||desktopPressRef.current||gestureRef.current?.active||!desktopSessionRef.current||!placedRef.current)return false;
    return personalityRef.current?.requestScrollStep(direction,xrContextRef.current?.trackingCamera)??false;
  };
  const keyboardRef = useRef(null);
  if (!keyboardRef.current) keyboardRef.current=createDesktopKeyboard(()=>desktopSessionRef.current&&placedRef.current?personalityRef.current:null,()=>!composerGateRef.current&&!musicActiveRef.current,requestDesktopStep,randomizeColors,()=>!settingsOpenRef.current);
  const touchInputRef = useRef(null);
  if (!touchInputRef.current) touchInputRef.current=createTouchInput(keyboardRef.current,direction=>personalityRef.current?.requestScrollStep(direction,xrContextRef.current?.trackingCamera)??false);
  if(!gestureRef.current)gestureRef.current=createStudioGestures({
    input:touchInputRef.current,
    tap:(x,y)=>gestureTapRef.current?.(x,y),
    aim:point=>{
      const c=canvasRef.current;
      if(!point||!c||musicActiveRef.current){touchAimRef.current=null;touchSampleRef.current.at=-Infinity;return;}
      const now=performance.now();
      if(now-touchSampleRef.current.at>=65){touchSampleRef.current.at=now;touchSampleRef.current.hot=!!getRobotRegionAt(c,point.x,point.y);}
      touchAimRef.current=touchSampleRef.current.hot?null:point;
    },
    settings:()=>{if(!settingsOpenRef.current&&!musicActiveRef.current)setHudHidden(h=>!h);},
    activity:()=>personalityRef.current?.pointerActivity(),
    interrupt:()=>tapBurstRef.current?.cancel(),
  });
  const wheelRef = useRef(null);
  if(!wheelRef.current)wheelRef.current=createDesktopWheel(requestDesktopStep);
  const pinchRef = useRef(null);
  if (!pinchRef.current) pinchRef.current = createWalkPinch();
  const eyeMeshesRef = useRef({ left: null, right: null });
  const sitArmBonesRef = useRef({ left: null, right: null });
  const sitArmBaseRef = useRef({ left: new THREE.Quaternion(), right: new THREE.Quaternion() });
  const sitArmWrittenRef = useRef({ left: new THREE.Quaternion(), right: new THREE.Quaternion() });
  const sitArmAppliedRef = useRef(false);
  const sitArmSpreadRef = useRef(0);
  const knockedOutRef = useRef(null); // { elapsed: number, gotUp: boolean }
  const smoothTiltRadRef = useRef(0);
  const closeTiltQuatRef = useRef(new THREE.Quaternion());
  const closeTiltAxisRef = useRef(new THREE.Vector3(0, 0, 1));
  const closeHeadBaseRef = useRef(new THREE.Quaternion());
  const closeHeadWrittenRef = useRef(new THREE.Quaternion());
  const closeHeadAppliedRef = useRef(false);
  const phoneGammaRef = useRef(0);
  const closeFactorRef = useRef(0);
  const closeHeadPosRef = useRef(new THREE.Vector3());
  const closeCamPosRef = useRef(new THREE.Vector3());
  const closeHeadBoneRef = useRef(null);

  const [mode, setMode] = useState("idle"); // idle | starting | slam | error
  const [status, setStatus] = useState("Loading Banas…");
  const [errorMsg, setErrorMsg] = useState("");
  const [scaleMeters, setScaleMeters] = useState(DEFAULT_SCALE_METERS);
  const [touchControls, setTouchControls] = useState(false);
  const [desktopPreview, setDesktopPreview] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(DEFAULT_PREVIEW_ZOOM);
  const [loadMs, setLoadMs] = useState(null);
  const [placed, setPlaced] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [clipNames, setClipNames] = useState([]);
  const [activeClip, setActiveClip] = useState("");
  const [walking, setWalking] = useState(false);
  const [hudHidden, setHudHidden] = useState(true);
  hudHiddenRef.current=hudHidden;
  const [motionPermission,setMotionPermission]=useState("unavailable");
  const [motionDismissed,setMotionDismissed]=useState(false);
  const [motionBannerRetained,setMotionBannerRetained]=useState(false);
  const [tooDark, setTooDark] = useState(false);
  const lightCanvasRef = useRef(null);
  const lightClockRef = useRef(0);
  const darkCountRef = useRef(0);
  const brightCountRef = useRef(0);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  gestureTapRef.current=(x,y)=>appearanceOpen?randomizeStyle():handleCanvasClick({currentTarget:canvasRef.current,clientX:x,clientY:y},true);
  const [composerOpen,setComposerOpen]=useState(false);

  const [composerMounted,setComposerMounted]=useState(false);
  const [composerState,setComposerState]=useState({typing:false,results:false,focused:false});
  const composerGateRef=useRef(false);
  const composerClock=useRef(0);
  const composerResults=studioResultsVisible(composerOpen,composerState.results);
  const composerBlocked=studioComposerBlocked(composerOpen,composerState.focused,composerState.results);
  composerGateRef.current=composerBlocked;
  const composerResultsRef=useRef(false);
  composerResultsRef.current=composerResults;
  const onStudioState=useCallback(next=>setComposerState(old=>old.typing===next.typing&&old.results===next.results&&old.focused===next.focused?old:next),[]);
  function toggleControls(){
    if(musicActiveRef.current||mode==="error")return;
    if(composerOpen)toggleComposer();
    if(appearanceOpen)cancelAppearance();
    setHudHidden(!hudHidden);
  }
  function toggleComposer(event){
    // Keep the Alt-click shortcut alongside the temporary menu button.
    if(event?.altKey&&!composerOpen){setHudHidden(hidden=>!hidden);return;}
    if(!desktopSessionRef.current||musicActiveRef.current||appearanceOpen)return;
    const next=!composerOpen;
    composerClock.current=performance.now();
    composerGateRef.current=studioComposerBlocked(next,composerState.focused,composerState.results);
    settingsOpenRef.current=composerGateRef.current||appearanceOpen;
    setHudHidden(true);
    keyboardRef.current?.clear();
    wheelRef.current?.clear();
    gestureRef.current?.clear();
    tapBurstRef.current?.cancel();
    pinchRef.current?.cancel();
    personalityRef.current?.setWalkIntent(0);
    personalityRef.current?.setPointerAim(null);
    desktopPressRef.current=null;desktopPointerAimRef.current=null;touchAimRef.current=null;motionAimRef.current=null;
    styleTapRef.current=null;
    if(next)setComposerMounted(true);
    else if(document.activeElement?.matches("textarea, input"))document.activeElement.blur();
    setComposerOpen(next);
  }
  const styleTapRef=useRef(null);
  const appearanceEntryRef=useRef(null);
  const [styleRevision,setStyleRevision]=useState(0);
  function randomizeStyle(){
    if(!desktopSessionRef.current||!placedRef.current||!appearanceRef.current?.ready||!settingsOpenRef.current||musicActiveRef.current)return false;
    const current=appearanceSettingsRef.current;
    const pickerColor=hex=>{
      const {h,l}=hexToHsl(hex);
      return hueColor(Math.round(h),Math.round(Math.min(VAYN_LIGHTNESS_MAX,Math.max(VAYN_LIGHTNESS_MIN,l))));
    };
    let randomColors=randomGradientColors();
    for(let i=0;i<6&&pickerColor(randomColors.colorA)===current.colorA&&pickerColor(randomColors.colorB)===current.colorB;i++){
      randomColors=randomGradientColors();
    }
    changeAppearance({...current,colorA:pickerColor(randomColors.colorA),colorB:pickerColor(randomColors.colorB),gradientStyle:nextStylePattern(current.gradientStyle)},{transition:true});
    setStyleRevision(n=>n+1);
    return true;
  }

  const [appearanceReady, setAppearanceReady] = useState(false);
  const [appearanceSettings, setAppearanceSettings] = useState({...DEFAULT_APPEARANCE});
  const styleTier=appearanceOpen?skinPlanTier(appearanceSettings.gradientStyle):null;
  const styleTierRef=useRef(null);
  useLayoutEffect(()=>{
    styleTierRef.current=styleTier;
    badgeRef.current?.show(badgeOn&&styleTier===null);
    objectsRef.current?.setStyleTier(styleTier,window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  },[styleTier,badgeOn]);
  // Retained for the future standalone play/stop control. No hero glyph control.
  function toggleStudioMusic(event){
    if(!musicPlayerRef.current){
      musicPlayerRef.current=createStudioMusicPlayer({
        tracks:MUSIC_TRACKS,dances:DANCE_OPTIONS.map(({name})=>name),
        onState:state=>{
          setMusicState(state);
          // A speaker appears after successful playback and stays through
          // track changes. Its direction is chosen once per Play click.
          const playback=speakerPlaybackRef.current;
          playback.active=musicSpeakerVisible(playback.active,state);
          speakerRef.current?.setPlayback(playback.active,playback.yaw,playback.side);
        },
        onDance:name=>{
          if(settingsOpenRef.current){pendingMusicDanceRef.current=null;return;}
          if(placedRef.current&&personalityRef.current){
            pendingMusicDanceRef.current=null;
            personalityRef.current.requestMusicDance(name);
          }else pendingMusicDanceRef.current=name;
        },
        onDanceStop:()=>{
          pendingMusicDanceRef.current=null;
          personalityRef.current?.stopMusicDance();
        }
      });
    }
    if(!musicPlayerRef.current.running){
      speakerPlaybackRef.current.yaw=randomSpeakerYaw();
      speakerPlaybackRef.current.side=randomSpeakerSide();
    }
    musicPlayerRef.current.toggle();
    // Pointer clicks leave game keyboard focus on the stage; a keyboard
    // user can deliberately keep the button focused and activate it again.
    if(event.detail>0)canvasRef.current?.focus({preventScroll:true});
  }
  useEffect(()=>{
    if(!placed||!modelReady||!musicPlayerRef.current?.running||settingsOpenRef.current)return;
    if(pendingMusicDanceRef.current&&personalityRef.current){
      personalityRef.current.requestMusicDance(pendingMusicDanceRef.current);
      pendingMusicDanceRef.current=null;
    }
  },[placed,modelReady,appearanceOpen]);
  useEffect(()=>{if(mode==="error")musicPlayerRef.current?.stop();},[mode]);
  useEffect(()=>{
    if(!musicActive)return;
    setHudHidden(true);
    keyboardRef.current?.clear();
    wheelRef.current?.clear();
    gestureRef.current?.clear();
    tapBurstRef.current?.cancel();
    pinchRef.current?.cancel();
    desktopPressRef.current=null;
    desktopPointerAimRef.current=null;
    touchAimRef.current=null;
    motionAimRef.current=null;
  },[musicActive]);
  function syncStudioLaunchColors(appearance){
    // Defer a theme switch while the user is editing; close/cancel rechecks
    // the new theme without replacing a committed custom style.
    if(!launchPaletteRef.current||appearanceEntryRef.current)return;
    const previous=launchPaletteRef.current,current=appearanceSettingsRef.current;
    const colors=studioLaunchColors(appearance);
    launchPaletteRef.current=colors;
    if(followsLaunchColors(current,previous)&&(colors.colorA!==current.colorA||colors.colorB!==current.colorB)){
      changeAppearance({...current,...colors},{transition:true});
    }
  }
  function randomizeColors(){
    if(!placedRef.current||!appearanceRef.current?.ready||settingsOpenRef.current||gestureRef.current?.active)return false;
    changeAppearance({...appearanceSettingsRef.current,...randomGradientColors()},{transition:true});
    return true;
  }
  function changeAppearance(value, { preview=false, transition=false } = {}) {
    // Event listeners are long-lived; read the active studio rather than
    // capturing the initial pre-launch viewport state.
    const desktop=!!desktopSessionRef.current;
    const next = normalizeRobotGradient(value, desktop);
    try {
      appearanceRef.current?.set(next,{transition});
      if(!preview){
        appearanceSettingsRef.current = next;
        setAppearanceSettings(next);
      }
    } catch (err) {
      // Fall back to original rubber if the fixed fur setup fails.
      console.warn("AR appearance unavailable", err);
      try { appearanceRef.current?.set({...robotAppearanceDefaults(desktop),mode:"rubber",colorMode:"original"}); } catch {
        appearanceRef.current?.dispose();
        appearanceRef.current = null;
        setAppearanceReady(false);
      }
      appearanceSettingsRef.current = robotAppearanceDefaults(desktop);
      setAppearanceSettings(appearanceSettingsRef.current);
    }
  }
  function openAppearance(){
    if(settingsOpenRef.current||musicActiveRef.current||!placedRef.current||!appearanceRef.current?.ready)return;
    appearanceEntryRef.current={...appearanceSettingsRef.current};
    settingsOpenRef.current=true;
    setHudHidden(true);
    setAppearanceOpen(true);
  }
  function cancelAppearance(){
    if(appearanceEntryRef.current)changeAppearance(appearanceEntryRef.current);
    closeAppearance();
  }
  const closeAppearance = useCallback(() => {
    appearanceEntryRef.current=null;
    syncStudioLaunchColors(readSystemAppearance());
    styleTapRef.current=null;
    setAppearanceOpen(false);
    requestAnimationFrame(() => (desktopSessionRef.current?canvasRef.current:appearanceButtonRef.current)?.focus({preventScroll:true}));
  }, []);
  // Keep normal body taps and color shortcuts out of the style editor.
  settingsOpenRef.current=appearanceOpen||composerGateRef.current;
  useEffect(()=>{
    // Keep Space available for jumping on entry. A focused color slider owns its keys.
    if(desktopPreview&&mode==="slam"&&placed&&!composerOpen&&
      !(appearanceOpen&&document.activeElement?.matches('[role="slider"]')))canvasRef.current?.focus({preventScroll:true});
    if(appearanceOpen||!hudHidden){gestureRef.current.clear();touchAimRef.current=null;motionAimRef.current=null;motionRef.current.reset();}
    if(appearanceOpen||composerBlocked){
      keyboardRef.current.clear();wheelRef.current.clear();gestureRef.current.clear();tapBurstRef.current?.cancel();pinchRef.current?.cancel();
      personalityRef.current?.setWalkIntent(0);personalityRef.current?.setPointerAim(null);
      desktopPointerAimRef.current=null;desktopPressRef.current=null;touchAimRef.current=null;motionAimRef.current=null;
    }
    personalityRef.current?.setSettingsOpen(!!(desktopPreview&&settingsOpenRef.current),appearanceOpen&&!composerBlocked);
  },[desktopPreview,mode,placed,hudHidden,appearanceOpen,composerOpen,composerBlocked]);

  // Restore the exact style and editor state when closing checkout opened from GET BANAS.
  useEffect(()=>{
    if(sceneMode||!desktopPreview||!placed||!modelReady||!appearanceReady)return;
    let shouldRestore=false;
    try{
      if(sessionStorage.getItem("banas:studio:restore-appearance")==="1"){
        sessionStorage.removeItem("banas:studio:restore-appearance");
        shouldRestore=true;
      }
    }catch{}
    if(!shouldRestore)return;
    const saved=readPricingStyle();
    if(saved)changeAppearance({...appearanceSettingsRef.current,...saved});
    openAppearance();
  },[desktopPreview,placed,modelReady,appearanceReady]);

  headSelectedRef.current = headControls.selected;

  // Scene preview: play only the swiped animation, looping until the next swipe.
  useEffect(()=>{
    if(!sceneMode||!modelReady)return;
    const mixer=mixerRef.current;
    if(!mixer)return;
    const previous=sceneActionRef.current;
    if(sceneIndex<0){
      mixer.stopAllAction();
      sceneActionRef.current=null;
      setActiveClip("");
      return;
    }
    const entry=SCENE_ANIMATIONS[sceneIndex];
    const clip=entry&&sceneClipsRef.current.get(entry.name);
    if(!clip)return;
    const fadeDuration=entry.name==="Turn_Front"||entry.name==="Turn_Back"?0.35:(previous?0.2:0);
    const next=mixer.clipAction(clip);
    next.reset().setLoop(THREE.LoopRepeat,Infinity).fadeIn(fadeDuration).play();
    if(previous&&previous!==next)previous.fadeOut(fadeDuration);
    sceneActionRef.current=next;
    setActiveClip(entry.name);
  },[sceneMode,sceneIndex,modelReady]);

  // Scene preview: allow ArrowLeft/ArrowRight, mouse wheel, and touch swipe to cycle animations.
  useEffect(()=>{
    if(!sceneMode||!modelReady)return;
    let lastWheelAt=0,lastSwipeAt=0,swipeStart=null;
    const isInteractive=target=>target instanceof Element&&!!target.closest("button,a,input,textarea,select,[role='slider']");
    const commitSwipe=(endX,endY)=>{
      const start=swipeStart;
      swipeStart=null;
      if(!start)return;
      const dx=endX-start.x,dy=endY-start.y;
      if(Math.abs(dx)<32||Math.abs(dx)<=Math.abs(dy)*0.8)return;
      const now=performance.now();
      if(now-lastSwipeAt<180)return;
      lastSwipeAt=now;
      setSceneIndex(curr=>nextSceneIndex(curr,dx<0?1:-1));
    };
    const onTouchStart=e=>{
      if(e.touches.length!==1||isInteractive(e.target)){swipeStart=null;return;}
      const t=e.touches[0];
      swipeStart={x:t.clientX,y:t.clientY};
    };
    const onTouchEnd=e=>{
      const t=e.changedTouches[0];
      if(!t){swipeStart=null;return;}
      commitSwipe(t.clientX,t.clientY);
    };
    const onTouchCancel=()=>{swipeStart=null;};
    const onPointerDown=e=>{
      if(e.pointerType!=="touch"||isInteractive(e.target))return;
      swipeStart={x:e.clientX,y:e.clientY};
    };
    const onPointerUp=e=>{
      if(e.pointerType!=="touch")return;
      commitSwipe(e.clientX,e.clientY);
    };
    const onKeyDown=e=>{
      if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
      const target=e.target;
      if(target instanceof HTMLElement&&(target.matches("input,textarea,select")||target.isContentEditable))return;
      if(e.key==="ArrowRight"){
        e.preventDefault();
        setSceneIndex(curr=>nextSceneIndex(curr,1));
      }else if(e.key==="ArrowLeft"){
        e.preventDefault();
        setSceneIndex(curr=>nextSceneIndex(curr,-1));
      }
    };
    const onWheel=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      if(Math.abs(delta)<8)return;
      const now=performance.now();
      e.preventDefault();
      if(now-lastWheelAt<260)return;
      lastWheelAt=now;
      setSceneIndex(curr=>nextSceneIndex(curr,delta>0?1:-1));
    };
    window.addEventListener("touchstart",onTouchStart,{passive:true});
    window.addEventListener("touchend",onTouchEnd,{passive:true});
    window.addEventListener("touchcancel",onTouchCancel,{passive:true});
    window.addEventListener("pointerdown",onPointerDown,{passive:true});
    window.addEventListener("pointerup",onPointerUp,{passive:true});
    window.addEventListener("pointercancel",onTouchCancel,{passive:true});
    window.addEventListener("keydown",onKeyDown);
    window.addEventListener("wheel",onWheel,{passive:false});
    return()=>{
      window.removeEventListener("touchstart",onTouchStart);
      window.removeEventListener("touchend",onTouchEnd);
      window.removeEventListener("touchcancel",onTouchCancel);
      window.removeEventListener("pointerdown",onPointerDown);
      window.removeEventListener("pointerup",onPointerUp);
      window.removeEventListener("pointercancel",onTouchCancel);
      window.removeEventListener("keydown",onKeyDown);
      window.removeEventListener("wheel",onWheel);
    };
  },[sceneMode,modelReady]);

  useEffect(()=>{
    if(sceneMode)return;
    const keyboard=keyboardRef.current,canvas=canvasRef.current,wheel=wheelRef.current;
    const onWheel=e=>{
      if(!desktopSessionRef.current||!placedRef.current||composerGateRef.current||gestureRef.current.active||e.ctrlKey||e.metaKey||e.shiftKey)return;
      const controller=personalityRef.current;
      if(desktopPressRef.current||!controller?.canScrollStep(xrContextRef.current?.trackingCamera)){wheel.clear();return;}
      if(Math.abs(e.deltaY)>=Math.abs(e.deltaX)){e.preventDefault();wheel.wheel(e,performance.now());}
    };
    canvas?.addEventListener("wheel",onWheel,{passive:false});
    const down=e=>{if(keyboard.down(e))e.stopPropagation();},up=e=>keyboard.up(e),clear=()=>{gestureRef.current.clear();keyboard.clear();touchAimRef.current=null;motionAimRef.current=null;motionRef.current.reset();desktopHoverRef.current=null;refreshDesktopCursor(performance.now(),true);};
    const visibility=()=>{if(document.hidden)clear();};
    window.addEventListener("keydown",down,true);window.addEventListener("keyup",up,true);window.addEventListener("blur",clear);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{clear();wheel.clear();canvas?.removeEventListener("wheel",onWheel);window.removeEventListener("keydown",down,true);window.removeEventListener("keyup",up,true);window.removeEventListener("blur",clear);document.removeEventListener("visibilitychange",visibility);};
  },[]);

  useEffect(()=>{
    const canvas=canvasRef.current,dot=studioCursorDotRef.current,surface=canvas?.parentElement;
    if(!surface||!dot)return;
    const cursor=createStudioCursor({surface,dot,canvas,
      isReady:()=>!!desktopSessionRef.current&&placedRef.current,
      isHot:()=>desktopHotRef.current});
    studioCursorRef.current=cursor;
    const events=["pointermove","pointerover","pointerdown"];
    for(const name of events)surface.addEventListener(name,cursor.move,true);
    surface.addEventListener("pointerleave",cursor.hide);
    surface.addEventListener("pointercancel",cursor.hide);
    window.addEventListener("blur",cursor.hide);
    const visibility=()=>{if(document.hidden)cursor.hide();};
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      for(const name of events)surface.removeEventListener(name,cursor.move,true);
      surface.removeEventListener("pointerleave",cursor.hide);
      surface.removeEventListener("pointercancel",cursor.hide);
      window.removeEventListener("blur",cursor.hide);
      document.removeEventListener("visibilitychange",visibility);
      cursor.hide();studioCursorRef.current=null;
    };
  },[]);

  function playAnimation(name) {
    tapBurstRef.current?.cancel();
    pinchRef.current.cancel();
    if (!personalityRef.current) return;
    if (!name) {
      personalityRef.current.request("front");
      setActiveClip("");
      return;
    }
    personalityRef.current.request(name);
  }

  useEffect(() => {
    const media = window.matchMedia(TOUCH_QUERY);
    const sync = () => {touchDeviceRef.current=media.matches;setTouchControls(media.matches);};
    sync();
    if(media.matches)setHudHidden(true);
    const stopProbe=watchStudioMotionAccess(window,permission=>{
      motionEnabledRef.current=permission==="enabled";
      setMotionPermission(permission);
    });
    motionProbeStopRef.current=stopProbe;
    if(media.addEventListener)media.addEventListener("change",sync);else media.addListener(sync);
    return () => {
      stopProbe();
      if(motionProbeStopRef.current===stopProbe)motionProbeStopRef.current=null;
      if(media.removeEventListener)media.removeEventListener("change",sync);else media.removeListener(sync);
    };
  }, []);

  // All screens launch the same camera-free studio, without user permission.
  // Defer one frame so strict-mode effect teardown can cancel the first mount.
  useEffect(()=>{
    if(mode!=="idle"||desktopAutoStartedRef.current)return;
    const frame=requestAnimationFrame(()=>{
      if(desktopAutoStartedRef.current)return;
      desktopAutoStartedRef.current=true;startAr();
    });
    return ()=>cancelAnimationFrame(frame);
  },[mode]);

  useLayoutEffect(() => {
    const session = desktopSessionRef.current;
    if (!session || mode !== "slam") return;
    const fit = () => session.fit({zoom: previewZoom});
    fit();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    if (observer && canvasRef.current) {
      observer.observe(canvasRef.current);
      const shell=canvasRef.current.parentElement;
      for(const node of shell?.querySelectorAll("[data-studio-legal],[data-studio-cta-reserve]")??[])observer.observe(node);
    }
    let raf=0;
    const scheduleFit=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;fit();});};
    const shell=canvasRef.current?.parentElement;
    // iOS can pan the fixed canvas relative to the measured heading. Re-read
    // only those two rectangles; never fit against the typebox or keyboard.
    window.addEventListener("resize",scheduleFit);
    window.visualViewport?.addEventListener("resize",scheduleFit);
    window.visualViewport?.addEventListener("scroll",scheduleFit);
    shell?.addEventListener("vayn-studio-heading",scheduleFit);
    return () => {
      observer?.disconnect();cancelAnimationFrame(raf);
      window.removeEventListener("resize",scheduleFit);
      window.visualViewport?.removeEventListener("resize",scheduleFit);
      window.visualViewport?.removeEventListener("scroll",scheduleFit);
      shell?.removeEventListener("vayn-studio-heading",scheduleFit);
    };
  }, [mode, desktopPreview, previewZoom, composerOpen, composerResults]);

  async function enableStudioMotion(){
    if(motionEnabledRef.current||motionRequestPendingRef.current)return;
    motionRequestPendingRef.current=true;
    motionProbeStopRef.current?.();
    const pending=requestStudioMotionAccess(window,motionGrantsRef.current);
    setMotionPermission("requesting");
    const permission=await pending;
    motionRequestPendingRef.current=false;
    motionEnabledRef.current=permission==="enabled";
    motionRef.current.reset();motionAimRef.current=null;
    setMotionPermission(permission);
  }
  useEffect(() => {
    const studioMotionReady=()=>touchDeviceRef.current&&motionEnabledRef.current&&hudHiddenRef.current&&!composerGateRef.current&&!gestureRef.current.active&&placedRef.current&&!document.hidden;
    const onOrientation = e => {
      if(desktopSessionRef.current){
        if(!studioMotionReady())return;
        const angle=window.screen.orientation?.angle??window.orientation??0;
        const aim=motionRef.current.tilt(e.beta,e.gamma,angle);
        if(aim){
          const old=motionAimRef.current;
          if(old&&Math.hypot(aim.x-old.x,aim.y-old.y)>.10)personalityRef.current?.pointerActivity();
          motionAimRef.current=aim;
        }
        return;
      }
      if (!desktopSessionRef.current && typeof e.gamma === "number" && Number.isFinite(e.gamma)) {
        phoneGammaRef.current = e.gamma;
      }
    };
    const onMotion = e => {
      if(!settingsOpenRef.current&&e.isTrusted!==false&&studioMotionReady()&&motionRef.current.shake(e.acceleration,performance.now())){
        if(desktopSessionRef.current)openAppearance();
        else randomizeColors();
      }
    };
    window.addEventListener("deviceorientation", onOrientation, { passive: true });
    window.addEventListener("devicemotion", onMotion, { passive: true });
    return () => {
      window.removeEventListener("deviceorientation", onOrientation);
      window.removeEventListener("devicemotion", onMotion);
      gestureRef.current.clear();
      tapBurstRef.current?.cancel();
      pinchRef.current.cancel();
      appearanceRef.current?.dispose();
      appearanceRef.current = null;
      badgeRef.current?.dispose();badgeRef.current=null;
      eyesRef.current?.dispose();eyesRef.current=null;
      objectsRef.current?.dispose();
      objectsRef.current = null;
      speakerRef.current?.dispose();speakerRef.current=null;
      mobileLookRef.current?.dispose?.();
      mobileLookRef.current = null;
      fartEffectRef.current?.dispose?.();
      fartEffectRef.current = null;
      personalityRef.current?.dispose?.();
      personalityRef.current = null;
      headControls.detach();
      desktopSessionIdRef.current++;
      desktopSessionRef.current?.dispose();
      desktopSessionRef.current = null;
      try {
        window.XR8?.stop?.();
        window.XR8?.clearCameraPipelineModules?.();
      } catch {
        // Ignore teardown errors
      }
    };
  }, []);

  useEffect(() => {
    const bot = botRootRef.current;
    if (!bot) return;
    const base = bot.userData.baseScale || 1;
    const factor = scaleMeters / DEFAULT_SCALE_METERS;
    bot.scale.setScalar(base * factor);
  }, [scaleMeters]);

  async function requestMotionPermissionIfNeeded() {
    if (
      typeof window !== "undefined" &&
      typeof window.DeviceMotionEvent !== "undefined" &&
      typeof window.DeviceMotionEvent.requestPermission === "function"
    ) {
      const result = await window.DeviceMotionEvent.requestPermission();
      if (result !== "granted") {
        throw new Error("Motion sensor permission was denied. Enable Motion & Orientation Access in Settings.");
      }
    }
  }

  function stopDesktopPreview() {
    gestureRef.current.clear();keyboardRef.current.clear();wheelRef.current.clear();desktopPointerAimRef.current=null;touchAimRef.current=null;motionAimRef.current=null;
    desktopPressRef.current=null;
    desktopHoverRef.current=null;
    studioCursorRef.current?.hide();
    desktopHotRef.current=false;
    desktopSessionIdRef.current++;
    tapBurstRef.current?.cancel();tapBurstRef.current=null;pinchRef.current.cancel();
    appearanceRef.current?.dispose();appearanceRef.current=null;
    badgeRef.current?.dispose();badgeRef.current=null;
    eyesRef.current?.dispose();eyesRef.current=null;
    objectsRef.current?.dispose();objectsRef.current=null;setObjectsReady(false);
    speakerRef.current?.dispose();speakerRef.current=null;
    mobileLookRef.current?.dispose?.();mobileLookRef.current=null;
    fartEffectRef.current?.dispose?.();fartEffectRef.current=null;
    personalityRef.current?.dispose?.();personalityRef.current=null;
    headControls.detach();
    desktopSessionRef.current?.dispose();desktopSessionRef.current=null;
    xrContextRef.current=null;botRootRef.current=null;placedRef.current=false;
    setPlaced(false);setModelReady(false);setAppearanceReady(false);
    setClipNames([]);setActiveClip("");
  }

  async function startAr() {
    gestureRef.current.clear();keyboardRef.current.clear();wheelRef.current.clear();desktopPointerAimRef.current=null;touchAimRef.current=null;motionAimRef.current=null;
    setErrorMsg("");
    tapBurstRef.current?.cancel();tapBurstRef.current=null;
    desktopPressRef.current=null;
    desktopHoverRef.current=null;
    desktopHoverSampleRef.current=-Infinity;
    studioCursorRef.current?.hide();
    desktopHotRef.current=false;
    setMode("starting");
    const desktop = !CAMERA_AR_ENABLED || isDesktopPreviewViewport();
    setDesktopPreview(desktop);
    launchPaletteRef.current=desktop?studioLaunchColors(readSystemAppearance()):null;
    const initialAppearance = {...robotAppearanceDefaults(desktop),...launchPaletteRef.current};
    appearanceSettingsRef.current = initialAppearance;
    setAppearanceSettings(initialAppearance);
    setPreviewZoom(DEFAULT_PREVIEW_ZOOM);
    setStatus(desktop ? "Loading 3D preview…" : "Loading self-hosted 8th Wall SLAM engine…");

    if (!desktop && (typeof window === "undefined" || !window.isSecureContext)) {
      setMode("error");
      setErrorMsg("Camera and AR require HTTPS. Open over HTTPS to start AR.");
      setStatus("Insecure origin blocked.");
      return;
    }

    if (!desktop) {
      try {await requestMotionPermissionIfNeeded();}
      catch (err) {
        setMode("error");setErrorMsg(err.message);setStatus("Motion permission denied.");return;
      }
    }

    window.THREE = THREE;

    try {
      let XR8 = null, studio = null;
      const sessionId = ++desktopSessionIdRef.current;
      if (desktop) {
        studio = createDesktopPreview(canvasRef.current);
        desktopSessionRef.current = studio;
      } else {
        await loadScriptOnce("/xr/xr.js");
        XR8 = await waitForXr8();
        XR8.XrController.configure({disableWorldTracking: false});
      }

      let stageBoundary=null,stageBounds=null,stageEyeStyle=null;
      const raycaster = new THREE.Raycaster();
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const centerNdc = new THREE.Vector2(0, 0);
      const hitPoint = new THREE.Vector3();

      const customModule = {
        name: "vayn-desk-placement",
        onStart: () => {
          const { scene, camera, renderer } = desktop ? studio : XR8.Threejs.xrScene();

          // Proven RoomEnvironment PMREM lighting (restores 3D shading on XR8 iPhone Safari)
          const pmrem = new THREE.PMREMGenerator(renderer);
          scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
          pmrem.dispose();

          // Release only the previous appearance layer on a new AR session.
          appearanceRef.current?.dispose();
          appearanceRef.current = null;
          setAppearanceReady(false);
          badgeRef.current?.dispose();badgeRef.current=null;
          eyesRef.current?.dispose();eyesRef.current=null;
          objectsRef.current?.dispose();objectsRef.current=null;setObjectsReady(false);
          // CG mobile-realism 3 soft contact blobs & material bindings
          mobileLookRef.current?.dispose?.();
          mobileLookRef.current = createMobileRobotLook({ scene, renderer, reflection: false, contactShadows: !desktop });
          mobileLookRef.current.setTheme(readSystemAppearance());
          speakerRef.current?.dispose();
          speakerRef.current=desktop?createVaynSpeaker(scene):null;
          speakerRef.current?.setPlayback(speakerPlaybackRef.current.active,speakerPlaybackRef.current.yaw,speakerPlaybackRef.current.side);
          fartEffectRef.current?.dispose?.();
          fartEffectRef.current = createFartEffect({ getElement: () => fartImgRef.current });

          const reticleGeo = new THREE.RingGeometry(0.055, 0.072, 40);
          reticleGeo.rotateX(-Math.PI / 2);
          const reticleMat = new THREE.MeshBasicMaterial({
            color: 0x99eab2,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
          });
          const reticle = new THREE.Mesh(reticleGeo, reticleMat);
          reticle.visible = false;
          scene.add(reticle);
          reticleRef.current = reticle;

          const botAnchor = new THREE.Group();
          botAnchor.visible = false;
          scene.add(botAnchor);
          botRootRef.current = botAnchor;

          xrContextRef.current = { scene, camera, trackingCamera: desktop ? studio.trackingCamera : camera, raycaster, groundPlane };

          if (!desktop) {
            camera.position.set(0, 0.45, 0.6);
            XR8.XrController.updateCameraProjectionMatrix({
              origin: camera.position,
              facing: camera.quaternion,
            });
          }

          const loader = new GLTFLoader();
          const dracoLoader = new DRACOLoader();
          dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");
          loader.setDRACOLoader(dracoLoader);
          const t0 = performance.now();
          loader.load(
            MODEL.src,
            gltf => {
              const model = gltf.scene;
              if (desktop && (studio.disposed || sessionId !== desktopSessionIdRef.current)) {
                model.traverse(o => {
                  o.geometry?.dispose();
                  for (const m of (Array.isArray(o.material) ? o.material : o.material ? [o.material] : [])) {
                    for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
                    m.dispose();
                  }
                });
                dracoLoader.dispose();return;
              }
              if (desktop) dracoLoader.dispose();
              const box = new THREE.Box3().setFromObject(model);
              const size = new THREE.Vector3();
              const center = new THREE.Vector3();
              box.getSize(size);
              box.getCenter(center);

              const maxDim = Math.max(size.x, size.y, size.z) || 1;
              const normalizedScale = DEFAULT_SCALE_METERS / maxDim;
              model.position.sub(center);
              model.position.y += size.y / 2;

              const heading = new THREE.Group();
              botAnchor.clear();
              botAnchor.add(heading);
              heading.add(model);
              botAnchor.userData.baseScale = normalizedScale;
              botAnchor.scale.setScalar(normalizedScale);

              // Cache Head & Eye meshes for tap-to-knock-down + dizzy spinning eyes
              let hMesh = null, bMesh = null, hBone = null, eyeL = null, eyeR = null, sArmL = null, sArmR = null;
              model.traverse(node => {
                if (node.isBone) {
                  if (node.name === "Head" && node.parent?.isBone && node.parent.name === "Neck") hBone = node;
                  else if (node.name === "UpperArm_L") sArmL = node;
                  else if (node.name === "UpperArm_R") sArmR = node;
                }
                if (node.isMesh) {
                  const n = node.name.toLowerCase();
                  if (n.includes("head") && !hMesh) hMesh = node;
                  else if (n === "eye_l") eyeL = node;
                  else if (n === "eye_r") eyeR = node;
                  else if (!n.includes("visor") && !n.includes("back_hole") && !bMesh) bMesh = node;
                }
              });
              sitArmBonesRef.current = { left: sArmL, right: sArmR };
              closeHeadBoneRef.current = hBone;
              headMeshRef.current = hMesh;
              bodyMeshRef.current = bMesh;
              eyeMeshesRef.current = { left: eyeL, right: eyeR };

              robotModelRef.current = model;
              // Keep realism alive after bind; dispose only during session teardown.
              mobileLookRef.current?.bind(model, botAnchor);
              personalityRef.current?.dispose?.();
              personalityRef.current = null;
              headControls.detach();
              headControls.attach(model);
              setModelReady(true);

              if (mixerRef.current) {
                mixerRef.current.stopAllAction();
                mixerRef.current = null;
              }
              if (gltf.animations && gltf.animations.length > 0) {
                const mixer = new THREE.AnimationMixer(model);
                mixerRef.current = mixer;
                const names = gltf.animations.map(c => c.name);
                setClipNames(names.filter(n => !n.startsWith("Turn_") && n !== "Fall_Back" && n !== "Get_Up" && n !== "Idle_Soft"));
                lastTimeRef.current = performance.now();
                if (sceneMode) {
                  const clipMap = new Map(gltf.animations.map(c => [c.name, c]));
                  const danceBase = clipMap.get("Dance");
                  if (danceBase) {
                    try {
                      for (const clip of createDanceClips(model, danceBase)) clipMap.set(clip.name, clip);
                    } catch (err) {
                      console.warn("Scene dance clips unavailable", err);
                    }
                  }
                  const idleBase = clipMap.get("Idle_Soft");
                  if (idleBase) {
                    clipMap.set("Turn_Front", createTurnPoseClip(idleBase, "Turn_Front", 0));
                    clipMap.set("Turn_Back", createTurnPoseClip(idleBase, "Turn_Back", Math.PI));
                  }
                  sceneClipsRef.current = clipMap;
                  sceneActionRef.current = null;
                  personalityRef.current = null;
                } else {
                  personalityRef.current = createPersonalityController({
                    model,
                    heading,
                    anchor: botAnchor,
                    mixer,
                    clips: gltf.animations,
                    desktopOrbitRecovery: desktop,
                    idlePersonality: true,
                    onStep: contact => footstepsRef.current?.step(contact),
                    onJumpWhoosh: () => footstepsRef.current?.jump(),
                    limitStride:desktop?(at,dir,sign,stride)=>{const sideRails=studio.heroRails(overlayBoundsRef.current.heroLeft,overlayBoundsRef.current.heroRight);return limitDepthStride(at,studio.walkingDepth(overlayBoundsRef.current.heroBottom),dir,sign,limitStageStride(stageBounds,sideRails,dir,sign,stride));}:null,
                    onState: ({ animation, state }) => {
                      setWalking(state === "walking");
                      if (state === "walking") facingIdxRef.current = 0;
                      if (animation) setActiveClip(animation);
                      else setActiveClip("");
                    },
                    manualHead: {
                      isSelected: () => headSelectedRef.current !== "neutral",
                      beforeMixer: () => headControls.beforeMixer(),
                      afterMixer: d => headControls.afterMixer(d),
                    },
                  });
                }
              } else {
                setClipNames([]);
                setActiveClip("");
              }

              appearanceRef.current?.dispose();
              try {
                appearanceRef.current = createArAppearance(model, appearanceSettingsRef.current, desktop ? {layerLimit:studio.quality.shells} : undefined);
                setAppearanceReady(appearanceRef.current.ready);
              } catch (err) {
                console.warn("AR appearance setup failed; retaining original materials", err);
                appearanceRef.current = null;
                setAppearanceReady(false);
              }
              // Add after appearance binding so accessories never receive fur or gradients.
              badgeRef.current?.dispose();badgeRef.current=null;
              eyesRef.current?.dispose();eyesRef.current=null;
              objectsRef.current?.dispose();
              eyesRef.current=createVaynEyes(eyeL,eyeR,desktop?model.getObjectByName("Visor_Frame"):null,accountFace.current);
              eyesRef.current.select(eyeSelectionRef.current);
              if(desktop)badgeRef.current=createVerifiedBadge(THREE,model.getObjectByName("Visor_Frame"),appearanceRef.current,badgeEnabled.current&&styleTierRef.current===null);
              objectsRef.current = createVaynObjects(hBone,hMesh,model.getObjectByName("Chest"));
              objectsRef.current.setTheme(readSystemAppearance());
              objectsRef.current.select(objectSelectionRef.current,{immediate:true});
              objectsRef.current.setPlus(plusRef.current);
              objectsRef.current.setStyleTier(styleTierRef.current,true);
              setObjectsReady(objectsRef.current.ready);
              setLoadMs(Math.round(performance.now() - t0));
              if (desktop) {
                botAnchor.position.set(0, 0, 0);
                botAnchor.updateMatrixWorld(true);
                personalityRef.current?.placedAt?.(studio.trackingCamera);
                botAnchor.visible = true;
                reticle.visible = false;
                placedRef.current = true;
                setPlaced(true);
                setStatus("Banas ready. Use the controls or tap a limb.");
              } else setStatus("Move phone over your desk, then tap to place the robot.");
            },
            undefined,
            err => {
              if (desktop) dracoLoader.dispose();
              if (desktop && (studio.disposed || sessionId !== desktopSessionIdRef.current)) return;
              if (desktop) {customModule.onException(err);return;}
              setErrorMsg(`Failed to load ${MODEL.src}.`);
              console.error("[WebAR] GLB load error:", err);
            },
          );
        },
        onUpdate: () => {
          const now = performance.now();
          const dt = lastTimeRef.current ? Math.min((now - lastTimeRef.current) / 1000, 0.05) : 0.016;
          lastTimeRef.current = now;

          const ctx = xrContextRef.current;
          const reticle = reticleRef.current;
          if (!ctx || !reticle) return;

          // The canvas is hidden in the same React commit as results. Keep
          // the 3D pose/anchor intact and suspend only while results are visible.
          if(desktop&&placedRef.current&&botRootRef.current){
            botRootRef.current.visible=!composerResultsRef.current;
            if(composerResultsRef.current){
              mobileLookRef.current?.update(dt,{placed:false,propShadow:null});
              fartEffectRef.current?.update(dt,{placed:false,settingsOpen:true});
              return;
            }
          }

          // Undo previous frame's seated arm-spread overlay so rotations never accumulate
          if (sitArmAppliedRef.current) {
            const { left: aL, right: aR } = sitArmBonesRef.current;
            if (aL && 1 - Math.abs(aL.quaternion.dot(sitArmWrittenRef.current.left)) < 1e-6) {
              aL.quaternion.copy(sitArmBaseRef.current.left);
            }
            if (aR && 1 - Math.abs(aR.quaternion.dot(sitArmWrittenRef.current.right)) < 1e-6) {
              aR.quaternion.copy(sitArmBaseRef.current.right);
            }
            sitArmAppliedRef.current = false;
          }

          // Undo previous frame's close-up head tilt so rotations never accumulate
          if (closeHeadAppliedRef.current && closeHeadBoneRef.current) {
            if (1 - Math.abs(closeHeadBoneRef.current.quaternion.dot(closeHeadWrittenRef.current)) < 1e-6) {
              closeHeadBoneRef.current.quaternion.copy(closeHeadBaseRef.current);
            }
            closeHeadAppliedRef.current = false;
          }

          if (placedRef.current && sceneMode) {
            mixerRef.current?.update(dt);
          } else if (placedRef.current && personalityRef.current) {
            if(desktop){
              gestureRef.current.update(now);
              keyboardRef.current.update(dt);
              const mouse=touchAimRef.current??desktopPointerAimRef.current;
              const head=closeHeadBoneRef.current,canvas=canvasRef.current;
              let aim=null;
              if(!composerGateRef.current&&mouse&&head&&canvas&&!desktopPressRef.current&&document.elementFromPoint(mouse.x,mouse.y)===canvas){
                const rect=canvas.getBoundingClientRect();
                head.getWorldPosition(desktopHeadProjectionRef.current).project(ctx.camera);
                aim={x:(mouse.x-rect.left-(desktopHeadProjectionRef.current.x+1)*rect.width/2)/(rect.width*.35),y:(mouse.y-rect.top-(1-desktopHeadProjectionRef.current.y)*rect.height/2)/(rect.height*.35)};
              }
              const tilt=!gestureRef.current.active&&hudHiddenRef.current&&!composerGateRef.current?motionAimRef.current:null;
              personalityRef.current.setPointerAim(aim??tilt);
            }else personalityRef.current.setWalkIntent(pinchRef.current.sample(now));
            personalityRef.current.update(dt, ctx.trackingCamera);

            // Spread arms slightly outward while sitting so they stay clearly visible from the front
            const targetSitSpread = personalityRef.current.activeName === "Sit" ? 1 : 0;
            sitArmSpreadRef.current += (targetSitSpread - sitArmSpreadRef.current) * Math.min(1, dt * 6);
            // A previous seated overlay must never override the walking arm swing.
            if (personalityRef.current.isWalking) sitArmSpreadRef.current = 0;
            if (sitArmSpreadRef.current > 0.005) {
              const { left: aL, right: aR } = sitArmBonesRef.current;
              if (aL && aR) {
                sitArmBaseRef.current.left.copy(aL.quaternion);
                sitArmBaseRef.current.right.copy(aR.quaternion);
                spreadSeatedArm(aL,robotModelRef.current,"L",sitArmSpreadRef.current);
                spreadSeatedArm(aR,robotModelRef.current,"R",sitArmSpreadRef.current);
                sitArmWrittenRef.current.left.copy(aL.quaternion);
                sitArmWrittenRef.current.right.copy(aR.quaternion);
                sitArmAppliedRef.current = true;
              }
            }


          }

          // Close-up face reaction: asymmetric smaller eyes (preserving blink) + smooth non-accumulating phone tilt -> head lean (clamped to ±20°)
          if (placedRef.current && closeHeadBoneRef.current && !knockedOutRef.current) {
            ctx.trackingCamera.getWorldPosition(closeCamPosRef.current);
            closeHeadBoneRef.current.getWorldPosition(closeHeadPosRef.current);
            const faceDist = closeCamPosRef.current.distanceTo(closeHeadPosRef.current);
            const targetClose = Math.max(0, Math.min(1, (0.55 - faceDist) / 0.27));
            closeFactorRef.current += (targetClose - closeFactorRef.current) * Math.min(1, dt * 8);
            const cf = closeFactorRef.current;
            const { left: eL, right: eR } = eyeMeshesRef.current;
            // Smoothly squint eyes down to 25% height while dancing (joyful vibe!), back to normal after
            const isDancingNow = !personalityRef.current?.isWalking && isDanceClip(personalityRef.current?.activeName);
            // Lock anchor position while dancing so camera shake / brief SLAM jitter won't slide him
            const bot = botRootRef.current;
            if (bot) {
              if (isDancingNow) {
                if (!lockedDancePosRef.current) {
                  lockedDancePosRef.current = bot.position.clone();
                } else {
                  bot.position.copy(lockedDancePosRef.current);
                }
              } else if (lockedDancePosRef.current) {
                lockedDancePosRef.current = null;
              }
            }
            const targetSquint = isDancingNow && eyeSelectionRef.current!=="asterisk" ? 1 : 0;
            danceSquintRef.current += (targetSquint - danceSquintRef.current) * Math.min(1, dt * 8);
            const squintY = 1 - 0.75 * danceSquintRef.current; // 1.0 -> 0.25 (25% height)
            if (eL && eR) {
              const sL = 1 - 0.44 * cf;
              const sR = 1 - 0.22 * cf;
              eL.scale.x *= sL;
              eL.scale.y *= sL * (eyeSelectionRef.current==="asterisk"?1:squintY);
              eR.scale.x *= sR;
              eR.scale.y *= sR * (eyeSelectionRef.current==="asterisk"?1:squintY);
            }
            // Combine close-up phone tilt + smooth 360° analog hold-and-drag stick (paused while dancing)
            const maxRad = (20 * Math.PI) / 180;
            const normTilt = Math.max(-1, Math.min(1, -phoneGammaRef.current / 28));
            const targetTiltRad = !personalityRef.current?.isWalking && !personalityRef.current?.isPoking && (cf > 0.05 || isDancingNow) ? normTilt * maxRad * (isDancingNow ? 1 : cf) : 0;
            smoothTiltRadRef.current += (targetTiltRad - smoothTiltRadRef.current) * Math.min(1, dt * 8);

            const aLerp = Math.min(1, dt * 10);
            const targetAx = isDancingNow || personalityRef.current?.isPoking || personalityRef.current?.isWalking ? 0 : analogTargetRef.current.x;
            const targetAy = isDancingNow || personalityRef.current?.isPoking || personalityRef.current?.isWalking ? 0 : analogTargetRef.current.y;
            analogSmoothRef.current.x += (targetAx - analogSmoothRef.current.x) * aLerp;
            analogSmoothRef.current.y += (targetAy - analogSmoothRef.current.y) * aLerp;
            const ax = analogSmoothRef.current.x;
            const ay = analogSmoothRef.current.y;
            const rollRad = Math.max(-maxRad, Math.min(maxRad, smoothTiltRadRef.current - ax * maxRad));
            const pitchRad = Math.max(-maxRad, Math.min(maxRad, ay * maxRad));

            if (!personalityRef.current?.isWalking && !personalityRef.current?.isPoking && (Math.abs(rollRad) > 0.001 || Math.abs(pitchRad) > 0.001)) {
              closeHeadBaseRef.current.copy(closeHeadBoneRef.current.quaternion);
              closeTiltQuatRef.current.setFromAxisAngle(closeTiltAxisRef.current, rollRad);
              analogPitchQuatRef.current.setFromAxisAngle(analogPitchAxisRef.current, pitchRad);
              closeHeadBoneRef.current.quaternion
                .copy(closeHeadBaseRef.current)
                .multiply(closeTiltQuatRef.current)
                .multiply(analogPitchQuatRef.current)
                .normalize();
              closeHeadWrittenRef.current.copy(closeHeadBoneRef.current.quaternion);
              closeHeadAppliedRef.current = true;
            }
          }
          // Playful knocked-down dizzy eye spin (Eye_L clockwise, Eye_R counter-clockwise)
          // followed by delayed Get_Up (looks up -> sit -> stand)
          const ko = knockedOutRef.current;
          if (ko) {
            ko.elapsed += dt;
            const { left: eL, right: eR } = eyeMeshesRef.current;
            if (ko.elapsed < 2.2) {
              const spinSpeed = 7.5; // rad/s
              if (eL) eL.rotation.z = -ko.elapsed * spinSpeed;
              if (eR) eR.rotation.z = ko.elapsed * spinSpeed;
            } else {
              if (eL) eL.rotation.z = 0;
              if (eR) eR.rotation.z = 0;
              if (!ko.gotUp) {
                ko.gotUp = true;
                personalityRef.current?.request("Get_Up");
              }
              if (ko.elapsed > 6.2) {
                facingIdxRef.current = 0;
    camInitRef.current = false;
    camDanceDwellRef.current = 0;
    camStillDwellRef.current = 0;
    lockedDancePosRef.current = null;
    knockedOutRef.current = null;
              }
            }
          }
          objectsRef.current?.update(dt,ctx.camera);
          // Constrain the complete, final posed robot after all animation layers,
          // before the contact shadows and actual WebGL render. This is not a
          // CSS crop: the model/foot targets move together inside the screen.
          const sideRails=desktop?studio.heroRails(overlayBoundsRef.current.heroLeft,overlayBoundsRef.current.heroRight):null;
          if(desktop&&placedRef.current&&sideRails&&robotModelRef.current&&botRootRef.current){
            const bot=botRootRef.current;
            if(!stageBoundary||stageEyeStyle!==eyeSelectionRef.current){stageBoundary=createRobotHorizontalBounds(robotModelRef.current);stageEyeStyle=eyeSelectionRef.current;}
            stageBounds=stageBoundary.sample();
            const dx=stageCorrection(stageBounds,sideRails);
            if(Math.abs(dx)>1e-8){
              bot.position.x+=dx;
              personalityRef.current?.translateWalkX(dx);
              if(lockedDancePosRef.current)lockedDancePosRef.current.x+=dx;
              bot.updateMatrixWorld(true);
              stageBounds={min:stageBounds.min+dx,max:stageBounds.max+dx};
            }
          }else stageBounds=null;
          // Every studio viewport shares the typography-relative ground lane.
          // Correct the anchor AND planted-foot targets after all animation
          // layers so the stride can settle at a rail without foot snapping.
          if(desktop&&placedRef.current&&botRootRef.current){
            const bot=botRootRef.current;
            const dz=depthCorrection(bot.position.z,studio.walkingDepth(overlayBoundsRef.current.heroBottom));
            if(Math.abs(dz)>1e-8){
              bot.position.z+=dz;
              personalityRef.current?.translateWalkZ(dz);
              if(lockedDancePosRef.current)lockedDancePosRef.current.z+=dz;
              bot.updateMatrixWorld(true);
            }
          }
          const propShadow=desktop?speakerRef.current?.update(dt,{
            placed:placedRef.current,rails:studio.walkingDepth(overlayBoundsRef.current.heroBottom),
            screen:studio.speakerRails,robotX:botRootRef.current?.position.x??0
          }):null;
          mobileLookRef.current?.update(dt, { placed: placedRef.current,propShadow });
          fartEffectRef.current?.update(dt, {
            controller: personalityRef.current,
            headingObject: robotModelRef.current?.parent,
            camera: studio?.camera ?? camera,
            viewport: canvasRef.current?.getBoundingClientRect(),
            placed: placedRef.current,
            settingsOpen: settingsOpenRef.current,
            musicActive: musicActiveRef.current,
            knockedOut: !!knockedOutRef.current,
          });
          // Lightweight 1 Hz low-light check on the camera <video> (does not alter RoomEnvironment/lighting)
          lightClockRef.current += dt;
          if (!desktop && lightClockRef.current >= 1.0) {
            lightClockRef.current = 0;
            const vid = document.querySelector("video");
            if (vid && vid.readyState >= 2) {
              if (!lightCanvasRef.current) {
                const c = document.createElement("canvas");
                c.width = 8;
                c.height = 8;
                lightCanvasRef.current = c;
              }
              const lCtx = lightCanvasRef.current.getContext("2d", { willReadFrequently: true });
              if (lCtx) {
                try {
                  lCtx.drawImage(vid, 0, 0, 8, 8);
                  const d = lCtx.getImageData(0, 0, 8, 8).data;
                  let sum = 0, n = 0;
                  for (let i = 0; i < d.length; i += 4) {
                    sum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
                    n++;
                  }
                  const luma = n ? sum / n : 1;
                  if (luma < 0.14) {
                    darkCountRef.current += 1;
                    brightCountRef.current = 0;
                    if (darkCountRef.current >= 2) setTooDark(true);
                  } else if (luma >= 0.20) {
                    brightCountRef.current += 1;
                    darkCountRef.current = 0;
                    if (brightCountRef.current >= 1) setTooDark(false);
                  }
                } catch {
                  // Ignore cross-origin / transient video read errors
                }
              }
            }
          }
          eyesRef.current?.update?.(now,placedRef.current&&!document.hidden);
          appearanceRef.current?.update(dt, { placed: placedRef.current });
          if(desktop)refreshDesktopCursor(now);

          if (!desktop && !placedRef.current) {
            ctx.raycaster.setFromCamera(centerNdc, ctx.camera);
            const hit = ctx.raycaster.ray.intersectPlane(ctx.groundPlane, hitPoint);
            const dist = hit ? hitPoint.distanceTo(ctx.camera.position) : Infinity;
            if (hit && dist >= 0.15 && dist <= 2.5) {
              reticle.position.set(hitPoint.x, 0, hitPoint.z);
            } else {
              ctx.raycaster.ray.at(0.55, hitPoint);
              reticle.position.set(hitPoint.x, 0, hitPoint.z);
            }
            reticle.visible = false;
          }
        },
        onException: err => {
          setMode("error");
          setErrorMsg(err?.message || (desktop ? "3D preview session encountered an error." : "SLAM camera session encountered an error."));
          setStatus(desktop ? "Preview session error." : "AR session error.");
          if (desktop) stopDesktopPreview();
        },
      };

      if (desktop) {
        customModule.onStart();
        setMode("slam");
        setStatus("Loading robot preview…");
        studio.start(customModule.onUpdate, customModule.onException, {
          isReady:()=>placedRef.current&&!!appearanceRef.current?.ready,
          onQuality:tier=>appearanceRef.current?.setLayerLimit(tier.shells),
        });
        return;
      }

      XR8.clearCameraPipelineModules();
      XR8.addCameraPipelineModules([
        XR8.GlTextureRenderer.pipelineModule(),
        XR8.Threejs.pipelineModule(),
        XR8.XrController.pipelineModule(),
        XR8.FullWindowCanvas.pipelineModule(),
        customModule,
      ]);

      setMode("slam");
      setStatus("Starting 6DoF camera tracking…");

      XR8.run({
        canvas: canvasRef.current,
        allowedDevices: XR8.XrConfig.device().ANY,
      });
    } catch (err) {
      setMode("error");
      setErrorMsg(err?.message || (desktop ? "Unable to start 3D preview." : "Unable to start 8th Wall SLAM engine."));
      if (desktop) stopDesktopPreview();
      setStatus(desktop ? "Preview startup failed." : "SLAM startup failed.");
    }
  }

  function getRobotRegionAt(canvas,x,y) {
    const ctx=xrContextRef.current;
    if(!ctx)return null;
    return pickRobotRegion({
      model:robotModelRef.current,anchor:botRootRef.current,
      raycaster:ctx.raycaster,camera:ctx.camera,rect:canvas.getBoundingClientRect(),x,y,
    });
  }

  function refreshDesktopCursor(now,force=false) {
    const canvas=canvasRef.current;
    if(!canvas)return;
    const ready=!!desktopSessionRef.current&&placedRef.current;
    const hover=desktopHoverRef.current;
    const overCanvas=!!(ready&&hover&&document.elementFromPoint(hover.x,hover.y)===canvas);
    if(overCanvas){
      // Only sample the exact posed mesh for size/head tracking on the
      // existing render loop. Pointer position updates independently.
      if(force||now-desktopHoverSampleRef.current>=65){
        desktopHoverSampleRef.current=now;
        desktopHotRef.current=!!getRobotRegionAt(canvas,hover.x,hover.y);
      }
      desktopPointerAimRef.current=desktopHotRef.current||desktopPressRef.current?null:hover;
    }else{
      desktopPointerAimRef.current=null;desktopHotRef.current=false;desktopHoverSampleRef.current=-Infinity;
    }
    studioCursorRef.current?.refresh();
  }

  function handleDesktopPointerEnter(event) {
    if(!desktopSessionRef.current||event.pointerType==="touch")return;
    desktopHoverRef.current={x:event.clientX,y:event.clientY};
    desktopHoverSampleRef.current=-Infinity;
  }
  function handleDesktopPointerLeave() {
    desktopHoverRef.current=null;
    if(desktopPressRef.current){suppressClickUntilRef.current=performance.now()+450;desktopPressRef.current=null;}
    refreshDesktopCursor(performance.now(),true);
  }
  function handleDesktopPointerDown(event) {
    if(composerGateRef.current){
      // On touch browsers the keyboard can remain focused after a tap
      // outside the textarea. Dismiss it without triggering a robot action.
      if(!composerResultsRef.current&&document.activeElement?.matches("textarea, input, [contenteditable=true]")){
        document.activeElement.blur();
        suppressClickUntilRef.current=performance.now()+600;
      }
      return;
    }
    if(event.pointerType!=="touch"&&desktopSessionRef.current&&placedRef.current&&settingsOpenRef.current&&!musicActiveRef.current){
      if(event.button!==0||!event.isPrimary){styleTapRef.current=null;return;}
      event.currentTarget.focus({preventScroll:true});
      const region=getRobotRegionAt(event.currentTarget,event.clientX,event.clientY);
      styleTapRef.current=region?{id:event.pointerId,x:event.clientX,y:event.clientY}:null;
      if(region)event.currentTarget.setPointerCapture?.(event.pointerId);
      return;
    }
    if(!desktopSessionRef.current||!placedRef.current||musicActiveRef.current||event.button!==0)return;
    if(event.pointerType==="touch"){
      suppressClickUntilRef.current=performance.now()+600;
      desktopHoverRef.current=null;desktopPointerAimRef.current=null;motionAimRef.current=null;
      gestureRef.current.down(event.pointerId,event.clientX,event.clientY,getRobotRegionAt(event.currentTarget,event.clientX,event.clientY),performance.now());
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if(!event.isPrimary)return;
    suppressClickUntilRef.current=0;
    event.currentTarget.focus({preventScroll:true});
    desktopPressRef.current={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    desktopPointerAimRef.current=null;
  }
  function handleStudioTouchMove(event){
    if(gestureRef.current.active)gestureRef.current.move(event.pointerId,event.clientX,event.clientY,performance.now());
  }
  function handleDesktopPointerMove(event) {
    if(composerGateRef.current)return;
    if(!desktopSessionRef.current)return;
    if(event.pointerType!=="touch"&&settingsOpenRef.current){
      const press=styleTapRef.current;
      if(press&&press.id===event.pointerId&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>=12)styleTapRef.current=null;
      if(press)return;
    }
    if(event.pointerType==="touch"){if(!musicActiveRef.current)handleStudioTouchMove(event);return;}
    desktopHoverRef.current={x:event.clientX,y:event.clientY};
    if(musicActiveRef.current){desktopPointerAimRef.current=null;return;}
    const press=desktopPressRef.current;
    if(press&&press.id===event.pointerId){
      if(Math.hypot(event.clientX-press.x,event.clientY-press.y)>=5){press.moved=true;tapBurstRef.current?.cancel();}
    }else personalityRef.current?.pointerActivity();
    // Pointer move does not run the expensive skinned-mesh raycast.
    desktopPointerAimRef.current=desktopHotRef.current||press?null:desktopHoverRef.current;
  }
  function handleDesktopPointerEnd(event) {
    if(composerGateRef.current)return;
    if(event.pointerType!=="touch"&&desktopSessionRef.current&&settingsOpenRef.current){
      const press=styleTapRef.current;styleTapRef.current=null;
      if(press&&press.id===event.pointerId&&event.type==="pointerup"&&Math.hypot(event.clientX-press.x,event.clientY-press.y)<12&&getRobotRegionAt(event.currentTarget,event.clientX,event.clientY))randomizeStyle();
      return;
    }
    if(event.pointerType==="touch"){
      if(!desktopSessionRef.current)return;
      gestureRef.current.up(event.pointerId,event.clientX,event.clientY,performance.now(),event.type!=="pointerup");
      suppressClickUntilRef.current=performance.now()+600;
      return;
    }
    const press=desktopPressRef.current;
    if(!press||press.id!==event.pointerId)return;
    desktopPressRef.current=null;
    if(press.moved||event.type!=="pointerup")suppressClickUntilRef.current=performance.now()+450;
    desktopHoverRef.current=event.type==="pointerup"?{x:event.clientX,y:event.clientY}:null;
    desktopHoverSampleRef.current=-Infinity;
  }

  function handleCanvasClick(event,fromGesture=false) {
    if (mode !== "slam" || settingsOpenRef.current || musicActiveRef.current || pinchRef.current.engaged || personalityRef.current?.isWalking || (!fromGesture&&performance.now() < suppressClickUntilRef.current)) return;
    const ctx = xrContextRef.current;
    const bot = botRootRef.current;
    const reticle = reticleRef.current;
    if (!ctx || !bot || !reticle) return;

    // After placement:
    // - Tap head -> knock down with spinning dizzy eyes
    // - Double-tap body -> Front Flip, triple-tap body -> Back Flip
    if (placedRef.current) {
      if (personalityRef.current) {
        if (!robotModelRef.current || knockedOutRef.current) return;
        const region=getRobotRegionAt(event.currentTarget,event.clientX,event.clientY);
        if (!region) return;
        if (region === "head") {
          tapBurstRef.current?.cancel();
          knockedOutRef.current = { elapsed: 0, gotUp: false };
          personalityRef.current.request("Fall_Back");
          return;
        }
        if (!tapBurstRef.current) tapBurstRef.current = createTapBurst({
          ...(desktopSessionRef.current ? {delay:220,immediateSingle:true,immediateTriple:true} : {}),
          onSingle: name => { if (placedRef.current && !knockedOutRef.current) personalityRef.current?.requestPoke(name); },
          onDouble: () => { if (placedRef.current && !knockedOutRef.current) personalityRef.current?.request("Front_Flip"); },
          onTriple: () => { if (placedRef.current && !knockedOutRef.current) personalityRef.current?.request("Back_Flip"); },
        });
        tapBurstRef.current.tap(region);
      }
      return;
    }

    if (desktopSessionRef.current) return;
    const target = new THREE.Vector3();
    const ndc = new THREE.Vector2(
      (event.clientX / window.innerWidth) * 2 - 1,
      -(event.clientY / window.innerHeight) * 2 + 1,
    );
    ctx.raycaster.setFromCamera(ndc, ctx.camera);
    const hit = ctx.raycaster.ray.intersectPlane(ctx.groundPlane, target);
    const dist = hit ? target.distanceTo(ctx.camera.position) : Infinity;
    if (!hit || dist < 0.15 || dist > 2.5) {
      ctx.raycaster.ray.at(0.55, target);
    }

    bot.position.copy(target);
    bot.updateMatrixWorld(true);
    personalityRef.current?.placedAt?.(ctx.camera);
    bot.visible = true;
    reticle.visible = false;
    placedRef.current = true;
    setPlaced(true);
    setStatus("Bot placed. Use Reset to place somewhere else.");
  }

  function cancelSingleTouchForPinch() {
    if (headHoldTimerRef.current) clearTimeout(headHoldTimerRef.current);
    headHoldTimerRef.current = null;
    swipeStartRef.current = null;
    headDragActiveRef.current = false;
    analogTargetRef.current = { x: 0, y: 0 };
    tapBurstRef.current?.cancel();
    suppressClickUntilRef.current = performance.now() + 450;
  }

  function handleTouchStart(event) {
    if(desktopSessionRef.current)return;
    if (pinchRef.current.start(event.touches, performance.now())) {
      cancelSingleTouchForPinch();
      return;
    }
    if (mode !== "slam" || !placedRef.current) return;
    const t = event.touches?.[0];
    if (!t) return;
    swipeStartRef.current = { x: t.clientX, y: t.clientY };
    headDragActiveRef.current = false;
    analogTargetRef.current = { x: 0, y: 0 };
    if (headHoldTimerRef.current) clearTimeout(headHoldTimerRef.current);
    headHoldTimerRef.current = setTimeout(() => {
      headDragActiveRef.current = true;
      tapBurstRef.current?.cancel();
    }, 220);
  }

  function handleTouchMove(event) {
    if(desktopSessionRef.current)return;
    if (pinchRef.current.move(event.touches, performance.now())) {
      cancelSingleTouchForPinch();
      return;
    }
    const start = swipeStartRef.current;
    if (!start || !headDragActiveRef.current || mode !== "slam" || !placedRef.current) return;
    const t = event.touches?.[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const radius = 64; // full deflection at 64px in any 360° direction
    const mag = Math.hypot(dx, dy);
    if (mag < 6) {
      analogTargetRef.current = { x: 0, y: 0 };
      return;
    }
    const clamped = Math.min(1, mag / radius);
    analogTargetRef.current = {
      x: (dx / mag) * clamped,
      y: (dy / mag) * clamped,
    };
  }

  function handleTouchEnd(event) {
    if(desktopSessionRef.current)return;
    if (pinchRef.current.end(event.touches)) {
      cancelSingleTouchForPinch();
      personalityRef.current?.setWalkIntent(0);
      return;
    }
    if (headHoldTimerRef.current) {
      clearTimeout(headHoldTimerRef.current);
      headHoldTimerRef.current = null;
    }
    const start = swipeStartRef.current;
    const wasHeadDrag = headDragActiveRef.current;
    swipeStartRef.current = null;
    headDragActiveRef.current = false;
    if (wasHeadDrag) {
      suppressClickUntilRef.current = performance.now() + 450;
      tapBurstRef.current?.cancel();
      analogTargetRef.current = { x: 0, y: 0 };
      return;
    }
    if (!start || mode !== "slam" || !placedRef.current || !personalityRef.current) return;
    const t = event.changedTouches?.[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const threshold = 45;
    if (Math.hypot(dx, dy) >= threshold) {
      suppressClickUntilRef.current = performance.now() + 450;
      tapBurstRef.current?.cancel();
    }
    if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.2) {
      const order = ["front", "right", "back", "left"];
      const step = dx > 0 ? 1 : 3;
      const nextIdx = (facingIdxRef.current + step) % 4;
      facingIdxRef.current = nextIdx;
      personalityRef.current.request(order[nextIdx]);
      return;
    }
    if (Math.abs(dy) < threshold || Math.abs(dy) < Math.abs(dx) * 1.2) return;
    if (dy < 0) {
      if (activeClip === "Sit") {
        personalityRef.current.request("Stand_Up");
      } else {
        personalityRef.current.request("Jump_360");
      }
    } else {
      personalityRef.current.request("Sit");
    }
  }

  function resetPlacement() {
    gestureRef.current.clear();keyboardRef.current.clear();wheelRef.current.clear();desktopPointerAimRef.current=null;touchAimRef.current=null;motionAimRef.current=null;
    tapBurstRef.current?.cancel();
    pinchRef.current.cancel();
    facingIdxRef.current = 0;
    camInitRef.current = false;
    camDanceDwellRef.current = 0;
    camStillDwellRef.current = 0;
    lockedDancePosRef.current = null;
    knockedOutRef.current = null;
    const { left: eL, right: eR } = eyeMeshesRef.current;
    if (eL) eL.rotation.z = 0;
    if (eR) eR.rotation.z = 0;
    personalityRef.current?.reset?.();
    mobileLookRef.current?.update(0, { placed: false });
    fartEffectRef.current?.reset?.();
    headControls.reset();
    placedRef.current = false;
    setPlaced(false);
    setScaleMeters(DEFAULT_SCALE_METERS);
    if (botRootRef.current) botRootRef.current.visible = false;
    if (shadowPlaneRef.current) shadowPlaneRef.current.visible = false;
    if (reticleRef.current) reticleRef.current.visible = false;
    const studio = desktopSessionRef.current;
    const bot = botRootRef.current;
    if (studio && bot && modelReady) {
      setPreviewZoom(DEFAULT_PREVIEW_ZOOM);
      studio.resetView();
      bot.position.set(0, 0, 0);
      bot.updateMatrixWorld(true);
      personalityRef.current?.placedAt?.(studio.trackingCamera);
      bot.visible = true;
      placedRef.current = true;
      setPlaced(true);
      setStatus("Robot recentered.");
    } else setStatus("Placement reset. Aim at desk and tap to place.");
  }

  const motionAccessVisible=desktopPreview&&mode==="slam"&&placed&&modelReady&&hudHidden&&
    !appearanceOpen&&!composerOpen&&!motionDismissed&&
    (motionPermission==="requesting"||showStudioMotionAccess(motionPermission));
  useEffect(()=>{
    if(motionAccessVisible){setMotionBannerRetained(true);return;}
    if(!motionBannerRetained)return;
    const delay=window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:360;
    const timer=window.setTimeout(()=>setMotionBannerRetained(false),delay);
    return ()=>window.clearTimeout(timer);
  },[motionAccessVisible,motionBannerRetained]);
  return (
    <main className={styles.shell} data-scene-mode={sceneMode ? "true" : undefined} data-studio-results={composerResults} data-studio-composer={composerOpen} onPointerDownCapture={()=>{if(!settingsOpenRef.current)personalityRef.current?.noteActivity();}} onKeyDownCapture={()=>{if(!settingsOpenRef.current)personalityRef.current?.noteActivity();}}>
      {desktopPreview && !motionAccessVisible && <div className={styles.studioStatusBarSurface} aria-hidden="true" />}
      {desktopPreview && (
        <div className={styles.studioLegalLayer}>
          <p aria-hidden={composerOpen} className={styles.studioLegalNote} data-studio-legal="">
            {sceneMode ? (
              touchControls ? (
                <><strong>Swipe left or right</strong> to switch scenes.</>
              ) : (
                <><strong>Scroll</strong> or press the <strong>left and right arrow keys</strong> to switch scenes.</>
              )
            ) : (
              <>
                By continuing, you agree to Codebanas’s <strong>Terms of Use</strong>.
                {" "}Our <strong>Privacy Policy</strong> explains how we handle your information.
                {" "}Must be 18+.
              </>
            )}
          </p>
          {(motionAccessVisible||motionBannerRetained) && (
            <div className={styles.studioMotionAccess} inert={!motionAccessVisible} aria-hidden={!motionAccessVisible} data-vayn-cursor-solid="">
              <span>Turn on motion access to move head</span>
              <button type="button" className={`${styles.studioMotionAction} ${styles.studioMotionTick}`} disabled={motionPermission==="requesting"} aria-label="Allow motion access" aria-busy={motionPermission==="requesting"} onClick={enableStudioMotion} />
              <button type="button" className={`${styles.studioMotionAction} ${styles.studioMotionClose}`} aria-label="Dismiss motion access" onClick={()=>setMotionDismissed(true)} />
            </div>
          )}
        </div>
      )}
      {desktopPreview && <div className={styles.studioCtaReserve} data-studio-cta-reserve="" aria-hidden="true" />}
      <ArNavbar
        showGetVayn={desktopPreview && hudHidden && mode === "slam" && !composerOpen}
        controlsOpen={!hudHidden||mode==="error"}
        controlsDisabled={musicActive||mode==="error"}
        onControlsToggle={toggleControls}
        drawerOpen={desktopPreview?composerOpen:!hudHidden}
        drawerReady={!sceneMode && mode === "slam" && modelReady && !appearanceOpen && !musicActive}
        onDrawerToggle={sceneMode?()=>{}:(desktopPreview?toggleComposer:()=>{if(!musicActiveRef.current)setHudHidden(hidden=>!hidden);})}
        colorPickerOpen={appearanceOpen}
        colorPickerReady={!sceneMode && mode === "slam" && modelReady && appearanceReady && !musicActive && !composerOpen}
        onColorPickerOpen={sceneMode?()=>{}:(desktopPreview?openAppearance:()=>{setHudHidden(true);setAppearanceOpen(true);})}
        musicActive={musicActive}
        musicReady={!sceneMode && mode === "slam" && modelReady && !appearanceOpen && !composerOpen}
        onMusicToggle={sceneMode?()=>{}:toggleStudioMusic}
        pickerProps={desktopPreview && mode === "slam" ? {
          styleRevision,value:appearanceSettings,onChange:sceneMode?()=>{}:changeAppearance,onPreview:sceneMode?()=>{}:(value=>changeAppearance(value,{preview:true})),onCancel:sceneMode?()=>{}:cancelAppearance
        } : null}
      />
      {desktopPreview && <StudioHero musicState={musicState} overlayBoundsRef={overlayBoundsRef} styleMode={appearanceOpen} styleTier={styleTier} motionPermission={motionPermission} interactionReady={hudHidden&&placed&&modelReady} musicActive={musicActive} composerOpen={composerOpen} composerTyping={composerState.typing} composerResults={composerResults} composerClock={composerClock} sceneMode={sceneMode} sceneIndex={sceneIndex} />}
      {desktopPreview&&composerMounted&&<HomePage studio studioActive={composerOpen} onStudioState={onStudioState} />}
      <img ref={fartImgRef} className={styles.studioFartOverlay} hidden alt="" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        tabIndex={desktopPreview?0:undefined}
        className={styles.arCanvas}
        onContextMenu={event=>{if(desktopSessionRef.current&&touchDeviceRef.current)event.preventDefault();}}
        onClick={sceneMode?undefined:(event=>{if(!desktopSessionRef.current||(event.nativeEvent.pointerType!=="touch"&&!event.nativeEvent.sourceCapabilities?.firesTouchEvents))handleCanvasClick(event);})}
        onPointerDown={sceneMode?undefined:handleDesktopPointerDown}
        onPointerMove={sceneMode?undefined:handleDesktopPointerMove}
        onPointerEnter={handleDesktopPointerEnter}
        onPointerLeave={handleDesktopPointerLeave}
        onPointerUp={handleDesktopPointerEnd}
        onPointerCancel={handleDesktopPointerEnd}
        onLostPointerCapture={handleDesktopPointerEnd}
        onTouchStart={sceneMode?undefined:handleTouchStart}
        onTouchMove={sceneMode?undefined:handleTouchMove}
        onTouchEnd={sceneMode?undefined:handleTouchEnd}
        onTouchCancel={() => {
          if(desktopSessionRef.current)return;
          pinchRef.current.cancel();
          personalityRef.current?.setWalkIntent(0);
          if (headHoldTimerRef.current) clearTimeout(headHoldTimerRef.current);
          headHoldTimerRef.current = null;
          swipeStartRef.current = null;
          headDragActiveRef.current = false;
          analogTargetRef.current = { x: 0, y: 0 };
          suppressClickUntilRef.current = performance.now() + 450;
          tapBurstRef.current?.cancel();
        }}
      />
      {mode === "slam" && !desktopPreview && !placed && <div className={styles.centerReticle} aria-hidden="true" />}

      {mode === "slam" && (
        <button
          type="button"
          onClick={() => setHudHidden(h => !h)}
          aria-label={hudHidden ? "Show Banas controls" : "Hide Banas controls"}
          title={hudHidden ? "Show Banas controls" : "Hide Banas controls"}
          className={styles.hudToggle}
          data-hidden={hudHidden}
          data-touch-studio={desktopPreview&&touchControls}
          style={{
            position: "fixed",
            zIndex: 60,
            width: 36,
            height: 36,
            borderRadius: "9999px",
            border: "1px solid var(--neutral-border-strong)",
            background: "color-mix(in srgb, var(--surface-popup) 86%, transparent)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            color: "var(--color-text)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 0,
            cursor: "var(--cursor-clickable)",
          }}
        >
          {hudHidden ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          )}
        </button>
      )}

      {mode === "slam" && !desktopPreview && tooDark && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 70,
            maxWidth: 280,
            width: "calc(100% - 48px)",
            padding: 20,
            borderRadius: 16,
            border: "1px solid var(--neutral-border-strong)",
            background: "color-mix(in srgb, var(--surface-popup) 94%, transparent)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            color: "var(--color-text)",
            textAlign: "center",
            pointerEvents: "none",
          }}
        >
          <p style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>It&apos;s too dark</p>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, opacity: 0.85 }}>
            Move to a brighter area or turn on a light so AR tracking can see your surface. This message will close automatically once lighting improves.
          </p>
        </div>
      )}

      <div id="vayn-controls" className={styles.hud} data-drawer-hidden={hudHidden && mode !== "error"} inert={hudHidden && mode !== "error" ? true : undefined}>
        <header className={styles.topBar}>
          <div className={styles.statusPanel} data-vayn-cursor-solid>
            <p className={styles.eyebrow}>Banas · 3D Studio</p>
            <p className={styles.statusText}>{status}</p>
            <p className={styles.metaText}>
              ar-robot.glb
              {loadMs !== null ? ` · ${loadMs} ms` : ""}
              {desktopPreview ? " · "+previewZoom+"% preview" : " · "+scaleMeters.toFixed(2)+"m"}
            </p>
          </div>
          <div className={styles.badge} data-vayn-cursor-solid>
            <span className={styles.dot} aria-hidden="true" />
            <span>{mode === "slam" ? (desktopPreview ? "3D Preview" : "6DoF SLAM") : "Ready"}</span>
          </div>
        </header>

        {mode === "error" && (
          <section className={styles.centerCard} data-vayn-cursor-solid data-auto-launch={mode!=="error"} aria-label="Retry preview">
            <h1 className={styles.title}>AR Robot</h1>
            <p className={styles.body}>
              Explore Banas in the interactive 3D studio.
            </p>
            {errorMsg && <div className={styles.errorBox} role="alert">{errorMsg}</div>}
            <button type="button" className={styles.primaryButton} onClick={startAr} disabled={mode === "starting"}>
              Retry preview
            </button>
          </section>
        )}

        {mode === "slam" && !appearanceOpen && (
          <footer id="vayn-controls-drawer" className={styles.bottomBar} data-vayn-cursor-solid>
            {errorMsg && <div className={styles.errorBox} role="alert">{errorMsg}</div>}
            {clipNames.length > 0 && (
              <div className={styles.animRow} role="group" aria-label="Animations">
                {clipNames.filter(name=>!isDanceClip(name)).map(name => (
                  <button
                    key={name}
                    type="button"
                    className={styles.animChip} data-active={activeClip===name} aria-pressed={activeClip===name} disabled={!placed||!modelReady}
                    onClick={() => playAnimation(name)}
                  >
                    {name === "Jump_360" ? "Jump 360" : name.replace(/_/g, " ")}
                  </button>
                ))}
                <button
                  type="button"
                  className={styles.animChip} data-active={activeClip===""} disabled={!placed||!modelReady}
                  onClick={() => playAnimation("")}
                >
                  Rest
                </button>
              </div>
            )}
            {clipNames.includes("Dance") && (
              <div className={styles.danceRow} role="group" aria-label="Dances">
                <span className={styles.sliderLabel}>Dances</span>
                <div className={styles.animRow}>
                  {DANCE_OPTIONS.map(({name,label})=>(
                    <button key={name} type="button" className={styles.animChip} data-active={activeClip===name}
                      aria-pressed={activeClip===name} disabled={!placed||!modelReady} onClick={()=>playAnimation(name)}>{label}</button>
                  ))}
                </div>
              </div>
            )}
            <div className={styles.danceRow} role="group" aria-label="Eyes">
              <span className={styles.sliderLabel}>Eyes</span>
              <div className={styles.animRow}>
                {EYE_OPTIONS.map(({id,label})=>(<button key={id} type="button" className={styles.animChip} data-active={eyeSelection===id}
                  aria-pressed={eyeSelection===id} disabled={!placed||!modelReady} onClick={()=>selectEyes(id)}>{label}</button>))}
              </div>
            </div>
            {desktopPreview&&<div className={styles.danceRow} role="group" aria-label="Verified member badge">
              <span className={styles.sliderLabel}>Verified member badge</span>
              <div className={styles.animRow}>
                <button type="button" role="switch" aria-label="Show verified member badge" aria-checked={badgeOn}
                  className={styles.animChip} data-active={badgeOn} onClick={toggleBadge}>{badgeOn?"On":"Off"}</button>
              </div>
            </div>}
            <div className={styles.danceRow} role="group" aria-label="Plus motion">
              <span className={styles.sliderLabel}>Plus motion</span>
              <div className={styles.animRow}>
                {activePlus?<span className={styles.sliderLabel}>Active</span>:
                  <button type="button" role="switch" aria-label="Preview Plus motion" aria-checked={previewPlus}
                    className={styles.animChip} data-active={previewPlus} disabled={!placed||!modelReady||!objectsReady}
                    onClick={()=>setPreviewPlus(on=>!on)}>{previewPlus?"Preview on":"Preview off"}</button>}
              </div>
            </div>
            <div className={styles.danceRow} role="group" aria-label="Objects">
              <span className={styles.sliderLabel}>Objects</span>
              <div className={styles.animRow}>
                {OBJECT_OPTIONS.filter(({id})=>!showPlus||id!=="crown").map(({id,label})=>(
                  <button key={id} type="button" className={styles.animChip} data-active={objectOptionActive(visibleSelection,id)}
                    aria-pressed={objectOptionActive(visibleSelection,id)} disabled={!placed||!modelReady||!objectsReady}
                    onClick={()=>selectObject(id)}>{label}</button>
                ))}
              </div>
            </div>
            <div className={styles.controlRow} role="group" aria-label="Turn body">
              {["left", "right", "back", "front"].map(dir => (
                <button
                  key={dir}
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => {
                    const order = ["front", "right", "back", "left"];
                    const idx = order.indexOf(dir);
                    if (idx !== -1) facingIdxRef.current = idx;
                    personalityRef.current?.request(dir);
                  }}
                  disabled={!placed || !modelReady}
                >
                  {dir[0].toUpperCase() + dir.slice(1)}
                </button>
              ))}
            </div>
            <ArHeadControls
              ready={headControls.ready}
              selected={headControls.selected}
              onSelect={headControls.select}
              disabled={!placed || !modelReady}
            />
            {desktopPreview&&touchControls&&showStudioMotionAccess(motionPermission)&&<button type="button" className={styles.secondaryButton} onClick={enableStudioMotion}>Enable motion</button>}
            <div className={styles.controlRow}>
              <label className={styles.sliderLabel} htmlFor="ar-scale">
                {desktopPreview ? "Preview size ("+previewZoom+"%)" : "Scale ("+scaleMeters.toFixed(2)+"m)"}
              </label>
              <input
                id="ar-scale"
                className={styles.slider}
                type="range"
                min={desktopPreview ? 75 : 0.08}
                max={desktopPreview ? 120 : 0.35}
                step={desktopPreview ? 1 : 0.01}
                value={desktopPreview ? previewZoom : scaleMeters}
                disabled={walking}
                onChange={event => desktopPreview ? setPreviewZoom(Number(event.target.value)) : setScaleMeters(Number(event.target.value))}
              />
              <button ref={appearanceButtonRef} type="button" className={styles.secondaryButton} disabled={!modelReady || !appearanceReady} aria-haspopup="dialog" onClick={() => setAppearanceOpen(true)}>Appearance</button>
              <button type="button" className={styles.secondaryButton} onClick={resetPlacement}>
                {placed ? "Reset" : "Recenter"}
              </button>
            </div>
          </footer>
        )}
      </div>
      {!desktopPreview && (
        <ArAppearancePanel open={mode === "slam" && appearanceOpen} value={appearanceSettings} onChange={changeAppearance} onClose={closeAppearance} />
      )}
      <div ref={studioCursorDotRef} className={styles.studioCursor} aria-hidden="true" hidden><span className={styles.studioCursorDot}/></div>
    </main>
  );
}
