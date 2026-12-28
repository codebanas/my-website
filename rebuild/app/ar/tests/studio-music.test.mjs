import assert from "node:assert/strict";
import { test } from "node:test";
import { statSync } from "node:fs";
import { createShuffleBag, createStudioMusicPlayer } from "../ar-music-player.mjs";
import { MUSIC_TRACKS } from "../ar-music-tracks.mjs";
import { DANCE_OPTIONS } from "../ar-dances.mjs";

class FakeAudio {
  constructor(){ this.listeners=new Map(); this.plays=[]; this.pauses=0; this.loads=0; this.ended=false; }
  addEventListener(name,fn){this.listeners.set(name,fn);}
  removeEventListener(name){this.listeners.delete(name);}
  play(){this.ended=false;this.error=null;return new Promise((resolve,reject)=>this.plays.push({src:this.src,resolve,reject}));}
  pause(){this.pauses++;}
  removeAttribute(name){if(name==="src")this.src="";}
  load(){this.loads++;}
  end(){this.ended=true;this.listeners.get("ended")?.();}
}
const flush=async()=>{await Promise.resolve();await Promise.resolve();};

test("shuffle bags exhaust every unique choice, including cycle boundaries",()=>{
  for(const items of [MUSIC_TRACKS,DANCE_OPTIONS.map(x=>x.name)]){
    const bag=createShuffleBag(items,()=>0);
    let last;
    for(let cycle=0;cycle<5;cycle++){
      const seen=new Set();
      for(let i=0;i<items.length;i++){
        const item=bag.next();
        assert.notEqual(item,last); assert.ok(!seen.has(item));
        seen.add(item);last=item;
      }
      assert.equal(seen.size,items.length);
    }
  }
});
test("all 28 supplied local tracks exist; no external player URLs",()=>{
  assert.equal(MUSIC_TRACKS.length,28);
  assert.equal(new Set(MUSIC_TRACKS).size,28);
  for(const src of MUSIC_TRACKS){
    assert.match(src,/^\/vayn-music\/[\w-]+\.mp3$/);
    assert.ok(statSync(new URL("../../../public"+src,import.meta.url)).size>100_000);
  }
});
test("lazy play starts one dance per successful track; next song and dance differ; stop cancels playback",async()=>{
  let audio, states=[],dances=[],stops=0;
  const player=createStudioMusicPlayer({tracks:["a","b","c"],dances:["x","y","z"],random:()=>0,
    createAudio:()=>audio=new FakeAudio(),onState:s=>states.push(s),onDance:d=>dances.push(d),onDanceStop:()=>stops++});
  assert.equal(audio,undefined);
  assert.equal(player.toggle(),true);
  assert.equal(audio.plays.length,1);
  assert.equal(states.at(-1),"loading");
  assert.equal(dances.length,0);
  audio.plays[0].resolve();await flush();
  assert.equal(states.at(-1),"playing");assert.equal(dances.length,1);
  audio.end();
  assert.equal(audio.plays.length,2);
  assert.notEqual(audio.plays[0].src,audio.plays[1].src);
  audio.plays[1].resolve();await flush();
  assert.equal(dances.length,2);assert.notEqual(dances[0],dances[1]);
  player.toggle();assert.equal(states.at(-1),"idle");assert.equal(stops,1);
  assert.equal(audio.src,"");assert.equal(audio.pauses,1);
  player.toggle();assert.notEqual(audio.plays[1].src,audio.plays[2].src);
  player.toggle();audio.plays[2].resolve();await flush();
  assert.equal(dances.length,2,"late resolution must not revive stopped dance");
  assert.equal(states.at(-1),"idle");
  player.dispose();
  assert.equal(audio.listeners.size,0);
});
test("failed playback returns to a retryable play state without starting a dance",async()=>{
  const audio=new FakeAudio();let state,dances=0;
  const player=createStudioMusicPlayer({tracks:["a","b"],dances:["x"],createAudio:()=>audio,onState:s=>state=s,onDance:()=>dances++});
  player.start();audio.plays[0].reject(new Error("blocked"));await flush();
  assert.equal(state,"error");assert.equal(player.running,false);assert.equal(dances,0);
  player.start();audio.plays[1].resolve();await flush();
  assert.equal(state,"playing");assert.equal(dances,1);player.dispose();
});
