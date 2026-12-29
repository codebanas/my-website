import assert from "node:assert/strict";
import fs from "node:fs";
import {createFootstepPlayer,FURRY_STEP_SOURCES,JUMP_WHOOSH_SOURCE,mobilePlaybackAudioSession,isAppleMobileEffects} from "../ar-footsteps.mjs";

const played=[], requests=[], nodes=[];
const ctx={
  state:"suspended",destination:{},resumes:0,closes:0,
  async resume(){this.resumes++;this.state="running";},
  async decodeAudioData(bytes){return {id:bytes};},
  createBufferSource(){
    const node={loop:true,connect(dest){assert.equal(dest,ctx.destination);},
      start(){played.push(this.buffer.id);},stop(){this.stopped=true;},disconnect(){this.disconnected=true;}};
    nodes.push(node);return node;
  },
  async close(){this.closes++;this.state="closed";}
};
const p=createFootstepPlayer({createContext:()=>ctx,fetchSample:async src=>{requests.push(src);return src;}});
assert.equal(p.step({number:1}),false,"no pre-unlock sound");
await p.ready;
assert.deepEqual(requests,FURRY_STEP_SOURCES);
assert.equal(p.step({number:1}),false,"no stale backlog");
p.unlock();
assert.equal(ctx.resumes,1);
for(const number of [1,2,3,4])assert.equal(p.step({number,final:number===4}),true);
assert.deepEqual(played,[...FURRY_STEP_SOURCES,...FURRY_STEP_SOURCES]);
assert.ok(nodes.every(n=>n.loop===false));
nodes[0].onended();assert.ok(nodes[0].disconnected);
assert.equal(played.length,4,"no timer, loop or additional queued sound");
assert.equal(p.step({number:0}),false);
p.dispose();assert.equal(ctx.closes,1);assert.ok(nodes.slice(1).every(n=>n.stopped&&n.disconnected));
assert.equal(p.step({number:5}),false);
p.dispose();assert.equal(ctx.closes,1);
const noAudio=createFootstepPlayer({createContext:()=>null});await noAudio.ready;assert.equal(noAudio.step({number:1}),false);noAudio.dispose();

for (const src of FURRY_STEP_SOURCES) {
  const wav=fs.readFileSync(new URL("../../.."+"/public"+src,import.meta.url));
  assert.equal(wav.toString("ascii",0,4),"RIFF");
  assert.equal(wav.readUInt16LE(22),1);
  assert.equal(wav.readUInt32LE(24),48000);
  const duration=wav.readUInt32LE(40)/wav.readUInt32LE(28);
  assert.ok(duration>0.08&&duration<0.20,"clip shorter than shortest gait step");
}
console.log("PASS one-shot alternation, autoplay safety, no backlog, cleanup and trimmed sample lengths");

