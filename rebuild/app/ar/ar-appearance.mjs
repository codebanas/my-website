import {PIN} from "./ar-verified-badge.mjs";
// Codebanas: optional appearance-only layer, preserving the original glTF,
// RoomEnvironment, skeleton, animations/morphs, eyes and interaction meshes.
import * as THREE from "three";
import {createFurStyleTexture} from "./ar-fur-textures.mjs";
import {COLOR_STYLE_IDS,COLOR_PATTERN_GLSL,MOTION_PATTERN_GLSL,MOTION_STYLES,motionFrameAt} from "./ar-color-patterns.mjs";

const clamp=THREE.MathUtils.clamp;
export const DEFAULT_APPEARANCE=Object.freeze({
  mode:"shaggy", colorMode:"gradient", gradientStyle:"linear", colorA:"#a84032", colorB:"#f3a66c",
  angle:0, midpoint:50, length:100, density:100, quality:"balanced", motion:true,
  furDetail:50,furDirection:0,furSway:50,furShine:0,
});
// Fixed public appearance; keep the general renderer/preset API intact for
// development. The public panel only changes gradient values.
export function robotAppearanceDefaults(desktop=false){
  return {...DEFAULT_APPEARANCE,quality:desktop?"high":"balanced"};
}
export function normalizeRobotGradient(value={},desktop=false){
  const defaults=robotAppearanceDefaults(desktop);
  const {colorA,colorB,gradientStyle,angle,midpoint}=normalizeAppearance({...defaults,...value});
  return {...defaults,colorA,colorB,gradientStyle,angle,midpoint};
}
export function randomGradientColors(random=Math.random){
  const hue=random();
  const separation=.10+random()*.39;
  const a=new THREE.Color().setHSL(hue,.48+random()*.35,.34+random()*.15,THREE.SRGBColorSpace);
  const b=new THREE.Color().setHSL((hue+separation)%1,.48+random()*.30,.62+random()*.19,THREE.SRGBColorSpace);
  return {colorA:"#"+a.getHexString(THREE.SRGBColorSpace),colorB:"#"+b.getHexString(THREE.SRGBColorSpace)};
}
// Blend only the two shared body/fur uniforms. Retarget from the displayed
// color rather than the last target, so repeated shortcuts never snap or
// rebuild shaders/textures. Manual picker previews remain immediate.
export function createGradientColorBlend(a,b,duration=.36){
  const startA=new THREE.Color(),startB=new THREE.Color(),targetA=new THREE.Color(),targetB=new THREE.Color();
  let elapsed=duration;
  function set(colorA,colorB,transition=false){
    targetA.set(colorA);targetB.set(colorB);
    if(transition){startA.copy(a);startB.copy(b);elapsed=0;}
    else {a.copy(targetA);b.copy(targetB);elapsed=duration;}
  }
  function update(dt){
    if(elapsed>=duration)return;
    elapsed=Math.min(duration,elapsed+Math.max(0,dt));
    const t=elapsed/duration,e=t*t*(3-2*t);
    a.lerpColors(startA,targetA,e);b.lerpColors(startB,targetB,e);
  }
  return {set,update};
}
// Length is relative to model height; the two longest styles max out at ~13mm
// on the 25cm robot. Legacy modes retain their exact original shader/settings.
export const FUR_PRESETS=Object.freeze({
  suede:{id:1,label:"Micro Suede",height:.0032,density:96,scale:4.0,cap:3,bump:.0006,shine:35,sway:15},
  plush:{id:2,label:"Teddy Plush",height:.022,density:94,scale:2.8,cap:6,bump:.0020,shine:35,sway:40},
  sherpa:{id:3,label:"Curly Sherpa",height:.023,density:97,scale:2.65,cap:6,bump:.0090,shine:25,sway:25},
  shaggy:{id:4,label:"Shaggy Fur",height:.050,density:85,scale:2.4,cap:8,bump:.0033,shine:45,sway:70},
  fleece:{id:5,label:"Fleece",height:.030,density:96,scale:2.5,cap:6,bump:.0060,shine:25,sway:35},
  mohair:{id:6,label:"Brushed Mohair",height:.046,density:93,scale:3.4,cap:8,bump:.0025,shine:70,sway:65},
});
export const SURFACE_OPTIONS=[["rubber","Rubber"],["velvet","Velvet"],["fluffy","Fluffy"],...Object.entries(FUR_PRESETS).map(([id,p])=>[id,p.label])];
const enums={mode:SURFACE_OPTIONS.map(([id])=>id),colorMode:["original","solid","gradient"],gradientStyle:Object.keys(COLOR_STYLE_IDS),quality:["auto","low","balanced","high"]};
const hex=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
export function normalizeAppearance(value={}){
  const out={...DEFAULT_APPEARANCE};
  for(const k of Object.keys(enums))if(enums[k].includes(value[k]))out[k]=value[k];
  for(const k of ["colorA","colorB"])if(hex(value[k]))out[k]=value[k].toLowerCase();
  for(const [k,min,max] of [["angle",0,360],["midpoint",10,90],["length",0,100],["density",0,100],["furDetail",0,100],["furDirection",0,360],["furSway",0,100],["furShine",0,100]]){
    if(Number.isFinite(value[k]))out[k]=clamp(value[k],min,max);
  }
  if(typeof value.motion==="boolean")out.motion=value.motion;
  return out;
}
// A style selection loads its own fur settings without touching the user's color,
 // gradient, quality or motion toggle. Legacy modes keep their established settings.
