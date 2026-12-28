// The two independent bags exhaust every entry before reshuffling and avoid
// consecutive repeats even across a cycle boundary.
export function createShuffleBag(items, random = Math.random) {
  const pool = [...new Set(items)];
  let bag = [], last;
  return {
    next() {
      if (!pool.length) return undefined;
      if (!bag.length) {
        bag = pool.slice();
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.min(i, Math.max(0, Math.floor(random() * (i + 1))));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        if (bag.length > 1 && bag[0] === last) {
          const j = 1 + Math.min(bag.length - 2, Math.max(0, Math.floor(random() * (bag.length - 1))));
          [bag[0], bag[j]] = [bag[j], bag[0]];
        }
      }
      last = bag.shift();
      return last;
    }
  };
}

// Own exactly one audio element. Do not instantiate or request music until
// the website visitor presses Play. No widget, streaming service or autoplay.
export function createStudioMusicPlayer({
  tracks, dances, createAudio = () => new Audio(), random = Math.random,
  onState = () => {}, onDance = () => {}, onDanceStop = () => {}
}) {
  const trackBag = createShuffleBag(tracks, random);
  const danceBag = createShuffleBag(dances, random);
  let audio = null, generation = 0, running = false, disposed = false, confirmed = false;
  let track = null;

  function releaseAudio() {
    if (!audio) return;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }
  function finish(status = "idle") {
    generation++;
    running = false;
    confirmed = false;
    track = null;
    releaseAudio();
    onDanceStop();
    onState(status);
  }
  function ended() {
    if (running && confirmed && audio?.ended) startNext();
  }
  function error() {
    if (running && audio?.error) finish("error");
  }
  function startNext() {
    if (!running || disposed) return;
    const next = trackBag.next();
    if (!next) { finish("error"); return; }
    if (!audio) {
      audio = createAudio();
      audio.preload = "none";
      audio.addEventListener("ended", ended);
      audio.addEventListener("error", error);
    }
    const token = ++generation;
    confirmed = false;
    track = next;
    audio.src = next;
    onState("loading");
    // Invoke play synchronously in the user event stack; Safari/Chrome
    // require activation for the first audible playback.
    let played;
    try { played = audio.play(); }
    catch { if (token === generation) finish("error"); return; }
    Promise.resolve(played).then(() => {
      if (disposed || !running || token !== generation) return;
      confirmed = true;
      onState("playing");
      const dance = danceBag.next();
      if (dance !== undefined) onDance(dance);
    }, () => { if (!disposed && running && token === generation) finish("error"); });
  }
  function start() {
    if (running || disposed) return false;
    running = true;
    startNext();
    return true;
  }
  function stop() {
    if (!running) return false;
    finish();
    return true;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    generation++;
    running = false;
    confirmed = false;
    if (audio) {
      audio.removeEventListener("ended", ended);
      audio.removeEventListener("error", error);
      releaseAudio();
      audio = null;
    }
    onDanceStop();
  }
  return { start, stop, toggle() { return running ? stop() : start(); }, dispose,
    get running() { return running; }, get currentTrack() { return track; } };
}
