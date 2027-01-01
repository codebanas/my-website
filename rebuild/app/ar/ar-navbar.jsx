"use client";

import Navigation from "../navigation";
import { ArColorPicker } from "./ar-color-picker.jsx";
import styles from "../navigation.module.css";

function ToolIcon({ name, drawerOpen }) {
  if (name === "color-picker") {
    return <span className={styles.controlIcon} aria-hidden="true" style={{backgroundColor:"currentColor",mask:'url("/nav/color-picker-2165-7051.svg") center / contain no-repeat',WebkitMask:'url("/nav/color-picker-2165-7051.svg") center / contain no-repeat'}} />;
  }
  if (name === "world") {
    return <span className={styles.controlIcon} aria-hidden="true" style={{backgroundColor:"currentColor",mask:'url("/nav/world-2165-5647.svg") center / contain no-repeat',WebkitMask:'url("/nav/world-2165-5647.svg") center / contain no-repeat'}} />;
  }
  return (
    <svg className={styles.controlIcon} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === "scan" && (
        <>
          <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
          <rect x="8" y="7" width="8" height="10" rx="1.5" />
          <path d="M5 12h14" />
        </>
      )}
      {name === "drawer" && (
        <>
          <rect x="4" y="13" width="16" height="7" rx="2" />
          <path d={drawerOpen ? "M8 5L12 9L16 5" : "M8 9L12 5L16 9"} />
        </>
      )}
    </svg>
  );
}

export function ArNavbar({ controlsOpen, controlsDisabled, onControlsToggle, drawerOpen, drawerReady, onDrawerToggle, colorPickerOpen, colorPickerReady, onColorPickerOpen, pickerProps, showGetVayn }) {
  const normalTools=(
    <>
      <button type="button" className={styles.controlToggle} onClick={onColorPickerOpen} disabled={!colorPickerReady}
        aria-label="Open color picker" aria-expanded={!!colorPickerOpen} title="Change colors">
        <ToolIcon name="color-picker" />
      </button>
      <button type="button" className={styles.controlToggle} disabled aria-label="Scan — camera AR coming later" title="Camera AR coming later">
        <ToolIcon name="scan" />
      </button>
      <button type="button" className={styles.controlToggle} onClick={onDrawerToggle} disabled={!drawerReady}
        aria-label={drawerOpen ? "Close Ask Vayn" : "Open Ask Vayn"}
        aria-expanded={drawerOpen} 
        title={drawerOpen ? "Close Ask Vayn" : "Open Ask Vayn"}>
        <ToolIcon name="drawer" drawerOpen={drawerOpen} />
      </button>
      <button type="button" className={styles.controlToggle} disabled aria-label="World — coming later" title="World — coming later">
        <ToolIcon name="world" />
      </button>
    </>
  );
  // The same wheel stays mounted across edit mode; a drag can open it and
  // retain pointer capture as the navigation changes around it.
  const editing=!!(colorPickerOpen&&pickerProps);
  const navigation=({pill,cancel,swap,pricing}={})=>
    <Navigation placement="bottom" menuOpen={controlsOpen} onMenuToggle={onControlsToggle}
      menuLabel="Vayn controls" menuPanelId="vayn-controls" menuDisabled={controlsDisabled}
      centerSlot={<>{pill}{pickerProps?<div className={styles.studioToolGroups}>
        <div className={styles.studioToolGroup} data-visible={!editing} inert={editing} aria-hidden={editing}>{normalTools}</div>
        <div className={styles.studioToolGroup} data-visible={editing} inert={!editing} aria-hidden={!editing}>{cancel}{swap}{pricing}</div>
      </div>:normalTools}</>}
    />;
  return pickerProps?<ArColorPicker {...pickerProps} open={colorPickerOpen} enabled={colorPickerReady} showPill={showGetVayn} onOpen={onColorPickerOpen}>{navigation}</ArColorPicker>:navigation();
}
