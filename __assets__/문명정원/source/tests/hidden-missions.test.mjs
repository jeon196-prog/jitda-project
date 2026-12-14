import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import {createNation} from '../public/game/civ-engine.mjs';
import {HIDDEN_MISSIONS,HIDDEN_MISSION_REFUND_RATE} from '../public/game/hidden-missions-config.mjs';
import {normalizeHiddenMissionState,validateHiddenMissionState,getHiddenMissionStatus,discoverHiddenMissions,claimHiddenMission} from '../public/game/hidden-missions.mjs';

const fresh=(era=7)=>createNation({nickname:'가상학생',nationName:'시험 나라',startEra:era},DATA);
function complete(nation,mission){nation.buildings=mission.buildingIds.map((id,x)=>({id,uid:'mission-'+x,x,y:0,level:1}));return nation;}
const unrelated=state=>Object.fromEntries(Object.entries(state).filter(([key])=>!['resources','hiddenMissions'].includes(key)));

test('each era has one coherent four-building set and a frozen 60% raw-cost gift',()=>{
  assert.equal(HIDDEN_MISSIONS.length,DATA.eras.length);
  assert.equal(new Set(HIDDEN_MISSIONS.map(m=>m.era)).size,8);
  for(const mission of HIDDEN_MISSIONS){
    assert.ok(Object.isFrozen(mission));
    assert.equal(mission.buildingIds.length,4);
    const total={};
    for(const id of mission.buildingIds){
      const building=DATA.buildings.find(b=>b.id===id);
      assert.equal(building?.era,mission.era,id);
      for(const [key,amount] of Object.entries(building.cost))total[key]=(total[key]||0)+amount;
    }
    assert.deepEqual(mission.baseCost,total,mission.id);
    assert.deepEqual(mission.materialGift,Object.fromEntries(Object.entries(total).map(([key,amount])=>[key,Math.floor(amount*HIDDEN_MISSION_REFUND_RATE)])),mission.id);
    assert.deepEqual(mission.reward,{...mission.materialGift,summon:6,excavation:3});
  }
});

test('old saves gain an empty optional book without resetting any existing record or crediting gifts',()=>{
  const nation=fresh();delete nation.hiddenMissions;
  nation.scenarioProgress={existing:{startedAt:'2026-10-20T00:00:00.000Z'}};
  const before=structuredClone(nation),normalized=normalizeHiddenMissionState(nation);
  assert.deepEqual(normalized.hiddenMissions,{version:1,claimed:[],discovered:[]});
  assert.deepEqual(unrelated(normalized),unrelated(before));
  assert.deepEqual(normalized.resources,before.resources);
  assert.deepEqual(nation,before);
  assert.equal(validateHiddenMissionState(normalized).ok,true);
  assert.deepEqual(normalizeHiddenMissionState(normalized),normalized);
});

test('no mission existence, count, name, building list, or reward is public before simultaneous ownership',()=>{
  const mission=HIDDEN_MISSIONS[0],nation=fresh(0);
  nation.everBuilt=Object.fromEntries(mission.buildingIds.map(id=>[id,99]));
  nation.activity.push({type:'build',message:'이미 모든 건물을 지은 기록'});
  assert.deepEqual(getHiddenMissionStatus(nation,DATA),[]);
  complete(nation,mission);nation.buildings.pop();
  const before=structuredClone(nation);
  assert.deepEqual(getHiddenMissionStatus(nation,DATA),[]);
  const result=discoverHiddenMissions(nation,DATA);
  assert.deepEqual(result,{ok:true,newlyDiscovered:[]});
  assert.deepEqual(nation.resources,before.resources);
  assert.equal(claimHiddenMission(nation,{missionId:mission.id,reward:{summon:9999},eligible:true},DATA).ok,false);
  assert.deepEqual(nation.resources,before.resources);
});

test('an already developed old village discovers the surprise but receives no automatic currency',()=>{
  const mission=HIDDEN_MISSIONS[5],nation=complete(fresh(),mission);delete nation.hiddenMissions;
  const before=structuredClone(nation),visible=getHiddenMissionStatus(nation,DATA);
  assert.equal(visible.length,1);assert.equal(visible[0].id,mission.id);assert.equal(visible[0].canClaim,true);
  assert.deepEqual(nation,before,'reading does not create a ledger');
  const result=discoverHiddenMissions(nation,DATA);
  assert.equal(result.newlyDiscovered.length,1);
  assert.equal(result.newlyDiscovered[0].discovered,true);
  assert.deepEqual(nation.resources,before.resources);
  assert.deepEqual(unrelated(nation),unrelated(before));
  assert.deepEqual(discoverHiddenMissions(nation,DATA).newlyDiscovered,[]);
});

