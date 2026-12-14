import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import SERVER_DATA from '../lib/game-data.mjs';
import {buildings as catalogBuildings} from '../public/game/catalog.mjs';
import {decorations} from '../public/game/longplay-decor.mjs';
import {treasureArchitectureDefinitions,ownedTreasureArchitecture,isTreasureArchitecture} from '../public/game/treasure-architecture.mjs';
import {buildingArt,buildingSVG} from '../public/game/building-art.mjs';
import * as E from '../public/game/civ-engine.mjs';

const id='treasure-gyeongcheonsa-replica',treasureId='treasure-gyeongcheonsa';
const fresh=()=>{
  const nation=E.createNation({nickname:'가상학생',nationName:'모형을 짓는 나라',startEra:4},DATA);
  for(const key of Object.keys(nation.resources))nation.resources[key]=1000;
  return nation;
};

test('two append-only building definitions preserve all original IDs and identical browser/server data',()=>{
  const original=[...catalogBuildings,...decorations];
  assert.equal(original.length,64);assert.equal(DATA.buildings.length,66);
  assert.deepEqual(DATA.buildings.slice(0,original.length),original);
  assert.deepEqual(DATA.buildings,SERVER_DATA.buildings);
  assert.equal(new Set(DATA.buildings.map(b=>b.id)).size,66);
  const stele=DATA.buildings.find(b=>b.id==='gwanggaeto-stele');
  assert.equal(stele.era,1);assert.equal(stele.unique,true);assert.equal(stele.requiredTreasureId,undefined);
  assert.equal(stele.requirement,3);assert.match(stele.fact,/414년 장수왕/);assert.match(stele.fact,/복제 모형/);
  assert.match(stele.source.url,/^https:\/\/contents\.history\.go\.kr\//);
});

test('treasure architecture is derived only from a known architectural treasure and leaves collection data untouched',()=>{
  const before=structuredClone(DATA.treasures),definitions=treasureArchitectureDefinitions(DATA.treasures);
  assert.equal(definitions.length,1);assert.equal(definitions[0].id,id);
  assert.equal(definitions[0].requiredTreasureId,treasureId);
  assert.equal(definitions[0].kind,'ten-story-pagoda');assert.equal(definitions[0].ability,'build');
  assert.equal(definitions[0].requirement,3);assert.equal(definitions[0].unique,true);
  assert.deepEqual(treasureArchitectureDefinitions([]),[]);
  assert.deepEqual(treasureArchitectureDefinitions(DATA.treasures.filter(t=>t.id!==treasureId)),[]);
  assert.deepEqual(DATA.treasures,before);
  assert.equal(isTreasureArchitecture(definitions[0]),true);
  assert.equal(ownedTreasureArchitecture({treasures:[]},definitions[0]),false);
  assert.equal(ownedTreasureArchitecture({treasures:[{id:treasureId}]},definitions[0]),true);
});

test('undiscovered replica cannot be quoted or built by forging a request',()=>{
  const nation=fresh(),before=structuredClone(nation);
  assert.equal(E.getBuildingCost(nation,id,DATA,'crew').lockedByTreasure,true);
  assert.equal(E.build(nation,{buildingId:id,x:0,y:0,characterId:'crew',requiredTreasureId:null,cost:{}},DATA).ok,false);
  assert.deepEqual(nation,before);
});

test('one collected replica builds, moves and removes without taking an exhibition slot or consuming the treasure',()=>{
  const nation=fresh();nation.treasures.push({id:treasureId,foundAt:nation.createdAt});nation.exhibits[0]=treasureId;
  const originalTreasures=structuredClone(nation.treasures),originalExhibits=structuredClone(nation.exhibits);
  const quote=E.getBuildingCost(nation,id,DATA,'crew');assert.equal(quote.ok,true);assert.equal(quote.meetsRequirement,true);
  const built=E.build(nation,{buildingId:id,x:0,y:0,characterId:'crew'},DATA);assert.equal(built.ok,true,built.message);
  assert.deepEqual(nation.treasures,originalTreasures);assert.deepEqual(nation.exhibits,originalExhibits);
  const after=structuredClone(nation);
  assert.equal(E.build(nation,{buildingId:id,x:1,y:0,characterId:'crew'},DATA).ok,false);
  assert.deepEqual(nation,after,'unique replica cannot double-spend or duplicate');
  assert.equal(E.moveBuilding(nation,{uid:built.building.uid,x:2,y:0},DATA).ok,true);
  assert.equal(nation.buildings.find(b=>b.uid===built.building.uid).x,2);
  assert.equal(E.removeBuilding(nation,{uid:built.building.uid},DATA).ok,true);
  assert.equal(nation.buildings.some(b=>b.id===id),false);
  assert.deepEqual(nation.treasures,originalTreasures);assert.deepEqual(nation.exhibits,originalExhibits);
  assert.equal(E.validateNation(nation,DATA).ok,true);
});

test('all 42 building kinds have three structural upgrade illustrations instead of badge-only changes',()=>{
  const kinds=[...new Set(DATA.buildings.map(b=>b.kind))];assert.equal(kinds.length,42);
  for(const kind of kinds){
    const structures=[];
    for(let level=1;level<=3;level++){
      const html=buildingArt(kind,level);
      assert.match(html,new RegExp('data-building-level="'+level+'"'));
      assert.doesNotMatch(html,/NaN|Infinity|undefined|<script|<filter|<animate/);
      const start=html.indexOf('<g class="v9-building-structure">'),end=html.lastIndexOf('<g transform="translate(23 -57)"');
      structures.push(html.slice(start,end<0?html.length:end));
      assert.equal(html,buildingArt(kind,level));
      assert.match(buildingSVG(kind,80,level),/viewBox="-43 -110 86 130"/);
    }
    assert.equal(new Set(structures).size,3,kind);
  }
});

test('the architectural replica remains a ten-storey stone tower at every decoration level',()=>{
  for(let level=1;level<=3;level++){
    const html=buildingArt('ten-story-pagoda',level);
    assert.equal((html.match(/class="v9-pagoda-tier"/g)||[]).length,10);
    for(let floor=1;floor<=10;floor++)assert.ok(html.includes('data-tier="'+floor+'"'));
  }
  assert.doesNotMatch(buildingArt('\"><script>',NaN),/<script>/);
});
