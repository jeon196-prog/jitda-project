/** Offline component sheet for review. This is not a browser screenshot. */
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as E from '../public/game/civ-engine.mjs';
import DATA from '../lib/game-data.mjs';
import { getVillageIdentity } from '../public/game/village-identity.mjs';
import { worldLayout } from '../public/game/world-layout.mjs';
import { worldDefs, worldUnderlay, worldForeground, terrainTile } from '../public/game/world-art.mjs';
import { buildingArt } from '../public/game/building-art.mjs';
const entries = [
  ['goguryeo','gwanggaeto-stele',{agriculture:3,technology:0,culture:0}],
  ['starlight','observatory',{agriculture:0,technology:3,culture:0}],
  ['lotus','dabotap',{agriculture:0,technology:0,culture:3}],
  ['celadon','kiln',{agriculture:2,technology:1,culture:0}],
  ['maritime','harbor',{agriculture:1,technology:1,culture:1}],
  ['stonepagoda','treasure-gyeongcheonsa-replica',{agriculture:0,technology:1,culture:2}]
];
const body = entries.map(([id,buildingId,levels],index)=>{
  const state = E.createNation({nickname:'가상 미리보기',nationName:'풍경 검토',startEra:7},DATA);
  state.development.levels=levels;
  state.buildings.push({uid:'b3',id:buildingId,x:2,y:5,level:1,paidCost:{}});state.nextBuildingId=4;
  if(id==='stonepagoda')state.treasures.push({id:'treasure-gyeongcheonsa',foundAt:'2026-10-20T00:00:00.000Z'});
  const identity=getVillageIdentity(state,DATA),layout=worldLayout(state),options={era:state.era,development:1,identity,prefix:`gallery-${id}`};
  const cells=[];for(let y=0;y<layout.size;y++)for(let x=0;x<layout.size;x++)cells.push({x,y});
  cells.sort((a,b)=>a.x+a.y-b.x-b.y||a.y-b.y);
  const tiles=cells.map(tile=>{
    const building=state.buildings.find(item=>item.x===tile.x&&item.y===tile.y),def=DATA.buildings.find(item=>item.id===building?.id),position=layout.iso(tile.x,tile.y);
    return `<g transform="translate(${position.x} ${position.y})">${terrainTile(tile.x,tile.y,{occupied:!!building,buildingKind:def?.kind,identity})}${building?buildingArt(def.kind,building.level):''}</g>`;
  }).join('');
  const x=24+(index%2)*752,y=100+Math.floor(index/2)*470;
  return `<g transform="translate(${x} ${y})"><rect width="728" height="446" rx="20" fill="#fffdf3" stroke="#d6ddcc"/><text x="22" y="35" fill="#304d44" font-size="23" font-weight="700">${identity.name}</text><text x="22" y="60" fill="#536c62" font-size="14">${identity.description}</text><svg x="6" y="76" width="716" height="355" viewBox="0 0 ${layout.width} ${layout.height}">${worldDefs(options.prefix)}${worldUnderlay(layout,options)}${tiles}${worldForeground(layout,options)}</svg></g>`;
}).join('');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1528" height="1530" viewBox="0 0 1528 1530" font-family="Malgun Gothic,Arial,sans-serif"><rect width="1528" height="1530" fill="#eaf0e5"/><text x="28" y="42" fill="#2c4f44" font-size="28" font-weight="700">상징 건물로 달라지는 여섯 마을 풍경</text><text x="30" y="72" fill="#587265" font-size="15">실제 게임 SVG 구성요소를 조합한 로컬 검토 그림 · 브라우저 통합 화면 캡처는 별도 확인</text>${body}</svg>`;
await mkdir(new URL('../qa/',import.meta.url),{recursive:true});
await writeFile(new URL('../qa/village-theme-gallery.svg',import.meta.url),svg,'utf8');
const sharp=(await import('sharp')).default;
await sharp(Buffer.from(svg)).png().toFile(fileURLToPath(new URL('../qa/village-theme-gallery.png',import.meta.url)));
console.log('Wrote qa/village-theme-gallery.svg and qa/village-theme-gallery.png (offline component sheet).');
