import {Matrix4,Vector3} from "three";
export const VAYN_SIDE_PADDING=24;
export const HERO_SIDE_GAP=16;
// Maximum safe posed width for the studio's fixed framing. Includes
// the conservative full morph/skin and shaggy-fur envelope.
export const COMPACT_POSE_WIDTH=.31;
export function isCompactStudio(width,coarse=false){return width<1024||coarse;}
export function stageRails(camera,width){
  if(width<=VAYN_SIDE_PADDING*2)return null;
  const inset=(camera.right-camera.left)*(VAYN_SIDE_PADDING+1)/width;
  return {left:camera.position.x+camera.left+inset,right:camera.position.x+camera.right-inset};
}
export function heroSideRails(camera,width,heroLeft,heroRight,gap=HERO_SIDE_GAP){
  if(!(width>0&&Number.isFinite(heroLeft)&&Number.isFinite(heroRight)))return stageRails(camera,width);
  const leftPx=heroLeft+gap,rightPx=heroRight-gap;
  if(rightPx<=leftPx)return null;
  const span=camera.right-camera.left;
  return {
    left:camera.position.x+camera.left+(span*leftPx)/width,
    right:camera.position.x+camera.left+(span*rightPx)/width,
  };
}
// Compute only horizontal support, not a full deformed mesh or CPU raycast.
// Prepack the base/morph intervals and weights once. Each frame uses four
// scalar dot products per influencing bone, with no allocations per vertex.
// Fur shares the source geometry and receives a conservative displacement
// allowance instead of traversing every rendered shell.
export function createRobotHorizontalBounds(model,furRadius=.017){
  const records=[],v=new Vector3(),lo=new Vector3(),hi=new Vector3(),morph=new Vector3();
  const matrix=new Matrix4(),prefix=new Matrix4();
  model.traverse(mesh=>{
    if(!mesh.isMesh||mesh.userData.cgFurShell)return;
    const g=mesh.geometry,p=g?.attributes?.position;if(!p)return;
    const skin=mesh.isSkinnedMesh,indices=g.attributes.skinIndex,weights=g.attributes.skinWeight;
    const extents=new Float32Array(p.count*6);
    const joints=skin?new Uint16Array(p.count*4):null,values=skin?new Float32Array(p.count*4):null;
    const rows=new Float64Array((skin?mesh.skeleton.bones.length:1)*4);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);lo.copy(v);hi.copy(v);
      for(const attr of g.morphAttributes.position??[]){
        morph.fromBufferAttribute(attr,i);if(!g.morphTargetsRelative)morph.sub(v);
        lo.x+=Math.min(0,morph.x);lo.y+=Math.min(0,morph.y);lo.z+=Math.min(0,morph.z);
        hi.x+=Math.max(0,morph.x);hi.y+=Math.max(0,morph.y);hi.z+=Math.max(0,morph.z);
      }
      const j=i*6;extents[j]=lo.x;extents[j+1]=lo.y;extents[j+2]=lo.z;extents[j+3]=hi.x;extents[j+4]=hi.y;extents[j+5]=hi.z;
      if(skin)for(let k=0;k<4;k++){joints[i*4+k]=indices.getComponent(i,k)*4;values[i*4+k]=weights.getComponent(i,k);}
    }
    records.push({mesh,extents,joints,values,rows});
  });
  function writeRow(rows,idx,matrix){const e=matrix.elements,j=idx*4;rows[j]=e[0];rows[j+1]=e[4];rows[j+2]=e[8];rows[j+3]=e[12];}
  function sample(){
    let min=Infinity,max=-Infinity;
    model.updateWorldMatrix(true,true);model.updateMatrixWorld(true);
    for(const {mesh,extents,joints,values,rows} of records){
      if(!mesh.visible)continue;
      if(mesh.isSkinnedMesh){
        prefix.multiplyMatrices(mesh.matrixWorld,mesh.bindMatrixInverse);
        for(let i=0;i<mesh.skeleton.bones.length;i++){
          matrix.copy(prefix).multiply(mesh.skeleton.bones[i].matrixWorld).multiply(mesh.skeleton.boneInverses[i]).multiply(mesh.bindMatrix);
          writeRow(rows,i,matrix);
        }
      }else writeRow(rows,0,mesh.matrixWorld);
      for(let i=0,k=0;i<extents.length;i+=6,k+=4){
        let a=rows[0],b=rows[1],c=rows[2],t=rows[3];
        if(joints){
          a=b=c=t=0;
          for(let j=k;j<k+4;j++){const w=values[j];if(!w)continue;const h=joints[j];a+=w*rows[h];b+=w*rows[h+1];c+=w*rows[h+2];t+=w*rows[h+3];}
        }
        min=Math.min(min,t+a*extents[i+(a>=0?0:3)]+b*extents[i+(b>=0?1:4)]+c*extents[i+(c>=0?2:5)]);
        max=Math.max(max,t+a*extents[i+(a>=0?3:0)]+b*extents[i+(b>=0?4:1)]+c*extents[i+(c>=0?5:2)]);
      }
    }
    return {min:min-furRadius,max:max+furRadius};
  }
  return {sample};
}
export function stageCorrection(bounds,rails){
  if(!rails||!Number.isFinite(bounds.min)||!Number.isFinite(bounds.max))return 0;
  const left=rails.left-bounds.min,right=rails.right-bounds.max;
  if(left>right)return (left+right)/2;
  return Math.max(left,Math.min(right,0));
}
// Reserve a little extra space for the next footfall/arm swing. No restriction
// on stepping inward or parallel to the rails.
export function limitStageStride(bounds,rails,dir,sign,stride){
  if(!rails||!bounds||Math.abs(dir.x)<1e-6)return stride;
  const delta=dir.x*sign;
  const available=delta>0?rails.right-bounds.max:bounds.min-rails.left;
  return Math.min(stride,Math.max(0,available-.012)/Math.abs(delta));
}


// The typography is behind the character, so the walk lane refers to
// ground contact (the rear edge of the neutral contact shadow), not his
// head or torso, which intentionally overlap the title.
export const HERO_WALK_GAP=16,HERO_WALK_DEPTH=32,HERO_WALK_CONTACT_BACK=.046;
export function heroWalkDepthRails(camera,height,heroBottom){
  const pixel=z=>(1-new Vector3(0,.002,z-HERO_WALK_CONTACT_BACK).project(camera).y)*height/2;
  const zero=pixel(0),slope=pixel(1)-zero;
  if(!(height>0&&Number.isFinite(heroBottom)&&slope>1e-6))return null;
  return {back:(heroBottom+HERO_WALK_GAP-zero)/slope,
    front:(heroBottom+HERO_WALK_GAP+HERO_WALK_DEPTH-zero)/slope};
}
export function depthCorrection(z,rails){
  if(!rails||!Number.isFinite(z))return 0;
  return Math.max(rails.back,Math.min(rails.front,z))-z;
}
export function limitDepthStride(at,rails,dir,sign,stride){
  if(!rails||Math.abs(dir.z)<1e-6)return stride;
  const delta=dir.z*sign,available=delta>0?rails.front-at.z:at.z-rails.back;
  return Math.min(stride,Math.max(0,available)/Math.abs(delta));
}
