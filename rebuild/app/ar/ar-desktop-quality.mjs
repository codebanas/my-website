// Rendering only: never throttle input, animation updates, IK or hit tests.
export const DESKTOP_QUALITY_TIERS=Object.freeze([
  Object.freeze({shells:3,maxDpr:.8,pixels:1150000}),
  Object.freeze({shells:4,maxDpr:1,pixels:2050000}),
  Object.freeze({shells:6,maxDpr:1.25,pixels:2800000}),
  Object.freeze({shells:8,maxDpr:1.5,pixels:3600000}),
]);
export function lowEndDesktop(nav=globalThis.navigator){
  return (Number.isFinite(nav?.deviceMemory)&&nav.deviceMemory<=4)||
    (Number.isFinite(nav?.hardwareConcurrency)&&nav.hardwareConcurrency<=4);
}
export function desktopRenderRatio(tier,width,height,dpr=1){
  const area=Math.max(1,width*height);
  return Math.max(.4,Math.min(dpr||1,tier.maxDpr,Math.sqrt(tier.pixels/area)));
}
export function createDesktopQuality({lowEnd=false}={}){
  let index=lowEnd?0:1,last=null,average=1/60,slow=0,fast=0,upgradeWait=0;
  function resetSample(){last=null;average=1/60;slow=fast=0;}
  function sample(now,active=true){
    if(!active||!Number.isFinite(now)){resetSample();return false;}
    if(last===null){last=now;return false;}
    const elapsed=(now-last)/1000;last=now;
    if(elapsed<=0)return false;
    // Isolated stalls or background-tab jumps must not trigger a quality change.
    if(elapsed>1){resetSample();last=now;return false;}
    const dt=Math.min(elapsed,.1);
    upgradeWait=Math.max(0,upgradeWait-dt);
    average+=(dt-average)*Math.min(1,dt*2.5);
    slow=average>.027?slow+dt:0;
    fast=average<.019?fast+dt:0;
    if(slow>=1.5&&index>0){
      index--;slow=fast=0;upgradeWait=20;return true;
    }
    if(fast>=10&&upgradeWait===0&&index<DESKTOP_QUALITY_TIERS.length-1){
      index++;slow=fast=0;upgradeWait=8;return true;
    }
    return false;
  }
  return {sample,get tier(){return DESKTOP_QUALITY_TIERS[index];},get index(){return index;}};
}
