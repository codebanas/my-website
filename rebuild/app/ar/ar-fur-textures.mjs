// Deterministic, seamless, tiny fur fields. No network assets nor hair geometry.
import * as THREE from "three";
const presets={
  suede:[93,93,"fine",1],plush:[52,52,"fine",2],sherpa:[13,13,"curl",3],
  shaggy:[49,28,"strand",4],fleece:[22,22,"fleece",5],mohair:[72,14,"silk",6],
};
export function createFurStyleTexture(mode){
  const config=presets[mode];if(!config)throw new Error("Unknown fur texture");
  const [nx,ny,kind,seed]=config,N=256,clamp=THREE.MathUtils.clamp;
  let state=seed*0x16391+0x534e5547;
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const points=new Float32Array(nx*ny*4);
  for(let i=0;i<points.length;i+=4){points[i]=(random()-.5)*.76;points[i+1]=(random()-.5)*.76;points[i+2]=.13+.86*random();points[i+3]=.4+.6*random();}
  const data=new Uint8Array(N*N*4),mod=(n,d)=>(n+d)%d;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const xx=(x+.5)/N*nx,yy=(y+.5)/N*ny,ix=Math.floor(xx),iy=Math.floor(yy);
    let best=Infinity,val=0,len=0;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const j=(mod(iy+b,ny)*nx+mod(ix+a,nx))*4;
      const dx=xx-(ix+a+.5+points[j]),dy=yy-(iy+b+.5+points[j+1]),color=points[j+2];
      let r;
      if(kind==="curl")r=Math.hypot(dx,dy)+.09*Math.sin(Math.atan2(dy,dx)*5+color*6);
      else if(kind==="fleece")r=Math.hypot(dx,dy)+.10*Math.sin(dx*19+dy*12)*Math.cos(dy*18);
      else if(kind==="strand")r=Math.hypot(dx*1.65,dy*.63);
      else if(kind==="silk")r=Math.hypot(dx*1.50,dy*.45);
      else r=Math.hypot(dx,dy);
      if(r<best){best=r;val=color;len=points[j+3];}
    }
    let profile,tint;
    if(kind==="curl"){profile=clamp(1-best*1.31,0,1)**.6;tint=clamp(.15+.7*profile+.11*Math.sin(best*35+val*6),0,1);len=.58+.40*profile;}
    else if(kind==="fleece"){profile=clamp(1-best*1.5,0,1)**.7;tint=clamp(.25+.45*profile+.28*val,0,1);len=.52+.46*profile;}
    else if(kind==="silk"){profile=clamp(1-best*1.4,0,1);tint=.16+.75*val;len=.68+.31*len;}
    else{profile=clamp(1-best*1.65,0,1);tint=.18+.75*val;}
    const i=(y*N+x)*4;data[i]=Math.round(profile*255);data[i+1]=Math.round(clamp(len,0,1)*255);data[i+2]=Math.round(clamp(tint,0,1)*255);data[i+3]=255;
  }
  const texture=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.colorSpace=THREE.NoColorSpace;texture.needsUpdate=true;texture.name="CG fur "+mode;
  return texture;
}
