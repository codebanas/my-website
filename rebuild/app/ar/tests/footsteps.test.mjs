import assert from "node:assert/strict";
import fs from "node:fs";
import {createFootstepPlayer,FURRY_STEP_SOURCES} from "../ar-footsteps.mjs";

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
