export const FIRST_LABEL="STYLE BANAS";
const labels=[FIRST_LABEL,"GET BANAS"];

export function cycleLabel(render,motion,clock=globalThis){
  let timer,index=0,length=FIRST_LABEL.length,deleting=true;
  function step(){
    if(deleting){
      length--;
      if(length===0){index=1-index;deleting=false;}
    }else{
      length++;
      deleting=length===labels[index].length;
    }
    render(labels[index].slice(0,length));
    const hold=length===labels[index].length;
    timer=clock.setTimeout(step,hold?3000:length===0?100:deleting?45:70);
  }
  function reset(){
    clock.clearTimeout(timer);
    index=0;length=FIRST_LABEL.length;deleting=true;
    render(FIRST_LABEL);
    if(!motion.matches)timer=clock.setTimeout(step,3000);
  }
  reset();
  motion.addEventListener?.("change",reset);
  return ()=>{clock.clearTimeout(timer);motion.removeEventListener?.("change",reset);};
}