// Mobile Web Audio can be running but still inaudible until the iOS media
// category is selected. Test both states with no HTMLAudioElement or music.
const audioSession={type:"auto"};
const audioNav={userAgent:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",maxTouchPoints:5,audioSession};
assert.equal(mobilePlaybackAudioSession(audioNav),audioSession);
assert.equal(mobilePlaybackAudioSession({userAgent:"Macintosh",platform:"MacIntel",maxTouchPoints:5,audioSession}),audioSession);
assert.equal(mobilePlaybackAudioSession({userAgent:"Macintosh",platform:"MacIntel",maxTouchPoints:0,audioSession}),null);
assert.equal(mobilePlaybackAudioSession({userAgent:"Android",maxTouchPoints:5,audioSession}),null);
for(const initial of ["suspended","running","interrupted"]){
  const sound=[];
  const media={type:"auto"};
  const mobileCtx={state:initial,destination:{},resumes:0,
    async resume(){assert.equal(media.type,"playback","media category before context resume");this.resumes++;this.state="running";},
    async decodeAudioData(src){return src;},
    createBufferSource(){return {connect(){},disconnect(){},start(){assert.equal(media.type,"playback");sound.push(this.buffer);},stop(){}};},
    async close(){this.state="closed";}
  };
  const player=createFootstepPlayer({jumpSource:JUMP_WHOOSH_SOURCE,createContext:()=>mobileCtx,getAudioSession:()=>media,fetchSample:async src=>src});
  await player.ready;
  assert.equal(media.type,"auto","do not change device audio session on launch");
  player.unlock();
  assert.equal(media.type,"playback");
  assert.equal(player.step({number:1}),true);
  assert.equal(player.jump(),true);
  assert.equal(player.step({number:2}),true);
  assert.deepEqual(sound,[FURRY_STEP_SOURCES[0],JUMP_WHOOSH_SOURCE,FURRY_STEP_SOURCES[1]]);
  player.unlock();
  assert.equal(mobileCtx.resumes,initial==="running"?0:1);
  mobileCtx.state="interrupted";
  player.unlock();
  assert.equal(mobileCtx.state,"running","reconnect after system interruption");
  player.dispose();
  assert.equal(media.type,"auto","restore original category when leaving studio");
}
const unsupportedCtx={state:"suspended",async resume(){this.state="running";},async decodeAudioData(src){return src;},async close(){}};
const fallback=createFootstepPlayer({createContext:()=>unsupportedCtx,getAudioSession:()=>{throw Error("Unsupported");},fetchSample:async src=>src});
await fallback.ready;fallback.unlock();assert.equal(unsupportedCtx.state,"running");fallback.dispose();
const harness=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
assert.match(harness,/event.isTrusted===false/);
assert.match(harness,/"touchstart", "touchend", "click"/);
console.log("PASS iOS playback category independent of music; already-running/suspended/interrupted contexts, unsupported API and cleanup");

// Safari's media path uses each authorized element for its own original clip.
// Simulate permission being granted on genuine touch release only.
assert.equal(isAppleMobileEffects(audioNav),true);
assert.equal(isAppleMobileEffects({userAgent:"Macintosh",platform:"MacIntel",maxTouchPoints:5}),true);
assert.equal(isAppleMobileEffects({userAgent:"Windows",maxTouchPoints:0}),false);
const nativeCalls=[],elements=[],revoked=[];
let trusted=false;
const native=createFootstepPlayer({
  jumpSource:JUMP_WHOOSH_SOURCE,useNative:true,createContext:()=>{throw Error("iOS must not use Web Audio");},
  fetchSample:async src=>src,
  nativeOptions:{
    createSampleURL:bytes=>"blob:"+bytes,revokeSampleURL:url=>revoked.push(url),
    createAudio(){
      const a={src:"",currentTime:0,muted:false,loop:false,allowed:false,
        play(){if(trusted)this.allowed=true;if(!this.allowed)return Promise.reject(new Error("NotAllowedError"));nativeCalls.push(this.src);return Promise.resolve();},
        pause(){this.paused=true;},load(){},removeAttribute(){this.src="";}
      };elements.push(a);return a;
    }
  }
});
await native.ready;
assert.equal(native.step({number:1}),false);
native.unlock({type:"touchstart"});
assert.equal(nativeCalls.length,0);
trusted=true;native.unlock({type:"touchend"});trusted=false;
await new Promise(r=>setImmediate(r));
assert.equal(nativeCalls.length,3);
assert.ok(nativeCalls.every(src=>src.startsWith("data:audio/wav")));
assert.equal(native.step({number:1}),true);
assert.equal(native.step({number:2}),true);
assert.equal(native.jump(),true);
assert.deepEqual(nativeCalls.slice(3),[...FURRY_STEP_SOURCES,JUMP_WHOOSH_SOURCE].map(src=>"blob:"+src));
assert.ok(elements.every(a=>!a.muted&&!a.loop));
await new Promise(r=>setImmediate(r));
native.dispose();
assert.equal(revoked.length,3);
assert.equal(native.step({number:3}),false);
console.log("PASS native iPhone media path with gesture-authorized one-shots, no music or Web Audio required");