test('claim rechecks current ownership; removing and rebuilding before the claim preserves discovery',()=>{
  const mission=HIDDEN_MISSIONS[2],nation=complete(fresh(),mission);
  discoverHiddenMissions(nation,DATA);
  const removed=nation.buildings.pop(),before=structuredClone(nation);
  assert.equal(getHiddenMissionStatus(nation,DATA)[0].status,'discovered');
  assert.equal(getHiddenMissionStatus(nation,DATA)[0].canClaim,false);
  assert.equal(claimHiddenMission(nation,{missionId:mission.id},DATA).ok,false);
  assert.deepEqual(nation,before,'failed claims are atomic');
  nation.buildings.push(removed);
  assert.equal(claimHiddenMission(nation,{missionId:mission.id},DATA).ok,true);
});

test('each surprise is paid exactly once across duplicate requests, reloads, removal, and rebuilding',()=>{
  for(const mission of HIDDEN_MISSIONS){
    const nation=complete(fresh(),mission),before=structuredClone(nation);
    const result=claimHiddenMission(nation,{missionId:mission.id,reward:{wood:9999}},DATA);
    assert.equal(result.ok,true,mission.id);
    for(const [key,amount] of Object.entries(nation.resources))assert.equal(amount,(before.resources[key]||0)+(mission.reward[key]||0),key);
    assert.deepEqual(unrelated(nation),unrelated(before));
    assert.deepEqual(nation.hiddenMissions.claimed,[mission.id]);
    assert.deepEqual(nation.hiddenMissions.discovered,[mission.id]);
    const paid=structuredClone(nation);
    assert.equal(claimHiddenMission(nation,mission.id,DATA).ok,false);
    assert.deepEqual(nation,paid);
    const reloaded=normalizeHiddenMissionState(JSON.parse(JSON.stringify(nation)));
    reloaded.buildings=[];complete(reloaded,mission);
    const afterReload=structuredClone(reloaded);
    assert.equal(claimHiddenMission(reloaded,mission.id,DATA).ok,false);
    assert.deepEqual(reloaded,afterReload);
    assert.equal(validateHiddenMissionState(reloaded).ok,true);
    assert.equal(getHiddenMissionStatus(reloaded,DATA)[0].status,'claimed');
  }
});

test('invalid book histories are not repaired into a way to receive the same gift again',()=>{
  const mission=HIDDEN_MISSIONS[0];
  for(const book of [null,{version:1,discovered:[mission.id]},
    {version:1,claimed:[mission.id],discovered:[]},
    {version:1,claimed:[mission.id,mission.id],discovered:[mission.id]},
    {version:1,claimed:[],discovered:['not-a-mission']},
    {version:2,claimed:[],discovered:[]}]){
    const nation=complete(fresh(),mission);nation.hiddenMissions=book;
    const before=structuredClone(nation);
    assert.equal(validateHiddenMissionState(nation).ok,false);
    assert.deepEqual(normalizeHiddenMissionState(nation),before);
    assert.equal(claimHiddenMission(nation,mission.id,DATA).ok,false);
    assert.equal(discoverHiddenMissions(nation,DATA).ok,false);
    assert.deepEqual(getHiddenMissionStatus(nation,DATA),[]);
    assert.deepEqual(nation,before);
  }
});

test('future era, missing catalogue definitions, invalid building records, and overflowing balances never award',()=>{
  const mission=HIDDEN_MISSIONS[5];
  for(const change of [n=>{n.era=4;},n=>{n.buildings[0].level=0;},n=>{n.buildings[0].x=-1;},n=>{n.buildings[0].y=NaN;},
    n=>{n.resources.wood=Number.MAX_SAFE_INTEGER;},n=>{n.resources.paper=-1;}]){
    const nation=complete(fresh(),mission);change(nation);const before=structuredClone(nation);
    assert.equal(claimHiddenMission(nation,mission.id,DATA).ok,false);
    assert.deepEqual(nation,before);
  }
  const nation=complete(fresh(),mission),before=structuredClone(nation);
  const noPalace={...DATA,buildings:DATA.buildings.filter(b=>b.id!=='palace')};
  assert.equal(claimHiddenMission(nation,mission.id,noPalace).ok,false);
  assert.equal(claimHiddenMission(nation,'not-a-mission',DATA).ok,false);
  assert.deepEqual(nation,before);
});
