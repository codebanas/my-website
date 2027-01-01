// Shared appearance style values: keep the original numeric shader modes.
const newStyles=[
  ["animated2","Fractal motion"],
  ["animated4","Miguel pattern"],["animated5","Graphic pattern"],
  ["animated6","Reblog pattern"],["animated7","Motion pattern"],
  ["polka","Polka dots"],["cow","Cow print"],
  ["camouflage","Camouflage"],
];
export const FREE_SKIN_STYLES=Object.freeze(["linear","radial","diamond"]);
export const PLUS_SKIN_STYLES=Object.freeze(["stripes","plaid","polka","cow","camouflage"]);
export const PRO_SKIN_STYLES=Object.freeze(["animated","animated2","animated4","animated5","animated6","animated7"]);
export function skinPlanTier(style="linear"){
  if(PRO_SKIN_STYLES.includes(style))return "pro";
  if(PLUS_SKIN_STYLES.includes(style))return "plus";
  return "free";
}
export const COLOR_STYLE_IDS=Object.freeze({linear:0,radial:1,diamond:2,stripes:3,plaid:4,animated:5,
  // Preserve numeric IDs for the remaining prints. 7, 12 and 16 are retired.
  animated2:6,animated4:8,animated5:9,animated6:10,animated7:11,
  polka:13,cow:14,camouflage:15});
export const STUDIO_COLOR_STYLES=Object.freeze([
  ["linear","Gradient"],["stripes","Stripes"],["plaid","Plaid"],["animated","Animated"],...newStyles,
]);
export const COLOR_STYLE_OPTIONS=Object.freeze([
  ["linear","Linear"],["radial","Radial"],["diamond","Diamond"],["stripes","Stripes"],["plaid","Plaid"],["animated","Animated"],...newStyles,
]);
export const STRIPE_REPEAT=4.5;
export const PLAID_REPEAT=7.0;
// One 128px square per original GIF frame, in a 12 x 10 atlas.
// All 120 frames keep their original 30ms timing.
export const MOTION_ATLAS_URL="/vayn/motion-atlas.png";
export const MOTION_FRAME_COUNT=120;
export const MOTION_FRAME_SECONDS=.03;
export const MOTION_LOOP_SECONDS=MOTION_FRAME_COUNT*MOTION_FRAME_SECONDS;
// Each grayscale texture is loaded only when its style is selected.
const atlas=(url,count,seconds,cols,rows,tile=128,physical=false)=>Object.freeze(
  {url,count,seconds,cols,rows,tile,physical,duration:count*seconds});
