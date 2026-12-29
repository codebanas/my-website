// iOS Safari may render Web Audio inaudible even after resume(). Native
// HTMLAudioElement playback is the same media route as the working music
// button. Prime each reusable effect element on a real user gesture, then
// use only the original non-looping samples at animation cue time.
function silentPrimer() {
  const bytes=new Uint8Array(44+1600),view=new DataView(bytes.buffer);
  const write=(at,value)=>{for(let i=0;i<value.length;i++)bytes[at+i]=value.charCodeAt(i);};
  write(0,"RIFF");view.setUint32(4,bytes.length-8,true);write(8,"WAVE");write(12,"fmt ");
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,8000,true);view.setUint32(28,16000,true);view.setUint16(32,2,true);
  view.setUint16(34,16,true);write(36,"data");view.setUint32(40,1600,true);
  return "data:audio/wav;base64,"+btoa(String.fromCharCode(...bytes));
}

export function createNativeEffectPlayer({
  sources, createAudio=()=>new Audio(), fetchSample,
  createSampleURL=bytes=>URL.createObjectURL(new Blob([bytes],{type:"audio/wav"})),
  revokeSampleURL=url=>URL.revokeObjectURL(url),
  setTimer=setTimeout,clearTimer=clearTimeout,
}){
  const silent=silentPrimer();
  let disposed=false;
  const slots=sources.map(src=>{
    const audio=createAudio();
    audio.preload="auto";audio.loop=false;audio.muted=false;
    audio.src=silent;
    return {audio,src,url:null,primed:false,pending:false,generation:0,timer:null};
  });
  const ready=Promise.all(slots.map(async slot=>{
    try{
      const bytes=await fetchSample(slot.src);
      if(disposed||slot.primed)return;
      slot.url=createSampleURL(bytes);
    }catch{}
  }));
  function cancelTimer(slot){if(slot.timer!==null){clearTimer(slot.timer);slot.timer=null;}}
  function unlock(event){
    if(disposed)return;
    // iOS touch activation occurs on release, not pointerdown/touchstart.
    if(event?.type==="touchstart"||(event?.type==="pointerdown"&&event.pointerType==="touch"))return;
    for(const slot of slots){
      if(slot.primed||slot.pending)continue;
      const audio=slot.audio;
      slot.pending=true;
      const token=++slot.generation;
      try{
        audio.src=silent;audio.muted=false;audio.loop=false;
        // This must run synchronously inside the gesture, before any await.
        Promise.resolve(audio.play()).then(()=>{
          if(disposed||token!==slot.generation)return;
          audio.pause();audio.src=slot.url??slot.src;audio.load();
          slot.primed=true;slot.pending=false;
        }).catch(()=>{if(!disposed&&token===slot.generation)slot.pending=false;});
      }catch{slot.pending=false;}
    }
  }
  function play(index){
    const slot=slots[index];
    if(disposed||!slot?.primed)return false;
    const audio=slot.audio,token=++slot.generation;
    cancelTimer(slot);
    try{
      audio.pause();
      try{audio.currentTime=0;}catch{}
      audio.loop=false;audio.muted=false;
      const started=audio.play();
      // Avoid delayed footsteps if Safari cannot start the already-prefetched
      // one-shot promptly. Once playback actually starts, it ends naturally.
      slot.timer=setTimer(()=>{
        if(disposed||token!==slot.generation)return;
        slot.generation++;slot.timer=null;audio.pause();
      },index===2?250:120);
      Promise.resolve(started).then(()=>{
        if(!disposed&&token===slot.generation)cancelTimer(slot);
      }).catch(()=>{
        if(disposed||token!==slot.generation)return;
        cancelTimer(slot);slot.primed=false;audio.pause();
      });
      return true;
    }catch{cancelTimer(slot);slot.primed=false;return false;}
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    for(const slot of slots){
      slot.generation++;cancelTimer(slot);
      try{slot.audio.pause();slot.audio.removeAttribute("src");slot.audio.load();}catch{}
      if(slot.url)try{revokeSampleURL(slot.url);}catch{}
    }
  }
  return {ready,unlock,step:({number}={})=>Number.isInteger(number)&&number>=1?play((number-1)%2):false,jump:()=>play(2),dispose};
}
