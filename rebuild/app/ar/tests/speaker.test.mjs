import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "three";
import {createVaynSpeaker,musicSpeakerVisible,randomSpeakerYaw,SPEAKER_TURN,speakerGroundFront} from "../ar-speaker.mjs";
import {createDesktopInteractionCamera,fitDesktopPreviewCamera,studioLaunchShadowY} from "../ar-desktop-preview.mjs";
import {heroWalkDepthRails,HERO_WALK_CONTACT_BACK} from "../ar-stage-boundary.mjs";
import {createMobileRobotLook} from "../ar-mobile-realism.mjs";
import {createStudioMusicPlayer} from "../ar-music-player.mjs";
const scene=new T.Scene(),speaker=createVaynSpeaker(scene),mount=speaker.mount;
assert.equal(mount.parent,scene);
assert.equal(mount.visible,false);
assert.ok(mount.getObjectByName("WooferCone")&&mount.getObjectByName("TweeterCone")&&mount.getObjectByName("SpeakerHandleGrip"));
for(const o of mount.children)assert.ok(o.material.color.r===o.material.color.g&&o.material.color.g===o.material.color.b,"gray only");
const cam=createDesktopInteractionCamera();
let rails;
const settle=()=>{let shadow;for(let i=0;i<42;i++)shadow=speaker.update(1/60,{placed:true,rails});return shadow;};
assert.equal(randomSpeakerYaw(()=>.1),-SPEAKER_TURN);
assert.equal(randomSpeakerYaw(()=>.9),SPEAKER_TURN);
for(const [w,h] of [[320,568],[390,844],[768,1024],[844,390],[1024,768],[1440,900],[1920,1080],[3840,2160]]){
 for(const zoom of [75,100,120]){
  fitDesktopPreviewCamera(cam,w,h,zoom);
  const bottom=h/2+Math.max(36,2*(studioLaunchShadowY(cam,h)-h/2-24))/2;
  rails=heroWalkDepthRails(cam,h,bottom);
  for(const yaw of [-SPEAKER_TURN,SPEAKER_TURN]){
   speaker.setPlayback(true,yaw);const shadow=settle();scene.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(mount,true);
   assert.ok(Math.abs(mount.rotation.y-yaw)<.0021);
   assert.equal(mount.position.x,0);assert.ok(Math.abs(b.min.y)<.0001);
   assert.ok(Math.abs(b.max.z-speakerGroundFront(rails))<1e-6);
   const px=z=>(1-new T.Vector3(0,.002,z).project(cam).y)*h/2;
   assert.ok(Math.abs(px(rails.back-HERO_WALK_CONTACT_BACK)-px(b.max.z)-8)<1e-6);
   assert.equal(shadow.z,mount.position.z);assert.equal(shadow.x,0);
   assert.ok((b.max.x-b.min.x)<.15);
  }
 }
}
const look=createMobileRobotLook({scene,reflection:false,contactShadows:false});
const light={mode:"light",foreground:"#000000",background:"#FAFAFA"},dark={mode:"dark",foreground:"#FAFAFA",background:"#080808"};
look.setTheme(light);look.update(1/60,{propShadow:settle(),placed:true});
let prop=scene.getObjectByName("VaynSpeakerContactShadow");
assert.ok(prop?.visible);assert.equal(prop.material.map,look.shadows[0].material.map);
assert.ok(Math.abs(prop.material.opacity-.42*.7)<1e-9);
look.setTheme(dark);assert.equal(scene.getObjectByName("VaynSpeakerContactShadow"),undefined);
look.update(1/60,{propShadow:settle(),placed:true});assert.equal(look.shadows.length,0);
look.setTheme(light);look.update(1/60,{propShadow:settle(),placed:true});
assert.ok(scene.getObjectByName("VaynSpeakerContactShadow").visible);
look.update(1/60,{placed:false});assert.ok(!scene.getObjectByName("VaynSpeakerContactShadow").visible);
look.dispose();
speaker.setPlayback(false);settle();assert.equal(mount.visible,false);
let audio,active=false,turn=SPEAKER_TURN;
class FakeAudio{
 listeners=new Map();plays=[];ended=false;
 addEventListener(n,f){this.listeners.set(n,f);}
 removeEventListener(n){this.listeners.delete(n);}
 play(){this.ended=false;this.error=null;return new Promise((resolve,reject)=>this.plays.push({resolve,reject}));}
 pause(){} load(){} removeAttribute(){}
 end(){this.ended=true;this.listeners.get("ended")?.();}
}
const player=createStudioMusicPlayer({tracks:["a","b"],dances:["x"],createAudio:()=>audio=new FakeAudio(),
 onState:state=>{active=musicSpeakerVisible(active,state);speaker.setPlayback(active,turn);}});
player.start();settle();assert.ok(!mount.visible,"initial loading is hidden");
audio.plays[0].resolve();await Promise.resolve();settle();assert.ok(mount.visible);
audio.end();settle();assert.ok(mount.visible,"intertrack stays visible");
audio.plays[1].resolve();await Promise.resolve();settle();assert.ok(mount.visible);
player.stop();speaker.update(1/60,{rails});assert.ok(mount.visible&&mount.scale.x<1);settle();assert.ok(!mount.visible);
turn=-SPEAKER_TURN;player.start();audio.plays[2].resolve();await Promise.resolve();settle();assert.ok(mount.visible);assert.equal(mount.rotation.y,turn);
player.stop();settle();player.start();player.stop();audio.plays[3].resolve();await Promise.resolve();settle();assert.ok(!mount.visible);
player.start();audio.plays[4].reject(new Error("blocked"));await Promise.resolve();settle();assert.ok(!mount.visible);
player.dispose();
speaker.dispose();speaker.dispose();assert.equal(mount.parent,null);assert.equal(scene.children.length,0);
const source=fs.readFileSync(new URL("../ar-harness.js",import.meta.url),"utf8");
assert.match(source,/if\(!musicPlayerRef.current.running\)speakerPlaybackRef.current.yaw=randomSpeakerYaw\(\)/);
assert.match(source,/speakerRef.current\?\.update\(dt,\{[\s\S]*?studio.walkingDepth\(overlayBoundsRef.current.heroBottom\)/);
assert.doesNotMatch(source,/musicHeadset|setMusicPlaying/);
console.log("PASS grayscale speaker, 8px projected footprint behind walk lane across eight viewports and zooms, +/-35°, shared theme shadow, music lifecycle and disposal");