export const MOTION_STYLES=Object.freeze({
  animated:atlas(MOTION_ATLAS_URL,120,.03,12,10),
  animated2:atlas("/vayn/motion-atlas-2.png",67,.03,9,8),
  animated4:atlas("/vayn/motion-atlas-4-v2.png",119,0.03,11,11,128),
  animated5:atlas("/vayn/motion-atlas-5-v2.png",120,0.03,12,10,128),
  animated6:atlas("/vayn/motion-atlas-6-v2.png",91,0.03,10,10,128),
  animated7:atlas("/vayn/motion-atlas-7.png",30,.04,6,5),
  polka:atlas("/vayn/pattern-polka.png",1,1,1,1,256,true),
  cow:atlas("/vayn/pattern-cow.png",1,1,1,1,256,true),
  camouflage:atlas("/vayn/pattern-camouflage.png",1,1,1,1,256,true),
});
export function motionFrameAt(seconds,style="animated"){
  const a=MOTION_STYLES[style];
  if(!a||a.count===1)return 0;
  return Math.min(a.count-1,Math.floor(((Math.max(0,seconds)%a.duration)+1e-8)/a.seconds));
}
export const MOTION_PATTERN_GLSL=`
uniform sampler2D cgMotionAtlas;
uniform float cgMotionFrame,cgMotionReady,cgMotionTileSize,cgMotionPhysical;
uniform vec2 cgMotionGrid;
float cgMotionSample(vec2 uv){
  // Sample only within the current tile's texel centers. No atlas bleed.
  vec2 tile=vec2(mod(cgMotionFrame,cgMotionGrid.x),floor(cgMotionFrame/cgMotionGrid.x));
  if(cgMotionPhysical>0.5)uv=fract(uv);
  vec2 local=(clamp(uv,0.0,1.0)*(cgMotionTileSize-1.0)+0.5)/cgMotionTileSize;
  return texture2D(cgMotionAtlas,(tile+local)/cgMotionGrid).r;
}
float cgMotionColor(vec3 rest,vec3 normal){
  vec3 w=pow(abs(normalize(normal)),vec3(5.0));
  w/=max(dot(w,vec3(1.0)),0.00001);
  // Rest coordinates keep color trails attached to the posed character.
  if(cgMotionPhysical>0.5)rest=(rest-0.5)*cgBoundsSize/max(cgBoundsSize.y,0.0001)*2.0+0.5;
  return dot(w,vec3(cgMotionSample(vec2(rest.z,1.0-rest.y)),
                    cgMotionSample(vec2(rest.x,rest.z)),
                    cgMotionSample(vec2(rest.x,1.0-rest.y))));
}
`;

// Rest-space color is independent of fur-shell count, pose, camera, and
// textures. Use a single physical unit (model height), so the diagonal
// really is 45 degrees and plaid tiles remain square on the tall character.
export const COLOR_PATTERN_GLSL=`
float cgPatternBand(float phase,float balance){
  float distanceToCenter=abs(fract(phase)-0.5);
  float halfWidth=clamp(balance,0.1,0.9)*0.5;
  // Derivatives of the continuous coordinate, not fract(), soften the edge
  // on lower render resolutions and avoid flicker at a repeat boundary.
  float aa=clamp(fwidth(phase)*0.5,0.004,0.24);
  return 1.0-smoothstep(halfWidth-aa,halfWidth+aa,distanceToCenter);
}
float cgPatternColor(vec3 p,vec3 normal,float style,float balance){
  if(style<3.5){
    // +X and +Y have the same phase: top-left to bottom-right from front.
    return cgPatternBand((p.x+p.y)*${STRIPE_REPEAT.toFixed(1)},balance);
  }
  // Two crossing bands with full color on intersections and a half mix on
  // either individual band. Triplanar blending keeps square tiles visible
  // on the front, back, sides and top without UV seams.
  float x=cgPatternBand(p.x*${PLAID_REPEAT.toFixed(1)},balance);
  float y=cgPatternBand(p.y*${PLAID_REPEAT.toFixed(1)},balance);
  float z=cgPatternBand(p.z*${PLAID_REPEAT.toFixed(1)},balance);
  vec3 w=pow(abs(normalize(normal)),vec3(5.0));
  w/=max(dot(w,vec3(1.0)),0.00001);
  return dot(w,vec3((z+y)*0.5,(x+z)*0.5,(x+y)*0.5));
}
`;

export function colorPatternPreview(value){
  const {colorA:a,colorB:b,midpoint=50,gradientStyle}=value;
  const balance=Math.max(10,Math.min(90,midpoint));
  if(gradientStyle==="stripes"){
    const edge=24*(100-balance)/100;
    return `repeating-linear-gradient(45deg, ${a} 0px, ${a} ${edge}px, ${b} ${edge}px, ${b} 24px)`;
  }
  if(gradientStyle==="plaid"){
    const mix=`color-mix(in srgb, ${a}, ${b})`;
    return `conic-gradient(at ${100-balance}% ${100-balance}%, ${mix} 0% 25%, ${b} 25% 50%, ${mix} 50% 75%, ${a} 75% 100%) 0 0 / 32px 32px`;
  }
  return null;
}
