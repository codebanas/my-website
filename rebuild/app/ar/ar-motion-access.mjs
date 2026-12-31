// A narrow desktop window is not a handheld with physical motion sensors.
// iPadOS can present a Mac desktop UA; multitouch distinguishes that case.
function permissionTypes(win) {
  // iOS WebKit uses one device orientation and motion permission. Invoke it
  // directly on the gesture stack, before awaiting any other permission.
  const nav=win.navigator;
  const ua=nav?.userAgent??"";
  const ios=/iPhone|iPad|iPod/.test(ua)||
    (/Macintosh|MacIntel/.test(ua+" "+(nav?.platform??""))&&nav?.maxTouchPoints>1);
  if(ios&&/AppleWebKit/.test(ua)&&typeof win.DeviceMotionEvent?.requestPermission==="function"){
    return [win.DeviceMotionEvent];
  }
  return [...new Set([win.DeviceOrientationEvent,win.DeviceMotionEvent])]
    .filter(type=>typeof type?.requestPermission==="function");
}
export function studioMotionAvailability(win) {
  const nav=win?.navigator;
  const ua=nav?.userAgent??"";
  const touch=Number(nav?.maxTouchPoints)>0;
  const handheld=nav?.userAgentData?.mobile===true ||
    /Android|iPhone|iPad|iPod|Windows Phone/i.test(ua) ||
    (/Macintosh|MacIntel/i.test(ua+" "+(nav?.platform??""))&&nav.maxTouchPoints>1);
  if(!touch||!handheld||win.isSecureContext===false||typeof win.DeviceOrientationEvent!=="function")return "unavailable";
  return permissionTypes(win).length?"prompt":"enabled";
}
export function showStudioMotionAccess(permission) {
  return ["prompt","denied","retry"].includes(permission);
}
// Verify retained access without triggering a new permission request. Safari
// may not expose accelerometer/gyroscope through the Permissions API, so a
// real, finite orientation sample is also sufficient proof of current access.
export function watchStudioMotionAccess(win,onChange,{waitMs=1500}={}) {
  const availability=studioMotionAvailability(win);
  if(availability!=="prompt"){onChange(availability);return ()=>{};}
  let active=true,timer=null;
  const stop=()=>{
    if(!active)return;
    active=false;
    if(timer!==null)win.clearTimeout(timer);
    win.removeEventListener("deviceorientation",onOrientation);
  };
  const enabled=()=>{
    if(!active)return;
    stop();
    onChange("enabled");
  };
  const onOrientation=event=>{
    if(event.isTrusted!==false&&Number.isFinite(event.beta)&&Number.isFinite(event.gamma))enabled();
  };
  onChange("checking");
  win.addEventListener("deviceorientation",onOrientation,{passive:true});
  timer=win.setTimeout(()=>{
    // Continue listening after the grace period in case the first hardware
    // reading arrives late (for example after returning from a background tab).
    if(active)onChange("prompt");
  },waitMs);
  const permissions=win.navigator?.permissions;
  if(typeof permissions?.query==="function"){
    Promise.resolve().then(()=>Promise.all(
      ["accelerometer","gyroscope"].map(name=>permissions.query({name}))
    )).then(states=>{
      if(states.every(result=>result.state==="granted"))enabled();
    }).catch(()=>{}); // Unsupported names are normal on some mobile browsers.
  }
  return stop;
}
export async function requestStudioMotionAccess(win,granted=new Set()) {
  const availability=studioMotionAvailability(win);
  if(availability!=="prompt")return availability;
  // Avoid competing permission dialogs. On browsers that require a fresh
  // gesture for the second sensor, the next tap resumes at that sensor.
  for(const type of permissionTypes(win)){
    if(granted.has(type))continue;
    try {
      const result=await type.requestPermission();
      if(result==="denied")return "denied";
      if(result!=="granted")return "retry";
      granted.add(type);
    } catch { return "retry"; }
  }
  return "enabled";
}
