import {getGridSize} from './civ-engine.mjs';

/** The map and the walking people share the same coordinates at every land size. */
export function worldLayout(nation) {
  const size=getGridSize(nation), tileWidth=34, tileHeight=17;
  const originX=34*size+144, originY=105;
  return {size,tileWidth,tileHeight,originX,originY,width:68*size+288,height:34*(size-1)+248,
    centerY:originY+17*(size-1),iso:(x,y)=>({x:originX+(x-y)*34,y:originY+(x+y)*17})};
}
