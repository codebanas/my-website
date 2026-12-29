// Shared appearance style values: keep the original numeric shader modes.
export const COLOR_STYLE_IDS=Object.freeze({linear:0,radial:1,diamond:2,stripes:3,plaid:4,animated:5});
export const STUDIO_COLOR_STYLES=Object.freeze([
  ["linear","Gradient"],["stripes","Stripes"],["plaid","Plaid"],["animated","Animated"],
]);
export const COLOR_STYLE_OPTIONS=Object.freeze([
  ["linear","Linear"],["radial","Radial"],["diamond","Diamond"],["stripes","Stripes"],["plaid","Plaid"],["animated","Animated"],
]);
export const STRIPE_REPEAT=4.5;
export const PLAID_REPEAT=7.0;
// One 128px square per original GIF frame, in a 12 x 10 atlas.
// All 120 frames keep their original 30ms timing.
export const MOTION_ATLAS_URL="/vayn/motion-atlas.png";
export const MOTION_FRAME_COUNT=120;
export const MOTION_FRAME_SECONDS=.03;
export const MOTION_LOOP_SECONDS=MOTION_FRAME_COUNT*MOTION_FRAME_SECONDS;
export function motionFrameAt(seconds){
  return Math.min(MOTION_FRAME_COUNT-1,Math.floor(((Math.max(0,seconds)%MOTION_LOOP_SECONDS)+1e-8)/MOTION_FRAME_SECONDS));
}
export const MOTION_PATTERN_GLSL=`
uniform sampler2D cgMotionAtlas;
uniform float cgMotionFrame,cgMotionReady;
float cgMotionSample(vec2 uv){
  // Sample only within the current tile's texel centers. No atlas bleed.
  vec2 tile=vec2(mod(cgMotionFrame,12.0),floor(cgMotionFrame/12.0));
  vec2 local=(clamp(uv,0.0,1.0)*127.0+0.5)/128.0;
  return texture2D(cgMotionAtlas,(tile+local)/vec2(12.0,10.0)).r;
}
float cgMotionColor(vec3 rest,vec3 normal){
  vec3 w=pow(abs(normalize(normal)),vec3(5.0));
  w/=max(dot(w,vec3(1.0)),0.00001);
  // Rest coordinates keep color trails attached to the posed character.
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
