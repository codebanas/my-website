// Compact, rounded backpack with matching shoulder straps and reversed
// theme hardware. All geometry is torso-local and batched into two meshes.
import { CatmullRomCurve3, Group, Mesh, MeshStandardMaterial, TorusGeometry,
  TubeGeometry, Vector3, BufferGeometry, Float32BufferAttribute } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function makeBackpack(chest,headWidth){
  // Vayn's existing rig has a compact torso below the big head. Proportions
  // are fitted to the neutral rig using the head width as the model unit.
  const k=headWidth/.64;
  const mount=new Group();mount.name="VaynObject_Backpack";
  mount.position.set(0,-.042*k,-.25*k);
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
  const fabric=new MeshStandardMaterial({color:0x000000,roughness:.62,metalness:0});
  const hardware=new MeshStandardMaterial({color:0xfafafa,roughness:.35,metalness:.05});
  function batch(parts,material,name){
    const geometry=mergeGeometries(parts);for(const part of parts)part.dispose();
    const mesh=new Mesh(geometry,material);mesh.name=name;mount.add(mesh);
  }
  batch(bodyParts,fabric,"Backpack_FabricAndStraps");
  batch(detailParts,hardware,"Backpack_ZippersAndHardware");
  chest.add(mount);
  function setTheme({foreground,background}){
    fabric.color.set(foreground);hardware.color.set(background);
  }
  return {mount,setTheme};
}
