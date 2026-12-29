import {createNativeEffectPlayer} from "./ar-native-effects.mjs";
// One shared audio context for gesture-unlocked, non-looping character effects.
export const FURRY_STEP_SOURCES = ["/vayn-sfx/furry-step-1.wav", "/vayn-sfx/furry-step-2.wav"];

export const JUMP_WHOOSH_SOURCE = "/vayn-sfx/jump-tiny-whoosh.wav";

// iOS treats Web Audio as ambient (and may mute it with the silent switch),
// while the HTML music player uses a media playback session. Request the same
// output category for intentional game sounds, only on Apple handhelds.
export function isAppleMobileEffects(nav=globalThis.navigator) {
  return /iPhone|iPad|iPod/i.test(nav?.userAgent??"") ||
    (/Macintosh|MacIntel/i.test((nav?.userAgent??"")+" "+(nav?.platform??""))&&nav?.maxTouchPoints>1);
}
export function mobilePlaybackAudioSession(nav=globalThis.navigator) {
  return isAppleMobileEffects(nav)?nav?.audioSession:null;
}

export function createFootstepPlayer({
  jumpSource = null,
  useNative = isAppleMobileEffects()&&typeof globalThis.Audio==="function",
  nativeOptions = {},
  getAudioSession = mobilePlaybackAudioSession,
  createContext = () => {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    return Context ? new Context() : null;
  },
  fetchSample = async src => {
    const response = await fetch(src);
    if (!response.ok) throw new Error("Footstep sample unavailable");
    return response.arrayBuffer();
  },
} = {}) {
  const sources = jumpSource ? [...FURRY_STEP_SOURCES,jumpSource] : FURRY_STEP_SOURCES;
  if(useNative){
    try{return createNativeEffectPlayer({sources,fetchSample,...nativeOptions});}catch{}
  }
  let context = null, disposed = false;
  let playbackSession = null, previousSessionType = null;
  const buffers = sources.map(()=>null), voices = new Set();
  try { context = createContext(); } catch {}
  // Decode once, while the studio loads. Decode or autoplay failures must never
  // interrupt locomotion, and missed contacts must never be played later.
  const ready = Promise.all(sources.map(async (src, index) => {
    if (!context) return;
    try {
      const bytes = await fetchSample(src);
      if (disposed) return;
      const buffer = await context.decodeAudioData(bytes);
      if (!disposed) buffers[index] = buffer;
    } catch {}
  }));
  function unlock() {
    if (disposed || !context || context.state==="closed") return;
    // Set the audio category on the actual trusted interaction even when
    // Web Audio already reports "running" (which does not mean audible on iOS).
    // No silent looping media, music playback, or new permission prompt.
    try {
      const session=getAudioSession();
      if(session&&session.type!=="playback"){
        const previous=session.type;
        session.type="playback";
        if(session.type==="playback"&&!playbackSession){
          playbackSession=session;
          previousSessionType=previous;
        }
      }
    } catch {} // Optional API: retain ordinary Web Audio on older browsers.
    if (!["suspended", "interrupted"].includes(context.state)) return;
    try { Promise.resolve(context.resume()).catch(() => {}); } catch {}
  }
  function step({number} = {}) {
    if (disposed || !context || context.state !== "running" || !Number.isInteger(number) || number < 1) return false;
    return play((number - 1) % 2);
  }
  function play(index) {
    if (disposed || !context || context.state !== "running") return false;
    const buffer = buffers[index];
    if (!buffer) return false;
    let source;
    try {
      source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = false;
      source.connect(context.destination);
      voices.add(source);
      source.onended = () => { voices.delete(source); source.disconnect(); };
      source.start();
      return true;
    } catch {
      if (source) { voices.delete(source); try { source.disconnect(); } catch {} }
      return false;
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const voice of voices) {
      voice.onended = null;
      try { voice.stop(); voice.disconnect(); } catch {}
    }
    voices.clear();
    if (context) { try { Promise.resolve(context.close()).catch(() => {}); } catch {} }
    // Restore the prior page audio category when leaving the studio, unless
    // another feature has already changed it.
    try {
      if(playbackSession?.type==="playback"&&previousSessionType!=null)playbackSession.type=previousSessionType;
    } catch {}
    playbackSession=null;
    buffers.fill(null);
    context = null;
  }
  return {ready, unlock, step, jump:()=>play(2), dispose};
}
