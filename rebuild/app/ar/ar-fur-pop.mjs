import * as THREE from "three";
import {FUR_POP_COUNT,furPopParticle} from "./ar-studio-composer.mjs";

const clamp=THREE.MathUtils.clamp;
const rand=i=>{const n=Math.sin(i*127.1+311.7)*43758.5453123;return n-Math.floor(n);};

// A soft ragged tuft with irregular radial strands; no hard confetti circles.
// All particles share this one small texture and one draw call.
export function createFurPopTexture(){
  const size=64,rgba=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size*2-1,v=(y+.5)/size*2-1;
    const angle=Math.atan2(v,u),r=Math.hypot(u,v);
    const edge=.72+.085*Math.sin(angle*11+2.1)+.065*Math.sin(angle*19)+.05*Math.cos(angle*29+1);
    const strands=.76+.24*Math.sin(angle*36+3*r);
    const core=1-clamp((r-.24)/(edge-.24),0,1);
    const fluff=clamp((edge+.12-r)/.25,0,1)*strands*.32;
    const alpha=clamp(Math.max(core**.72,fluff),0,1);
    const k=(y*size+x)*4,shade=clamp(.87+.13*Math.sin(angle*17+6*r)+.10*(1-r),.60,1);
    rgba[k]=rgba[k+1]=rgba[k+2]=Math.round(shade*255);
    rgba[k+3]=Math.round(alpha*255);
  }
  const texture=new THREE.DataTexture(rgba,size,size,THREE.RGBAFormat);
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

