import {Vector2} from "three";
import {classifyRobotHit} from "./ar-limb-poke.mjs";

// Both click and desktop hover use the nearest visible, currently posed surface.
export function pickRobotRegion({model,anchor,raycaster,camera,rect,x,y}) {
  if(!model||!anchor||!camera||!raycaster||!rect||rect.width<=0||rect.height<=0||
     x<rect.left||x>=rect.left+rect.width||y<rect.top||y>=rect.top+rect.height)return null;
  anchor.updateMatrixWorld(true);
  raycaster.setFromCamera(new Vector2(
    (x-rect.left)/rect.width*2-1,
    -((y-rect.top)/rect.height*2-1),
  ),camera);
  // Animated skin bounds must reflect the same pose as the rendered robot.
  model.traverse(o=>{if(o.isSkinnedMesh&&!o.userData.cgFurShell){o.boundingSphere=null;o.boundingBox=null;}});
  for(const hit of raycaster.intersectObject(model,true)){
    const region=classifyRobotHit(hit);
    if(region)return region;
  }
  return null;
}

// Visibility and hot state are independent of pointer position or click timing.
export function desktopCursorState({ready,overCanvas,region}){
  const visible=!!(ready&&overCanvas);
  return {visible,hot:visible&&!!region};
}