export function selectFurPreset(value,mode){
  if(!enums.mode.includes(mode))return normalizeAppearance(value);
  const p=FUR_PRESETS[mode];
  return normalizeAppearance({...value,mode,...(p?{length:100,density:p.density,furDetail:50,furDirection:0,furSway:p.sway,furShine:p.shine}:{})});
}
// Tiny repeatable tuft pattern. R=radial profile, G=strand length, B=tint.
// 128x128 RGBA (~64 KB GPU before mips); no network, no per-frame texture writes.
export function createTuftTexture(){
  const size=128,cells=32,cell=size/cells,data=new Uint8Array(size*size*4);
  let state=0x534e5547;
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  for(let cy=0;cy<cells;cy++)for(let cx=0;cx<cells;cx++){
    const ox=(random()-.5)*.32,oy=(random()-.5)*.32,len=.38+.62*random(),color=random();
    for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
      const dx=(x+.5)/cell-.5-ox,dy=(y+.5)/cell-.5-oy;
      const r=Math.hypot(dx,dy);
      const i=((cy*cell+y)*size+cx*cell+x)*4;
      data[i]=Math.round(clamp(1-r*1.75,0,1)*255);
      data[i+1]=Math.round(len*255);data[i+2]=Math.round(color*255);data[i+3]=255;
    }
  }
  const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;
  tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;
  tex.colorSpace=THREE.NoColorSpace;tex.needsUpdate=true;tex.name="CG tuft field";
  return tex;
}
const vertexDecl=`
uniform mat4 cgRestMatrix;
uniform mat3 cgRestNormalMatrix;
uniform vec3 cgBoundsMin, cgBoundsSize;
uniform float cgShell, cgFurLength, cgTime, cgMotion, cgIsHead;
uniform vec4 cgVisorRect, cgVentRect, cgBadge;
uniform vec2 cgFrontBack;
varying vec3 cgRest, cgRestNormal;
varying float cgFurMask;
float cgRectDistance(vec2 p, vec4 rect){
  vec2 d=max(rect.xy-p,p-rect.zw);
  return max(d.x,d.y);
}
float cgSurfaceMask(vec3 p){
  // Taper around the visor, vent holes and the soles. Coordinates are normalized
  // to the model's rest pose, keeping the masks attached while the robot moves.
  float floorMask=min(smoothstep(0.012,0.047,p.y),clamp(p.y*cgBoundsSize.y/max(cgFurLength,0.0001)*0.90,0.0,1.0));
  if(cgIsHead<0.5) return floorMask;
  float margin=cgFurLength/max(cgBoundsSize.x,cgBoundsSize.y)*0.75;
  float faceDist=cgRectDistance(p.xy,cgVisorRect)-margin;
  float backDist=cgRectDistance(p.xy,cgVentRect)-margin;
  float frontMask=mix(1.0,smoothstep(0.005,0.045,faceDist),smoothstep(cgFrontBack.x-0.055,cgFrontBack.x-0.012,p.z));
  float ventMask=mix(1.0,smoothstep(0.004,0.035,backDist),1.0-smoothstep(cgFrontBack.y+0.012,cgFrontBack.y+0.060,p.z));
  if(cgBadge.w>0.5 && p.z>cgFrontBack.x-0.055){
    vec2 offset=(p.xy-(cgVisorRect.xy+cgVisorRect.zw)*0.5)*cgBoundsSize.xy-cgBadge.xy;
    frontMask*=smoothstep(cgBadge.z*0.36,cgBadge.z*0.58,length(offset));
  }
  return floorMask*frontMask*ventMask;
}
`;
const fragmentDecl=`
uniform sampler2D cgTuft;
uniform vec3 cgColorA,cgColorB;
uniform vec3 cgBoundsSize;
uniform vec2 cgDirection;
uniform float cgMidpoint,cgColorMode,cgGradientStyle,cgMode,cgShell,cgDensity;
uniform float cgStyle,cgPatternScale,cgBlendFur,cgBumpWorld;
uniform vec2 cgGroom;
varying vec3 cgRest,cgRestNormal;
varying float cgFurMask;
${COLOR_PATTERN_GLSL}
${MOTION_PATTERN_GLSL}
vec4 cgFurSample(){
  vec3 n=abs(normalize(cgRestNormal));
  vec2 uv=cgRest.xy;
  if(n.x>=n.y && n.x>=n.z) uv=cgRest.zy;
  else if(n.y>=n.z) uv=cgRest.xz;
  // Scale in common rest coordinates rather than the old oblique UV map.
  if(cgStyle<0.5)return texture2D(cgTuft,uv*mix(2.0,4.8,cgDensity));
  // Direction is a rest-coordinate rotation, so fibers remain attached to the rig.
  mat2 groom=mat2(cgGroom.x,cgGroom.y,-cgGroom.y,cgGroom.x);
  vec2 flow=cgStyle>5.5?vec2(.012,-.15):cgStyle>3.5&&cgStyle<4.5?vec2(sin(cgRest.y*45.0)*.036,-.105):vec2(0.0,-.010);
  vec2 offset=flow*cgShell;
  if(cgBlendFur<0.5)return texture2D(cgTuft,groom*(uv-.5)*cgPatternScale-offset);
  vec3 w=pow(n,vec3(7.0));w/=max(dot(w,vec3(1.0)),.00001);
  return texture2D(cgTuft,groom*(cgRest.zy-.5)*cgPatternScale-offset)*w.x
       +texture2D(cgTuft,groom*(cgRest.xz-.5)*cgPatternScale-offset)*w.y
       +texture2D(cgTuft,groom*(cgRest.xy-.5)*cgPatternScale-offset)*w.z;
}
`;
const vertexRest=`
  cgRest=( (cgRestMatrix*vec4(position,1.0)).xyz-cgBoundsMin )/cgBoundsSize;
  cgRestNormal=normalize(cgRestNormalMatrix*normal);
  cgFurMask=cgSurfaceMask(cgRest);
`;
const vertexFur=`
  if(cgShell>0.0){
    float h=cgShell*cgFurLength*cgFurMask;
    // Deformed objectNormal already includes glTF morph and skin transforms.
    // Small tip-only motion: no bone/skeleton adjustments, no hair simulation.
    vec3 sway=vec3(sin(cgTime*5.7+cgRest.y*15.0),-0.26,cos(cgTime*4.1+cgRest.x*13.0));
    transformed+=normalize(objectNormal)*h+sway*h*cgShell*cgMotion*0.16;
  }
`;
const fragmentColor=`
  vec2 cgFiberDeriv=vec2(0.0);
  // Evaluate derivatives before alpha discard so adjacent pixels are coherent.
  vec3 cgDx=dFdx(-vViewPosition),cgDy=dFdy(-vViewPosition);
  if(cgColorMode>0.5){
    float grad=0.0;
    if(cgGradientStyle>4.5){
      grad=cgMotionReady>0.5?cgMotionColor(cgRest,cgRestNormal):cgRest.y;
    } else if(cgGradientStyle>2.5){
      vec3 p=(cgRest-vec3(0.5))*cgBoundsSize/max(cgBoundsSize.y,0.0001);
      grad=cgPatternColor(p,cgRestNormal,cgGradientStyle,cgMidpoint);
    } else if(cgGradientStyle<0.5){
      grad=dot(cgRest.xy-vec2(0.5),cgDirection)/(abs(cgDirection.x)+abs(cgDirection.y))+0.5;
    } else if(cgGradientStyle<1.5){
      grad=length(cgRest.xy-vec2(0.5))*1.75;
    } else {
      vec2 ad=abs(cgRest.xy-vec2(0.5));
      grad=(ad.x+ad.y)*1.55;
    }
    grad=clamp(grad,0.0,1.0);
    if(cgGradientStyle<2.5||cgGradientStyle>4.5) grad=grad<cgMidpoint?0.5*grad/cgMidpoint:0.5+0.5*(grad-cgMidpoint)/(1.0-cgMidpoint);
    diffuseColor.rgb=cgColorMode>1.5?mix(cgColorA,cgColorB,grad):cgColorA;
  }
  if(cgMode>0.5){
    vec4 tuft=cgFurSample();
    if(cgStyle>0.5)cgFiberDeriv=vec2(dFdx(tuft.r),dFdy(tuft.r));
    if(cgShell>0.0){
      // Alpha-cutout shells keep the depth buffer stable on mobile. Same tuft
      // seed in every shell creates tapered columns, not detached floating dots.
      float taper=mix(0.23,0.70,cgShell);
      float tuftLength=mix(0.25,1.12,tuft.g);
      if(cgStyle>0.5)taper=mix(.17,.65,cgShell);
      if(cgStyle>2.5&&cgStyle<3.5)taper=mix(.14,.76,cgShell);
      if(cgStyle>4.5&&cgStyle<5.5)taper=mix(.10,.69,cgShell);
      float threshold=taper+mix(0.13,-0.12,cgDensity);
      if(cgFurMask<0.06 || tuft.r<threshold || cgShell>tuftLength) discard;
      diffuseColor.rgb*=cgStyle<0.5?mix(0.72,1.16,cgShell)*mix(0.82,1.15,tuft.b):mix(.70,1.25,cgShell)*mix(.78,1.17,tuft.b);
      if(cgStyle>2.5&&cgStyle<3.5)diffuseColor.rgb*=mix(.65,1.14,tuft.r);
      if(cgStyle>5.5)diffuseColor.rgb*=mix(.82,1.25,tuft.b);
    } else {
      // Fur base remains opaque: no holes even on low quality.
      diffuseColor.rgb*=mix(0.85,1.09,tuft.b)*mix(0.93,1.03,tuft.r);
      if(cgStyle>2.5&&cgStyle<3.5)diffuseColor.rgb*=mix(.72,1.08,tuft.r);
    }
  }
`;
// Perturb the standard view-space PBR normal, not the light rig. Bounded
// perturbation prevents black/unstable normals on grazing alpha-cutout edges.
const fragmentNormal=`
  if(cgStyle>0.5&&cgBumpWorld>0.0){
    vec3 r1=cross(cgDy,normal),r2=cross(normal,cgDx);
    float det=dot(cgDx,r1);
    if(abs(det)>1e-12){
      vec3 perturb=sign(det)*(cgFiberDeriv.x*r1+cgFiberDeriv.y*r2)*cgBumpWorld/max(abs(det),1e-12);
      float m=length(perturb);if(m>0.85)perturb*=.85/m;
      normal=normalize(normal-perturb);
    }
  }
`;
function inject(source,marker,addition,before=false){
  if(!source.includes(marker))throw new Error("Appearance shader chunk missing: "+marker);
  return source.replace(marker,before?addition+"\n"+marker:marker+"\n"+addition);
}
function decorate(material,uniforms){
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=inject(shader.vertexShader,"#include <common>",vertexDecl);
    shader.vertexShader=inject(shader.vertexShader,"#include <begin_vertex>",vertexRest);
    shader.vertexShader=inject(shader.vertexShader,"#include <project_vertex>",vertexFur,true);
    shader.fragmentShader=inject(shader.fragmentShader,"#include <common>",fragmentDecl);
    shader.fragmentShader=inject(shader.fragmentShader,"#include <color_fragment>",fragmentColor);
    shader.fragmentShader=inject(shader.fragmentShader,"#include <normal_fragment_maps>",fragmentNormal);
  };
  // One shader per source material feature set. Values, mode and shell index
  // are uniforms; slider changes do not force shader recompilation.
  material.customProgramCacheKey=()=>"cg-appearance-v4";
  material.needsUpdate=true;
}
function localBounds(mesh,modelInverse){
  const m=new THREE.Matrix4().multiplyMatrices(modelInverse,mesh.matrixWorld);
  const p=new THREE.Vector3(),box=new THREE.Box3(),attr=mesh.geometry.attributes.position;
  for(let i=0;i<attr.count;i++)box.expandByPoint(p.fromBufferAttribute(attr,i).applyMatrix4(m));
  return {box,m};
}
const U=value=>({value});
const maxLayers=8;
function loadMotionAtlas(onLoad,onError,url){
  if(typeof document==="undefined")return;
  new THREE.TextureLoader().load(url,onLoad,undefined,onError);
}
export function createArAppearance(model,initial=DEFAULT_APPEARANCE,{layerLimit=maxLayers,motionLoader=loadMotionAtlas,restBounds=null}={}){
  if(!model)throw new Error("Appearance needs the loaded robot model");
  // Only the two red meshes; never recolor eyes, visor, vent holes, reticle,
  // shadow blobs or any of the original collision/hit-test geometry.
  const sources=[];let visor=null;const vents=[];
  model.updateWorldMatrix(true,true);
  model.traverse(o=>{
    if(!o.isMesh||o.userData.cgFurShell)return;
    if(o.material?.name==="Robot_Red"&&o.geometry?.attributes?.normal)sources.push(o);
    if(o.name==="Visor_Frame")visor=o;
    if(o.name.startsWith("Back_Hole_"))vents.push(o);
  });
  const inv=model.matrixWorld.clone().invert(),records=sources.map(mesh=>({mesh,original:mesh.material,...localBounds(mesh,inv),shells:[],base:null}));
  // Isolated limbs use the same pattern coordinates and fur scale as the full suit.
  const bounds=restBounds?.clone()??new THREE.Box3();
  for(const r of records)bounds.union(r.box);
  if(bounds.isEmpty())return {set(){},setLayerLimit(){},update(){},dispose(){},get layers(){return 0;},get ready(){return false;}};
  const size=bounds.getSize(new THREE.Vector3());size.set(Math.max(size.x,.001),Math.max(size.y,.001),Math.max(size.z,.001));
  const norm=p=>p.clone().sub(bounds.min).divide(size);
  const visorBox=visor?localBounds(visor,inv).box:new THREE.Box3(new THREE.Vector3(-.25,1.63,.27),new THREE.Vector3(.25,1.88,.31));
  const ventBox=new THREE.Box3();for(const v of vents)ventBox.union(localBounds(v,inv).box);
  if(ventBox.isEmpty())ventBox.set(new THREE.Vector3(-.25,1.63,-.31),new THREE.Vector3(.25,1.88,-.26));
  const v0=norm(visorBox.min),v1=norm(visorBox.max),b0=norm(ventBox.min),b1=norm(ventBox.max);
  const texture=createTuftTexture();
  // Only one active advanced texture plus the legacy field. A switch disposes
  // the prior advanced texture; sliders reuse it without texture uploads.
  let styleTexture=null,styleTextureMode=null;
  let motionAtlas=null,motionAtlasStyle=null,motionFailed=false,motionGeneration=0;
  const motionElapsed=new Map();
  const common={
    cgBoundsMin:U(bounds.min.clone()),cgBoundsSize:U(size.clone()),
    cgBadge:U(new THREE.Vector4(PIN.x,PIN.y,PIN.width,0)),
    cgVisorRect:U(new THREE.Vector4(v0.x,v0.y,v1.x,v1.y)),
    cgVentRect:U(new THREE.Vector4(b0.x,b0.y,b1.x,b1.y)),
    cgFrontBack:U(new THREE.Vector2(v0.z,b1.z)),
    cgTuft:U(texture),cgMotionAtlas:U(texture),cgMotionReady:U(0),cgMotionFrame:U(0),cgMotionGrid:U(new THREE.Vector2(12,10)),cgMotionTileSize:U(128),cgMotionPhysical:U(0),cgColorA:U(new THREE.Color()),cgColorB:U(new THREE.Color()),
    cgDirection:U(new THREE.Vector2(0,1)),cgMidpoint:U(.5),cgColorMode:U(0),cgGradientStyle:U(0),cgMode:U(0),
    cgDensity:U(.72),cgTime:U(0),cgMotion:U(0),cgFurLength:U(0),
    cgStyle:U(0),cgPatternScale:U(1),cgBlendFur:U(0),cgBumpWorld:U(0),cgGroom:U(new THREE.Vector2(1,0)),
  };
  const colorBlend=createGradientColorBlend(common.cgColorA.value,common.cgColorB.value);
  let settings=normalizeAppearance(initial),disposed=false,autoLayers=4,layers=0,avg=.016,lowFor=0,goodFor=0;
  let renderLimit=clamp(Math.floor(Number.isFinite(layerLimit)?layerLimit:maxLayers),3,maxLayers);
  const lastPos=new THREE.Vector3(),pos=new THREE.Vector3(),worldScale=new THREE.Vector3();
  const motionBone=model.getObjectByName("Head");let hasPos=false;
  function makeMaterial(r,shell){
    const m=r.original.clone();
    // Keep the existing standard/PBR lighting pipeline and PMREM environment.
    // No replacement ShaderMaterial or transparent blending.
    const uniforms={...common,cgRestMatrix:U(r.m.clone()),cgRestNormalMatrix:U(new THREE.Matrix3().getNormalMatrix(r.m)),cgShell:U(shell),cgIsHead:U(r.mesh.name==="Head_1"||!r.mesh.isSkinnedMesh?1:0)};
    decorate(m,uniforms);
    return {material:m,uniforms};
  }
  function shellAt(r,index){
    if(r.shells[index])return r.shells[index];
    const info=makeMaterial(r,(index+1)/maxLayers);
    const m=info.material;
    m.roughness=FUR_PRESETS[settings.mode]?THREE.MathUtils.lerp(.99,.69,settings.furShine/100):.92;m.metalness=0;m.roughnessMap=null;m.metalnessMap=null;m.bumpMap=null;m.normalMap=null;
    m.transparent=false;m.opacity=1;m.depthWrite=true;m.depthTest=true;m.side=THREE.FrontSide;
    let shell;
    if(r.mesh.isSkinnedMesh){
      shell=new THREE.SkinnedMesh(r.mesh.geometry,m);
      shell.bindMode=r.mesh.bindMode;
      shell.bind(r.mesh.skeleton,r.mesh.bindMatrix);
      // The GLTF mixer keeps writing the original array. Every shell shares it
      // directly so all 23 morphs and their normal deltas remain synchronized.
      shell.morphTargetInfluences=r.mesh.morphTargetInfluences;
      shell.morphTargetDictionary=r.mesh.morphTargetDictionary;
    }else shell=new THREE.Mesh(r.mesh.geometry,m);
    shell.name=r.mesh.name+"_CG_Fur_"+index;shell.userData.cgFurShell=true;
    shell.raycast=()=>{};shell.frustumCulled=false;shell.castShadow=false;shell.receiveShadow=false;
    shell.layers.mask=r.mesh.layers.mask;
    // Identity child of the original mesh: follows the exact same model matrix.
    r.mesh.add(shell);shell.updateMatrixWorld(true);shell.visible=false;
    const entry={mesh:shell,...info};r.shells[index]=entry;return entry;
  }
  function layerBudget(){
    if(settings.mode==="rubber"||settings.length===0||(FUR_PRESETS[settings.mode]&&settings.density===0))return 0;
    const p=FUR_PRESETS[settings.mode];
    if(!p){const quality=settings.quality==="auto"?autoLayers:({low:2,balanced:4,high:6}[settings.quality]);return settings.mode==="velvet"?Math.min(quality,3):Math.min(quality,6);}
    const quality=settings.quality==="auto"?autoLayers:({low:2,balanced:4,high:p.cap}[settings.quality]);
    return Math.min(quality,p.cap);
  }
  function setLayers(n){
    n=Math.min(n,renderLimit);
    layers=n;
    common.cgBlendFur.value=FUR_PRESETS[settings.mode] && n>=4?1:0;
    for(const r of records){
      for(let i=0;i<n;i++){
        const shell=shellAt(r,i);shell.uniforms.cgShell.value=(i+1)/(n+0.15);shell.mesh.visible=true;
      }
      for(let i=n;i<r.shells.length;i++)r.shells[i].mesh.visible=false;
    }
  }
  // Rendering budget is separate from the appearance settings: changing the
  // gradient never resets it, and the full-length outer fur shell remains.
  function setLayerLimit(limit){
    if(disposed||!Number.isFinite(limit))return;
    const next=clamp(Math.floor(limit),3,maxLayers);
    if(next===renderLimit)return;
    renderLimit=next;setLayers(layerBudget());
  }
  function ensureMotionAtlas(style){
    const desc=MOTION_STYLES[style];
    if(!desc||motionAtlasStyle===style&&!motionFailed)return;
    motionAtlasStyle=style;motionFailed=false;
    const generation=++motionGeneration;
    common.cgMotionReady.value=0;
    common.cgMotionAtlas.value=texture;
    motionAtlas?.dispose();motionAtlas=null;
    common.cgMotionGrid.value.set(desc.cols,desc.rows);
    common.cgMotionTileSize.value=desc.tile;
    common.cgMotionPhysical.value=Number(desc.physical);
    common.cgMotionFrame.value=motionFrameAt(motionElapsed.get(style)??0,style);
    motionLoader(atlas=>{
      if(disposed||generation!==motionGeneration){atlas.dispose();return;}
      atlas.colorSpace=THREE.NoColorSpace;
      atlas.flipY=false;
      atlas.generateMipmaps=false;
      atlas.minFilter=THREE.LinearFilter;
      atlas.magFilter=THREE.LinearFilter;
      atlas.needsUpdate=true;
      motionAtlas=atlas;
      common.cgMotionAtlas.value=atlas;
      common.cgMotionReady.value=1;
    },()=>{if(generation===motionGeneration)motionFailed=true;},desc.url);
  }
  function set(next,{transition=false}={}){
    if(disposed)return;
    const previousMode=settings.mode;
    settings=normalizeAppearance(next);
    const p=FUR_PRESETS[settings.mode];
    if(previousMode!==settings.mode){lowFor=goodFor=0;}
    if(p&&styleTextureMode!==settings.mode){
      const nextTexture=createFurStyleTexture(settings.mode);
      styleTexture?.dispose();styleTexture=nextTexture;styleTextureMode=settings.mode;
    }else if(!p&&styleTexture){styleTexture.dispose();styleTexture=null;styleTextureMode=null;}
    common.cgTuft.value=styleTexture??texture;
    common.cgStyle.value=p?.id??0;
    common.cgPatternScale.value=(p?.scale??1)*THREE.MathUtils.lerp(.60,1.6,settings.furDetail/100);
    // Keep the preview's default 1x scale at 50%.
    common.cgPatternScale.value/=(.60+1.6)/2;
    const groomAngle=THREE.MathUtils.degToRad(settings.furDirection);
    common.cgGroom.value.set(Math.cos(groomAngle),Math.sin(groomAngle));
    model.getWorldScale(worldScale);
    common.cgBumpWorld.value=(p?.bump??0)*size.y/1.94*Math.abs(worldScale.x);
    const fur=settings.mode!=="rubber";
    const mode=fur&&!(p&&(settings.density===0||settings.length===0))?(settings.mode==="velvet"?1:2):0;
    common.cgMode.value=mode;common.cgColorMode.value={original:0,solid:1,gradient:2}[settings.colorMode];
    common.cgGradientStyle.value=COLOR_STYLE_IDS[settings.gradientStyle]??0;
    if(MOTION_STYLES[settings.gradientStyle])ensureMotionAtlas(settings.gradientStyle);
    colorBlend.set(settings.colorA,settings.colorB,transition);
    const angle=THREE.MathUtils.degToRad(settings.angle);
    common.cgDirection.value.set(Math.sin(angle),Math.cos(angle));common.cgMidpoint.value=settings.midpoint/100;
    common.cgDensity.value=settings.density/100;
    // Maximum about 12 mm at the default 25 cm size, shorter velvet 1.5 mm.
    common.cgFurLength.value=size.y*(p?.height??(settings.mode==="velvet"?.006:.048))*settings.length/100;
    const customized=fur||settings.colorMode!=="original";
    for(const r of records){
      if(customized){
        if(!r.base)r.base=makeMaterial(r,0).material;
        // Clone is only assigned while customizing; original is never mutated.
        r.base.roughness=fur?(p?THREE.MathUtils.lerp(.99,.69,settings.furShine/100):.88):r.original.roughness;
        r.base.metalness=fur?0:r.original.metalness;
        r.mesh.material=r.base;
      }else r.mesh.material=r.original;
    }
    setLayers(layerBudget());
    for(const r of records)for(const shell of r.shells)shell.material.roughness=p?THREE.MathUtils.lerp(.99,.69,settings.furShine/100):.92;
  }
  function update(dt,{placed=true}={}){
    if(disposed||!placed)return;
    dt=clamp(Number.isFinite(dt)?dt:0,0,.1);if(!dt)return;
    colorBlend.update(dt);
    const motionStyle=settings.gradientStyle,desc=MOTION_STYLES[motionStyle];
    if(desc?.count>1&&motionAtlas&&motionAtlasStyle===motionStyle){
      const elapsed=((motionElapsed.get(motionStyle)??0)+dt)%desc.duration;
      motionElapsed.set(motionStyle,elapsed);
      common.cgMotionFrame.value=motionFrameAt(elapsed,motionStyle);
    }
    if(settings.mode==="rubber")return;
    common.cgTime.value=(common.cgTime.value+dt)%600;
    const p=FUR_PRESETS[settings.mode];
    model.getWorldScale(worldScale);
    common.cgBumpWorld.value=(p?.bump??0)*size.y/1.94*Math.abs(worldScale.x);
    let motion=.12;
    if(motionBone){
      motionBone.getWorldPosition(pos);model.getWorldScale(worldScale);
      if(hasPos)motion+=clamp(pos.distanceTo(lastPos)/(Math.max(.0001,worldScale.x)*dt)*.18,0,1.0);
      lastPos.copy(pos);hasPos=true;
    }
    common.cgMotion.value=settings.motion?THREE.MathUtils.lerp(common.cgMotion.value,motion*(p?settings.furSway/50:1),Math.min(1,dt*9)):0;
    if(settings.quality!=="auto")return;
    avg=THREE.MathUtils.lerp(avg,dt,Math.min(1,dt*2));
    lowFor=avg>.035?lowFor+dt:0;goodFor=avg<.023?goodFor+dt:0;
    if(lowFor>2.2&&autoLayers>0){autoLayers=Math.max(0,autoLayers-2);lowFor=goodFor=0;setLayers(layerBudget());}
    else if(goodFor>8&&autoLayers<(p?Math.min(6,p.cap):4)){autoLayers=Math.min(autoLayers+2,p?Math.min(6,p.cap):4);lowFor=goodFor=0;setLayers(layerBudget());}
  }
  function dispose(){
    if(disposed)return;disposed=true;
    for(const r of records){
      r.mesh.material=r.original;r.base?.dispose();
      for(const shell of r.shells){r.mesh.remove(shell.mesh);shell.material.dispose();}
      r.shells.length=0;
    }
    texture.dispose();styleTexture?.dispose();styleTexture=null;motionAtlas?.dispose();motionAtlas=null;
  }
  try { set(settings); } catch (err) { dispose(); throw err; }
  return {set,setLayerLimit,update,dispose,setBadge(on){common.cgBadge.value.w=on?1:0;},get layers(){return layers;},get ready(){return true;}};
}
