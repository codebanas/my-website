// Compact, rounded backpack with matching shoulder straps and reversed
// theme hardware. All geometry is torso-local and batched into two meshes.
import { CatmullRomCurve3, Group, Mesh, MeshStandardMaterial, TorusGeometry,
  TubeGeometry, LatheGeometry, Vector2, Vector3, BufferGeometry, Float32BufferAttribute } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function makeBackpack(chest,headWidth){
  // Vayn's existing rig has a compact torso below the big head. Proportions
  // are fitted to the neutral rig using the head width as the model unit.
  const k=headWidth/.64;
  const mount=new Group();mount.name="VaynObject_Backpack";
  mount.position.set(0,-.042*k,-.25*k);
  const {bodyParts,detailParts,box,pipe,add}=partsForBag(k);
  // Rounded roomy main compartment; rear-facing rounded flap and front
  // pocket stand proud enough for the black material's edge highlights.
  box(bodyParts,.376,.405,.212,.075,0,0,-.052);
  box(bodyParts,.325,.232,.081,.06,0,.066,-.166);
  box(bodyParts,.284,.132,.065,.031,0,-.115,-.175);
  for(const side of [-1,1]){
    box(bodyParts,.064,.182,.126,.024,side*.177,-.067,-.064);
  }
  // Main zipper follows both upper shoulders of the bag.
  pipe(detailParts,[[-.143,-.03,-.166],[-.162,.10,-.161],[-.128,.167,-.153],
    [0,.203,-.134],[.128,.167,-.153],[.162,.10,-.161],[.143,-.03,-.166]],.0055,24);
  // Flap zipper + a tiny pull ring at the right end.
  box(detailParts,.232,.010,.011,.004,0,.08,-.209);
  const pull=new TorusGeometry(.009,.0028,6,12);
  add(detailParts,pull,.107,.065,-.211);
  // Two contrasting buckle loops, modeled as real hollow rectangular shapes.
  for(const side of [-1,1]){
    const x=side*.069,y=-.128,z=-.213;
    pipe(detailParts,[[x-.019,y-.014,z],[x-.019,y+.014,z],[x+.019,y+.014,z],
      [x+.019,y-.014,z],[x-.019,y-.014,z]],.0038,12);
    box(detailParts,.012,.012,.005,.003,side*.209,-.036,-.082);
  }
  // Flat fabric ribbon across the shoulder and down the front of the torso.
  // The end returns under the arm into the pack. Path accounts for shaggy
  // fur, while leaving the neck, visor and swinging arms clear. The front
  // run follows the torso at roughly one full shaggy-fur length from the
  // bare surface rather than bowing away from the body.
  for(const side of [-1,1]){
    const path=new CatmullRomCurve3([
      [side*.109,.115,-.071],[side*.152,.29,.055],[side*.172,.342,.25],
      [side*.146,.225,.457],[side*.145,.035,.460],[side*.156,-.15,.447],
      [side*.171,-.215,.294],[side*.153,-.17,.076]
    ].map(p=>new Vector3(...p)));
    const pos=[],uv=[],idx=[],segments=24;
    for(let i=0;i<=segments;i++){
      const t=i/segments,p=path.getPoint(t),tangent=path.getTangent(t);
      const normal=new Vector3(0,-tangent.z,tangent.y).normalize();
      for(const [x,n] of [[-.027,-.009],[.027,-.009],[.027,.009],[-.027,.009]]){
        pos.push(p.x+x,p.y+normal.y*n,p.z+normal.z*n);uv.push(x/.054+.5,t);
      }
    }
    for(let i=0;i<segments;i++)for(let j=0;j<4;j++){
      const a=i*4+j,b=i*4+(j+1)%4,c=(i+1)*4+(j+1)%4,d=(i+1)*4+j;
      idx.push(a,d,b,b,d,c);
    }
    idx.push(0,1,2,0,2,3,segments*4,segments*4+2,segments*4+1,segments*4,segments*4+3,segments*4+2);
    const ribbon=new BufferGeometry();
    ribbon.setAttribute("position",new Float32BufferAttribute(pos,3));
    ribbon.setAttribute("uv",new Float32BufferAttribute(uv,2));ribbon.setIndex(idx);ribbon.computeVertexNormals();
    add(bodyParts,ribbon);
  }
  return finishBag(chest,mount,"Backpack",bodyParts,detailParts);
}

