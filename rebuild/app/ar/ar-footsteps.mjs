// One short PCM sample per planted foot, never an audio loop.
export const FURRY_STEP_SOURCES = ["/vayn-sfx/furry-step-1.wav", "/vayn-sfx/furry-step-2.wav"];

export function createFootstepPlayer({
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
  let context = null, disposed = false;
  const buffers = [null, null], voices = new Set();
  try { context = createContext(); } catch {}
  // Decode once, while the studio loads. Decode or autoplay failures must never
  // interrupt locomotion, and missed contacts must never be played later.
  const ready = Promise.all(FURRY_STEP_SOURCES.map(async (src, index) => {
    if (!context) return;
    try {
      const bytes = await fetchSample(src);
      if (disposed) return;
      const buffer = await context.decodeAudioData(bytes);
      if (!disposed) buffers[index] = buffer;
    } catch {}
  }));
  function unlock() {
    if (disposed || !context || !["suspended", "interrupted"].includes(context.state)) return;
    try { Promise.resolve(context.resume()).catch(() => {}); } catch {}
  }
  function step({number} = {}) {
    if (disposed || !context || context.state !== "running" || !Number.isInteger(number) || number < 1) return false;
    const buffer = buffers[(number - 1) % 2];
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
    buffers.fill(null);
    context = null;
  }
  return {ready, unlock, step, dispose};
}
