// Cosmetic studio preview only. Never grants membership or changes account data.
export const BADGE_KEY="vayn-studio-verified-badge";
export const BADGE_SILVER=0xb5bac0;
export const PIN={x:.18,y:-.275,width:.171,z:.016,depth:.033,bevel:.005};
export function pinOutline(alpha,size){
  // Follow the actual scalloped alpha contour instead of a circular backing.
  const points=[];
  for(let n=0;n<128;n++){
    const a=n*Math.PI/64,c=Math.cos(a),s=Math.sin(a);
    let r=size/2-1;
    for(;r>0;r--){
      const x=Math.floor(size/2+r*c),y=Math.floor(size/2-r*s);
      if(alpha[(y*size+x)*4+3]>=160)break;
    }
    const radius=Math.max(.35,r/size-.018)*PIN.width;
    points.push([radius*c,radius*s]);
  }
  return points;
}
export function createVerifiedBadge(T,visor,appearance,enabled){
  if(!visor)return null;
  let disposed=false,pin=null,texture=null;
  function show(on){
    enabled=on;
    if(pin)pin.visible=on;
    appearance?.setBadge?.(Boolean(pin&&on));
  }
  new T.TextureLoader().load("/vayn/verified-pin.webp",map=>{
    if(disposed){map.dispose();return;}
    texture=map;
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=256;
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    ctx.drawImage(map.image,0,0,256,256);
    const outline=pinOutline(ctx.getImageData(0,0,256,256).data,256);
    const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
    shape.closePath();
    const geometry=new T.ExtrudeGeometry(shape,{depth:PIN.depth,bevelEnabled:true,
      bevelThickness:PIN.bevel,bevelSize:PIN.bevel,bevelSegments:3,steps:1});
    const {position,uv}=geometry.attributes;
    for(let i=0;i<position.count;i++)
      uv.setXY(i,.5+position.getX(i)/PIN.width,.5+position.getY(i)/PIN.width);
    map.colorSpace=T.SRGBColorSpace;
    // The cap carries the silver artwork and relief. The rolled rim reflects the scene.
    const face=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,
      emissiveIntensity:.36,metalness:.42,roughness:.34,bumpMap:map,bumpScale:.0014});
    const rim=new T.MeshStandardMaterial({color:BADGE_SILVER,metalness:.85,roughness:.26});
    pin=new T.Mesh(geometry,[face,rim]);
    pin.name="VaynVerifiedPin";
    pin.position.set(PIN.x,PIN.y,PIN.z);
    pin.raycast=()=>{};
    visor.add(pin);
    show(enabled);
  });
  return {show,dispose(){
    disposed=true;
    show(false);
    pin?.removeFromParent();
    pin?.geometry.dispose();
    pin?.material.forEach(m=>m.dispose());
    texture?.dispose();
  }};
}