export function makeWaistBag(spine,headWidth){
  const k=headWidth/.64;
  const mount=new Group();mount.name="VaynObject_WaistBag";
  mount.position.set(0,.11*k,0);
  const {bodyParts,detailParts,box,pipe,add}=partsForBag(k);
  // A continuous webbing loop with rolled edges around the lower torso.
  const profile=[[.224,-.023],[.228,-.027],[.239,-.027],[.243,-.023],
    [.243,.023],[.239,.027],[.228,.027],[.224,.023],[.224,-.023]];
  const belt=new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),48);
  belt.scale(1,1,.97);
  add(bodyParts,belt);
  // Front is +Z. The padded wings join the strap on either side of the pouch.
  for(const side of [-1,1]){
    const tab=new RoundedBoxGeometry(.115,.075,.042,2,.017);
    tab.rotateY(side*.76);
    add(bodyParts,tab,side*.154,.001,.189);
    const keeper=new RoundedBoxGeometry(.015,.08,.046,2,.006);
    keeper.rotateY(side*.76);
    add(detailParts,keeper,side*.178,.001,.167);
  }
  box(bodyParts,.306,.155,.118,.046,0,0,.257);
  box(bodyParts,.251,.095,.047,.023,0,-.011,.315);
  pipe(detailParts,[[-.135,.02,.29],[-.117,.056,.302],[0,.066,.305],
    [.117,.056,.302],[.135,.02,.29]],.0043,18);
  box(detailParts,.196,.009,.009,.004,0,.009,.34);
  add(detailParts,new TorusGeometry(.009,.0027,6,12),.088,-.004,.346);
  // The rear clasp sits under the backpack when both are worn.
  box(bodyParts,.094,.065,.031,.01,0,0,-.232);
  box(detailParts,.049,.038,.008,.004,0,0,-.249);
  return finishBag(spine,mount,"WaistBag",bodyParts,detailParts);
}

function partsForBag(k){
  const bodyParts=[],detailParts=[];
  function add(parts,geometry,x=0,y=0,z=0){
    geometry.scale(k,k,k);geometry.translate(x*k,y*k,z*k);
    if(geometry.index){const converted=geometry.toNonIndexed();geometry.dispose();geometry=converted;}
    // All parts have only position/normal/uv, allowing a single batch.
    parts.push(geometry);
  }
  function box(parts,w,h,d,r,x,y,z){
    add(parts,new RoundedBoxGeometry(w,h,d,2,r),x,y,z);
  }
  function pipe(parts,points,r,segments=12){
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
    add(parts,new TubeGeometry(curve,segments,r,6,false));
  }
  return {bodyParts,detailParts,box,pipe,add};
}

function finishBag(parent,mount,name,bodyParts,detailParts){
  const fabric=new MeshStandardMaterial({color:0x000000,roughness:.62,metalness:0});
  const hardware=new MeshStandardMaterial({color:0xfafafa,roughness:.35,metalness:.05});
  function batch(parts,material,name){
    const geometry=mergeGeometries(parts);for(const part of parts)part.dispose();
    const mesh=new Mesh(geometry,material);mesh.name=name;mount.add(mesh);
  }
  batch(bodyParts,fabric,name+"_FabricAndStraps");
  batch(detailParts,hardware,name+"_ZippersAndHardware");
  parent.add(mount);
  function setTheme({foreground,background}){
    fabric.color.set(foreground);hardware.color.set(background);
  }
  return {mount,setTheme};
}
