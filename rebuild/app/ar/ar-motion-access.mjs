// A narrow desktop window is not a handheld with physical motion sensors.
// iPadOS can present a Mac desktop UA; multitouch distinguishes that case.
function permissionTypes(win) {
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
  return ["prompt","requesting","denied"].includes(permission);
}
export async function requestStudioMotionAccess(win) {
  const availability=studioMotionAvailability(win);
  if(availability!=="prompt")return availability;
  try {
    // Invoke both browser permission methods synchronously within the tap.
    const results=await Promise.all(permissionTypes(win).map(type=>type.requestPermission()));
    return results.every(result=>result==="granted")?"enabled":"denied";
  } catch { return "denied"; }
}
