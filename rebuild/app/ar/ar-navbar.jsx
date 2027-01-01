"use client";

import Navigation from "../navigation";
import { ArColorPicker } from "./ar-color-picker.jsx";
import styles from "../navigation.module.css";

function MaskIcon({ src }) {
  return (
    <span
      className={styles.controlIcon}
      aria-hidden="true"
      style={{
        backgroundColor: "currentColor",
        mask: `url("${src}") center / contain no-repeat`,
        WebkitMask: `url("${src}") center / contain no-repeat`,
      }}
    />
  );
}

function ToolIcon({ name, drawerOpen, musicActive }) {
  if (name === "color-picker") return <MaskIcon src="/nav/color-picker-4950-104.svg?v=2" />;
  if (name === "music") return <MaskIcon src={musicActive ? "/nav/stop-4949-49.svg?v=2" : "/nav/play-4950-58.svg?v=2"} />;
  if (name === "drawer") return <MaskIcon src={drawerOpen ? "/nav/drawer-close-4921-19.svg?v=2" : "/nav/drawer-open-4921-16.svg?v=2"} />;
  if (name === "world") return <MaskIcon src="/nav/world-4950-72.svg?v=2" />;
  return null;
}

export function ArNavbar({
  controlsOpen,
  controlsDisabled,
  onControlsToggle,
  drawerOpen,
  drawerReady,
  onDrawerToggle,
  colorPickerOpen,
  colorPickerReady,
  onColorPickerOpen,
  musicActive,
  musicReady,
  onMusicToggle,
  pickerProps,
  showGetVayn,
}) {
  const normalTools = (
    <>
      <button type="button" className={styles.controlToggle} onClick={onColorPickerOpen} disabled={!colorPickerReady}
        aria-label="Open color picker" aria-expanded={!!colorPickerOpen} title="Change colors">
        <ToolIcon name="color-picker" />
      </button>
      <button type="button" className={styles.controlToggle} onClick={onMusicToggle} disabled={!musicReady}
        aria-label={musicActive ? "Stop music and dancing" : "Play music and dance"}
        aria-pressed={!!musicActive}
        title={musicActive ? "Stop music" : "Play music"}>
        <ToolIcon name="music" musicActive={musicActive} />
      </button>
      <button type="button" className={styles.controlToggle} onClick={onDrawerToggle} disabled={!drawerReady}
        aria-label={drawerOpen ? "Close Ask Banas" : "Open Ask Banas"}
        aria-expanded={drawerOpen}
        title={drawerOpen ? "Close Ask Banas" : "Open Ask Banas"}>
        <ToolIcon name="drawer" drawerOpen={drawerOpen} />
      </button>
      <button type="button" className={styles.controlToggle} disabled aria-label="World — coming later" title="World — coming later">
        <ToolIcon name="world" />
      </button>
    </>
  );
  // The same wheel stays mounted across edit mode; a drag can open it and
  // retain pointer capture as the navigation changes around it.
  const editing = !!(colorPickerOpen && pickerProps);
  const navigation = ({ pill, cancel, swap, pricing } = {}) => (
    <Navigation placement="bottom" menuOpen={controlsOpen} onMenuToggle={onControlsToggle}
      menuLabel="Banas controls" menuPanelId="vayn-controls" menuDisabled={controlsDisabled}
      centerSlot={<>{pill}{pickerProps ? <div className={styles.studioToolGroups}>
        <div className={styles.studioToolGroup} data-visible={!editing} inert={editing} aria-hidden={editing}>{normalTools}</div>
        <div className={styles.studioToolGroup} data-visible={editing} inert={!editing} aria-hidden={!editing}>{cancel}{swap}{pricing}</div>
      </div> : normalTools}</>}
    />
  );
  return pickerProps
    ? <ArColorPicker {...pickerProps} open={colorPickerOpen} enabled={colorPickerReady} showPill={showGetVayn} onOpen={onColorPickerOpen}>{navigation}</ArColorPicker>
    : navigation();
}
