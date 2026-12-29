import * as THREE from "three";
const clamp=THREE.MathUtils.clamp, mix=THREE.MathUtils.lerp;
const H=128,W=64;
// Small, neutral studio-style reflection probe, generated once. No network assets.
function makeEnvironment(){
  const data=new Float32Array(H*W*4);
  const windows=[
    {n:new THREE.Vector3(-.7,.9,.5).normalize(),strength:2.5,spread:.15,tint:[1,.93,.84]},
    {n:new THREE.Vector3(.85,.55,-.3).normalize(),strength:1.4,spread:.11,tint:[.82,.92,1]},
  ];
  for(let y=0;y<W;y++){
    const theta=(y+.5)/W*Math.PI, sy=Math.cos(theta), r=Math.sin(theta);
    for(let x=0;x<H;x++){
      const phi=(x+.5)/H*Math.PI*2-Math.PI, sx=r*Math.cos(phi),sz=r*Math.sin(phi);
      const base=mix(.075,.42,clamp(sy*.5+.5,0,1)), i=(y*H+x)*4;
      data[i]=base*.99;data[i+1]=base;data[i+2]=base*1.04;
      for(const l of windows){
        const d=sx*l.n.x+sy*l.n.y+sz*l.n.z;
        const a=l.strength*Math.exp((d-1)/l.spread);
        for(let k=0;k<3;k++)data[i+k]+=a*l.tint[k];
      }data[i+3]=1;
    }
  }
  const half=new Uint16Array(data.length);for(let i=0;i<data.length;i++)half[i]=THREE.DataUtils.toHalfFloat(data[i]);
  const t=new THREE.DataTexture(half,H,W,THREE.RGBAFormat,THREE.HalfFloatType);
  t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.LinearSRGBColorSpace;
  t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
function makeShadowTexture(){
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const r=Math.hypot((x+.5-size/2)/(size/2),(y+.5-size/2)/(size/2));
    const a=clamp(1-r*r,0,1)**2.7,i=(y*size+x)*4;
    data[i+3]=Math.round(255*a);
  }
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
/**
 * A visual-only layer. Existing personality controller continues to own all animation.
 * anchor is the existing stable floor anchor (world Y at the placement plane).
 * model is the GLTF scene beneath your normalization/heading group.
 * No camera stream is started, and no WebGL canvas readback is performed.
 */
export function createMobileRobotLook({scene,renderer,reflection=true,video=null,contactShadows=true}={}){
  if(!scene)throw new Error("AR realism needs the existing Three scene");
  const oldEnvironment=scene.environment;
  let envTarget=null,probe=null,pmrem=null;
  if(reflection&&renderer){
    try{
      probe=makeEnvironment();pmrem=new THREE.PMREMGenerator(renderer);
      envTarget=pmrem.fromEquirectangular(probe);
      scene.environment=envTarget.texture;
    }catch(e){console.warn("[AR realism] reflections unavailable; using direct lighting",e);}
    finally{probe?.dispose();pmrem?.dispose();}
  }
  const hemi=new THREE.HemisphereLight(0xfff5e9,0x697688,0.85);
  const key=new THREE.DirectionalLight(0xfff3e4,1.8);
  key.position.set(-1.6,2.8,1.9);key.castShadow=false;
  key.target.position.set(0,0,0);
  scene.add(hemi,key,key.target);
  // Physical AR always has its contact shadows. The virtual studio lazily
  // allocates them only in light mode, and releases them in dark mode.
  let tex=null,geometry=null,propBlob=null;
  const blobs=[];
  function makeBlob(order){
    const mat=new THREE.MeshBasicMaterial({map:tex,color:0x000000,transparent:true,opacity:0,depthWrite:false,
      side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:false});
    const o=new THREE.Mesh(geometry,mat);o.visible=false;o.renderOrder=order;scene.add(o);return o;
  }
  function enableShadows(){
    if(blobs.length)return;
    tex=makeShadowTexture();geometry=new THREE.PlaneGeometry(1,1);geometry.rotateX(-Math.PI/2);
    for(let i=0;i<3;i++)blobs.push(makeBlob(1+i));
  }
  function disableShadows(){
    if(propBlob){scene.remove(propBlob);propBlob.material.dispose();propBlob=null;}
    for(const b of blobs){scene.remove(b);b.material.dispose();}
    blobs.length=0;geometry?.dispose();tex?.dispose();geometry=tex=null;
  }
  // Same texture, material, opacity strength and light/dark allocation as
  // Vayn's contact shadows; the scene-mounted speaker has a fixed footprint.
  function updatePropShadow(footprint,placed){
    if(!blobs.length||!footprint||!placed){if(propBlob)propBlob.visible=false;return;}
    if(!propBlob){propBlob=makeBlob(1);propBlob.name="VaynSpeakerContactShadow";}
    propBlob.visible=true;
    propBlob.position.set(footprint.x,.002,footprint.z);
    propBlob.scale.set(footprint.width,1,footprint.depth);propBlob.rotation.y=footprint.yaw;
    propBlob.material.opacity=(contactShadows?1:.7)*.42*footprint.opacity;
  }
  if(contactShadows)enableShadows();
  let bound=null,anchor=null,feet=[],spine=null,head=null,eye=null,eyeBase=1.35,visor=null,appearance=null;
  const worldScale=new THREE.Vector3(),origin=new THREE.Vector3(),p=new THREE.Vector3(),q=new THREE.Vector3(),s=new THREE.Vector3();
  const tip=new THREE.Vector3(0,.29,0),z=new THREE.Vector3(),radial=new THREE.Vector3();
  const tint=new THREE.Color(1,1,1),targetTint=new THREE.Color(1,1,1);
  const hemiWarm=new THREE.Color(0xfff5e9),keyWarm=new THREE.Color(0xfff3e4);
  let targetHemi=0.85,targetKey=1.8,luma=.54,sampleClock=0,disposed=false,ctx=null;
  if(video&&typeof document!=="undefined"){
    const canvas=document.createElement("canvas");canvas.width=8;canvas.height=8;
    ctx=canvas.getContext("2d",{willReadFrequently:true});
  }
  function setVideo(v){
    video=v;sampleClock=0;
    if(v&&!ctx&&typeof document!=="undefined"){
      const c=document.createElement("canvas");c.width=c.height=8;ctx=c.getContext("2d",{willReadFrequently:true});
    }
  }
  function setTheme(next){
    if(disposed)return;
    appearance=next;
    const light=next.mode==="light";
    if(visor)visor.color.set(next.background);
    if(eye){eye.color.set(next.foreground);eye.emissive.set(next.foreground);eye.emissiveIntensity=light?0:eyeBase;}
    // Studio only: real-world camera lighting and contact shadows remain unchanged.
    if(!contactShadows){
      targetHemi=light?.55:.85;targetKey=light?1.15:1.8;
      scene.environmentIntensity=light?.65:1;
      if(light)enableShadows();else disableShadows();
    }
  }
  function bind(model,placementAnchor){
    bound=model;anchor=placementAnchor;
    feet=["LowerLeg_L","LowerLeg_R"].map(n=>model.getObjectByName(n));
    spine=model.getObjectByName("Spine");head=model.getObjectByName("Head");eye=null;visor=null;
    model.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=false;o.receiveShadow=false;
      for(const mat of Array.isArray(o.material)?o.material:[o.material]){
        if(!mat)continue;
        if(mat.name==="Robot_Red"){
          // Previous harness applied a random bump map. The asset now has a tiny baked roughness map.
          if(mat.bumpMap){mat.bumpMap=null;}
          if(mat.metalness===0&&mat.metalnessMap){mat.metalnessMap=null;}
          if(mat.roughnessMap){
            console.warn("[AR realism] Disabling roughnessMap on Robot_Red (diagnostic)");
            mat.roughnessMap=null;
          }
          if(mat.vertexColors){
            console.warn("[AR realism] Disabling vertexColors on Robot_Red (diagnostic)");
            mat.vertexColors=false;
          }
          mat.envMapIntensity=0.7;
          mat.needsUpdate=true;
          console.info("[AR realism] Robot_Red:", {
            color: mat.color?.getHexString?.(),
            roughness: mat.roughness,
            metalness: mat.metalness,
            hasRoughnessMap: !!mat.roughnessMap,
            vertexColors: mat.vertexColors,
          });
        } else if(mat.name==="Robot_VisorBlack"){
          visor=mat;mat.envMapIntensity=0.06;
          mat.needsUpdate=true;
        } else if(mat.name==="Robot_EyeGlow"){eye=mat;eyeBase=mat.emissiveIntensity;}
      }
    });
    if(appearance)setTheme(appearance);
  }
  function setLightEstimate({brightness,r=1,g=1,b=1}={}){
    if(!Number.isFinite(brightness))return;
    luma=clamp(brightness,.05,1);
    // Broad intensity changes, not exaggerated changes in saturation or color.
    const mean=Math.max(.15,(r+g+b)/3);
    const c=x=>clamp(mix(1,x/mean,.18),.87,1.13);
    targetTint.setRGB(c(r),c(g),c(b));
    targetHemi=clamp(.53+.58*luma,.50,1.12);
    targetKey=clamp(.85+2.15*luma,.90,2.75);
  }
  function sampleVideo(dt){
    sampleClock+=dt;
    if(!video||!ctx||sampleClock<1.0||video.readyState<2)return;
    sampleClock=0;
    try{
      // Sample UNCOMPOSITED camera source only. Never pass the AR WebGL canvas.
      ctx.drawImage(video,0,0,8,8);
      const data=ctx.getImageData(0,0,8,8).data;
      let r=0,g=0,b=0,n=0;
      for(let i=0;i<data.length;i+=4){
        if(data[i+3]<128)continue;
        r+=data[i];g+=data[i+1];b+=data[i+2];n++;
      }
      if(!n)return;
      r/=n*255;g/=n*255;b/=n*255;
      const brightness=.2126*r+.7152*g+.0722*b;
      if(brightness<.005)return;
      setLightEstimate({brightness,r,g,b});
    }catch{} // camera estimation is optional.
  }
  function update(dt,{placed=true,propShadow=null}={}){
    if(disposed)return;
    dt=clamp(Number.isFinite(dt)?dt:0,0,.10);sampleVideo(dt);
    const a=1-Math.exp(-2.8*dt);
    tint.lerp(targetTint,a);hemi.color.copy(hemiWarm).multiply(tint);key.color.copy(keyWarm).multiply(tint);
    hemi.intensity=mix(hemi.intensity,targetHemi,a);key.intensity=mix(key.intensity,targetKey,a);
    if(eye)eye.emissiveIntensity=mix(eye.emissiveIntensity,appearance?.mode==="light"?0:eyeBase+clamp((.25-luma)*1.4,0,.3),a);
    updatePropShadow(propShadow,placed);
    if(!blobs.length||!placed||!bound||!anchor){for(const b of blobs)b.visible=false;return;}
    // All positions come from existing evaluated bone matrices. No skinned-vertex traversal or Box3 per frame.
    anchor.getWorldPosition(origin);bound.getWorldScale(worldScale);
    const k=Math.max(.0001,Math.abs(worldScale.x)),floor=origin.y;
    const shadowStrength=contactShadows?1:.7;
    let minGap=1e6;
    for(let i=0;i<2;i++){
      const foot=feet[i],o=blobs[i+1];
      if(!foot){o.visible=false;continue;}
      p.copy(tip);foot.localToWorld(p);const gap=Math.max(0,(p.y-floor)/k-.105);minGap=Math.min(minGap,gap);
      o.visible=true;o.position.set(p.x,floor+.0022+(i+1)*.0001,p.z);
      const spread=clamp(.44+gap*.48,.44,.95);
      o.scale.set(spread*k,1,spread*k);o.rotation.y=0;
      o.material.opacity=shadowStrength*clamp(.46*Math.exp(-gap*4.2),.035,.46);
    }
    const o=blobs[0];
    if(spine){spine.getWorldPosition(p);}else p.copy(origin);
    if(head)head.getWorldPosition(q);else q.copy(p);
    z.copy(q).sub(p);const horizontal=Math.hypot(z.x,z.z)/k;
    // Flat body spreads shadow over torso when lying, narrower when standing.
    const gap=Math.max(0,Math.min(minGap,(p.y-floor)/k-.12));
    radial.copy(p).lerp(q,clamp(horizontal*.45,0,.52));
    o.position.set(radial.x,floor+.002,radial.z);
    o.scale.set((1.05+gap*.50)*k,1,(.72+horizontal*1.02+gap*.48)*k);
    o.rotation.y=horizontal>.05?Math.atan2(z.x,z.z):0;
    o.material.opacity=shadowStrength*clamp(.42*Math.exp(-gap*1.6),.09,.42);o.visible=true;
  }
  function dispose(){
    if(disposed)return;disposed=true;
    scene.remove(hemi,key,key.target);
    disableShadows();
    if(envTarget){if(scene.environment===envTarget.texture)scene.environment=oldEnvironment;envTarget.dispose();}
    bound=anchor=null;feet=[];head=spine=eye=video=null;ctx=null;
  }
  return {bind,update,setTheme,setLightEstimate,setVideo,dispose,lights:{hemi,key},shadows:blobs};
}