export function createFurPop({model,anchor,maxDim,renderer}){
  // Capture the actual original fur-bearing meshes before appearance shells
  // and accessories are installed. Sample the current posed skin at trigger.
  const sources=[];
  model.traverse(mesh=>{
    if(mesh.isMesh&&mesh.material?.name==="Robot_Red"&&mesh.geometry?.attributes?.position?.count)sources.push(mesh);
  });
  if(!sources.length)model.traverse(mesh=>{
    if(mesh.isSkinnedMesh&&mesh.geometry?.attributes?.position?.count)sources.push(mesh);
  });
  if(!sources.length)return null;
  const count=FUR_POP_COUNT,texture=createFurPopTexture();
  const pos=new Float32Array(count*3),colors=new Float32Array(count*3),sizes=new Float32Array(count),alphas=new Float32Array(count);
  const geometry=new THREE.BufferGeometry();
  for(const [key,array,n] of [["position",pos,3],["tuftColor",colors,3],["tuftSize",sizes,1],["tuftAlpha",alphas,1]]){
    geometry.setAttribute(key,new THREE.BufferAttribute(array,n).setUsage(THREE.DynamicDrawUsage));
  }
  const material=new THREE.ShaderMaterial({
    uniforms:{tuftMap:{value:texture},viewportHeight:{value:1}},
    vertexShader:`
      attribute vec3 tuftColor;
      attribute float tuftSize, tuftAlpha;
      uniform float viewportHeight;
      varying vec3 vTuftColor;
      varying float vAlpha;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_Position=projectionMatrix*mv;
        // The studio camera is orthographic. The actual framebuffer height
        // respects DPR and the existing adaptive resolution tier.
        gl_PointSize=max(1.0,tuftSize*length(modelViewMatrix[0].xyz)*viewportHeight*projectionMatrix[1][1]*0.5);
        vTuftColor=tuftColor;
        vAlpha=tuftAlpha;
      }`,
    fragmentShader:`
      uniform sampler2D tuftMap;
      varying vec3 vTuftColor;
      varying float vAlpha;
      void main(){
        vec4 tuft=texture2D(tuftMap,gl_PointCoord);
        float alpha=tuft.a*vAlpha;
        if(alpha<0.012)discard;
        gl_FragColor=vec4(vTuftColor*tuft.r,alpha);
        #include <colorspace_fragment>
      }`,
    transparent:true,depthWrite:false,toneMapped:false,
  });
  const cloud=new THREE.Points(geometry,material);
  cloud.visible=false;cloud.frustumCulled=false;cloud.renderOrder=5;
  // Sibling of the presentation group: the fur stays visible when Vayn pops.
  anchor.add(cloud);
  const particles=[],point=new THREE.Vector3(),inverse=new THREE.Matrix4(),center=new THREE.Vector3();
  const bounds=new THREE.Box3(),bufferSize=new THREE.Vector2(),a=new THREE.Color(),b=new THREE.Color(),c=new THREE.Color();
  let captured=false,disposed=false;
  function capture(settings={}){
    if(disposed)return;
    model.updateWorldMatrix(true,true);model.updateMatrixWorld(true);
    alphas.fill(0);geometry.attributes.tuftAlpha.needsUpdate=true;
    inverse.copy(anchor.matrixWorld).invert();
    particles.length=0;bounds.makeEmpty();
    // Alternate across body/head sources, independent of vertex density.
    for(let i=0;i<count;i++){
      const mesh=sources[i%sources.length],attr=mesh.geometry.attributes.position;
      const index=Math.min(attr.count-1,Math.floor(rand(i+1)*attr.count));
      if(mesh.getVertexPosition)mesh.getVertexPosition(index,point);
      else point.fromBufferAttribute(attr,index);
      point.applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
      if(!Number.isFinite(point.x+point.y+point.z))continue;
      const origin=point.clone();bounds.expandByPoint(origin);
      particles.push({origin,seed:rand(i+311),index:i});
    }
    if(!particles.length){captured=false;return;}
    bounds.getCenter(center);
    const height=Math.max(maxDim*.45,bounds.max.y-bounds.min.y),width=Math.max(height*.25,bounds.max.x-bounds.min.x);
    a.set(settings.colorA||"#a84032");b.set(settings.colorB||"#f3a66c");
    const angle=(settings.angle||0)*Math.PI/180,mid=clamp((settings.midpoint||50)/100,.1,.9);
    const pattern=settings.gradientStyle&&!["linear","radial","diamond"].includes(settings.gradientStyle);
    const white=new THREE.Color("#ffffff");
    for(const p of particles){
      const {origin,seed,index:i}=p;
      const x=(origin.x-center.x)/width,y=(origin.y-center.y)/height;
      let mix=clamp(.5+(x*Math.sin(angle)+y*Math.cos(angle))/(Math.abs(Math.sin(angle))+Math.abs(Math.cos(angle))),0,1);
      if(settings.gradientStyle==="radial")mix=clamp(Math.hypot(x,y)*1.75,0,1);
      if(settings.gradientStyle==="diamond")mix=clamp((Math.abs(x)+Math.abs(y))*1.55,0,1);
      mix=mix<mid?.5*mix/mid:.5+.5*(mix-mid)/(1-mid);
      if(pattern)mix=rand(i+817)>.5?1:0;
      if(settings.colorMode==="solid")mix=0;
      c.copy(a).lerp(b,mix).lerp(white,.04+.12*seed);
      colors.set([c.r,c.g,c.b],i*3);
      const dx=x+(rand(i+83)-.5)*.65,dy=y+(rand(i+127)-.5)*.58;
      p.velocity=new THREE.Vector3(dx*height*.52,dy*height*.40+(seed-.25)*height*.12,(rand(i+191)-.5)*height*.24);
      // A mixture of small loose hairs and larger wispy tufts.
      p.size=height*(i%4===0?.024+.038*seed:.054+.074*seed);
      p.drop=height*(.025+.045*seed);
    }
    geometry.attributes.tuftColor.needsUpdate=true;
    captured=true;
  }
  function update(presentation){
    cloud.visible=!!(captured&&presentation.particles);
    if(!cloud.visible)return;
    renderer.getDrawingBufferSize(bufferSize);
    material.uniforms.viewportHeight.value=bufferSize.y;
    for(const p of particles){
      const i=p.index,k=i*3,frame=furPopParticle(presentation.burst,p.seed);
      pos[k]=p.origin.x+p.velocity.x*frame.spread;
      pos[k+1]=p.origin.y+p.velocity.y*frame.spread-p.drop*frame.fall;
      pos[k+2]=p.origin.z+p.velocity.z*frame.spread;
      sizes[i]=p.size*frame.size;alphas[i]=frame.opacity*.93;
    }
    for(const key of ["position","tuftSize","tuftAlpha"])geometry.attributes[key].needsUpdate=true;
  }
  function dispose(){
    if(disposed)return;disposed=true;
    cloud.removeFromParent();geometry.dispose();material.dispose();texture.dispose();
  }
  return {capture,update,dispose};
}
