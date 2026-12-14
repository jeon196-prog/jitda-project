import {HIDDEN_MISSIONS,HIDDEN_MISSION_IDS,HIDDEN_MISSION_VERSION} from './hidden-missions-config.mjs';
import {cloneGameState} from './browser-compat.mjs';

const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const clone=cloneGameState;
const fail=message=>({ok:false,message});
const missionById=id=>typeof id==='string'?HIDDEN_MISSIONS.find(mission=>mission.id===id):undefined;

/** Add the optional book to old saves once. A damaged versioned claim ledger is
 * deliberately not reset: missing claims must never become repeatable gifts.
 */
export function normalizeHiddenMissionState(nation){
  if(!record(nation))return nation;
  const draft=clone(nation);
  if(!Object.hasOwn(draft,'hiddenMissions'))draft.hiddenMissions={version:HIDDEN_MISSION_VERSION,claimed:[],discovered:[]};
  return draft;
}

export function validateHiddenMissionState(nation){
  if(!record(nation))return {ok:false,errors:['나라 기록이 필요합니다.']};
  const {hiddenMissions:book}=normalizeHiddenMissionState(nation),errors=[];
  if(!record(book))return {ok:false,errors:['숨은 성취 기록이 올바르지 않습니다.']};
  if(book.version!==HIDDEN_MISSION_VERSION)errors.push('숨은 성취 기록 버전을 확인해 주세요.');
  for(const field of ['claimed','discovered']){
    const list=book[field];
    if(!Array.isArray(list)){errors.push('숨은 성취 이력이 빠져 있습니다.');continue;}
    if(new Set(list).size!==list.length||list.some(id=>!HIDDEN_MISSION_IDS.includes(id)))errors.push('숨은 성취 이력에 중복되거나 알 수 없는 값이 있습니다.');
  }
  if(Array.isArray(book.claimed)&&Array.isArray(book.discovered)&&book.claimed.some(id=>!book.discovered.includes(id)))errors.push('수령 기록과 발견 기록이 일치하지 않습니다.');
  return {ok:errors.length===0,errors};
}

function readiness(nation,mission,DATA){
  const currentEra=Number.isSafeInteger(nation?.era)?nation.era:-1;
  const definitions=new Map((DATA?.buildings||[]).map(building=>[building.id,building]));
  const built=new Set((Array.isArray(nation?.buildings)?nation.buildings:[]).filter(building=>{
    const def=definitions.get(building?.id);
    return def&&def.era<=currentEra&&Number.isSafeInteger(building.level)&&building.level>=1&&building.level<=3&&
      Number.isSafeInteger(building.x)&&building.x>=0&&Number.isSafeInteger(building.y)&&building.y>=0;
  }).map(building=>building.id));
  const available=currentEra>=mission.era&&mission.buildingIds.every(id=>definitions.get(id)?.era===mission.era);
  return {eligible:available&&mission.buildingIds.every(id=>built.has(id)),buildings:mission.buildingIds.map(id=>({id,name:definitions.get(id)?.name||'',owned:built.has(id)}))};
}

function visibleMission(nation,mission,DATA){
  const current=readiness(nation,mission,DATA),book=nation.hiddenMissions;
  const claimed=book.claimed.includes(mission.id),discovered=book.discovered.includes(mission.id);
  return {id:mission.id,era:mission.era,version:mission.version,name:mission.name,story:mission.story,
    buildings:current.buildings,reward:{...mission.reward},eligible:current.eligible,discovered,claimed,
    canClaim:current.eligible&&!claimed,status:claimed?'claimed':current.eligible?'ready':'discovered'};
}

/** No locked entries, totals, clues, names, or future rewards leave this API. */
export function getHiddenMissionStatus(nation,DATA){
  if(!record(nation))return [];
  const draft=normalizeHiddenMissionState(nation);
  if(!validateHiddenMissionState(draft).ok)return [];
  return HIDDEN_MISSIONS.filter(mission=>draft.hiddenMissions.discovered.includes(mission.id)||draft.hiddenMissions.claimed.includes(mission.id)||readiness(draft,mission,DATA).eligible)
    .map(mission=>visibleMission(draft,mission,DATA));
}

/** Call after successful game actions or when opening an existing save. This
 * records the surprise only. Resources never change until a separate claim.
 */
export function discoverHiddenMissions(nation,DATA){
  if(!record(nation))return fail('나라 기록을 다시 불러와 주세요.');
  const draft=normalizeHiddenMissionState(nation),valid=validateHiddenMissionState(draft);
  if(!valid.ok)return fail('성취 기록을 확인한 뒤 다시 시도해 주세요.');
  const newIds=HIDDEN_MISSIONS.filter(mission=>!draft.hiddenMissions.discovered.includes(mission.id)&&readiness(draft,mission,DATA).eligible).map(mission=>mission.id);
  draft.hiddenMissions.discovered.push(...newIds);
  const newlyDiscovered=HIDDEN_MISSIONS.filter(mission=>newIds.includes(mission.id)).map(mission=>visibleMission(draft,mission,DATA));
  nation.hiddenMissions=draft.hiddenMissions;
  return {ok:true,newlyDiscovered};
}

/** Current ownership, a versioned claim ledger, and resources commit together.
 * The request cannot supply its own building set, eligibility, or reward.
 */
export function claimHiddenMission(nation,payload,DATA){
  if(!record(nation))return fail('나라 기록을 다시 불러와 주세요.');
  const mission=missionById(typeof payload==='string'?payload:payload?.missionId);
  if(!mission)return fail('받을 수 있는 성취 선물을 다시 확인해 주세요.');
  const draft=normalizeHiddenMissionState(nation),valid=validateHiddenMissionState(draft);
  if(!valid.ok)return fail('성취 기록을 확인한 뒤 다시 시도해 주세요.');
  if(draft.hiddenMissions.claimed.includes(mission.id))return fail('이미 받은 성취 선물입니다.');
  if(!readiness(draft,mission,DATA).eligible)return fail('선물을 받으려면 발견했을 때의 건물들이 지금도 마을에 함께 있어야 합니다.');
  if(!record(draft.resources))return fail('자원 기록을 확인한 뒤 다시 시도해 주세요.');
  for(const [key,amount] of Object.entries(mission.reward)){
    if(!Object.hasOwn(DATA?.resources||{},key)||!Number.isSafeInteger(draft.resources[key])||draft.resources[key]<0||!Number.isSafeInteger(draft.resources[key]+amount))return fail('자원 기록을 확인한 뒤 다시 시도해 주세요.');
  }
  for(const [key,amount] of Object.entries(mission.reward))draft.resources[key]+=amount;
  if(!draft.hiddenMissions.discovered.includes(mission.id))draft.hiddenMissions.discovered.push(mission.id);
  draft.hiddenMissions.claimed.push(mission.id);
  nation.resources=draft.resources;nation.hiddenMissions=draft.hiddenMissions;
  return {ok:true,mission:visibleMission(draft,mission,DATA),reward:{...mission.reward},message:'깜짝 성취를 완성했어요! 한 번뿐인 마을 선물을 받았습니다.'};
}
