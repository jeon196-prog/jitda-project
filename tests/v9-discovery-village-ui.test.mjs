import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import SERVER_DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {charactersScreenHTML,characterCardHTML,characterAbilityHTML,discoverySummaryHTML} from '../public/game/discovery-ui.mjs';
import {treasureScreenHTML,treasureDetailHTML,exhibitionHTML,exhibitSlotPickerHTML} from '../public/game/collection-ui.mjs';
import {treasureEffectLinesHTML,treasureEffectDetailHTML,treasureBonusSummaryHTML} from '../public/game/treasure-effects-ui.mjs';
import {villageResidentsHTML,villageManagementHTML,hiddenAchievementsHTML,hiddenDiscoveryHTML} from '../public/game/village-ui.mjs';
import {developmentScreenHTML,productionOrderHTML,productionStartHTML,developmentInvestmentHTML} from '../public/game/development-ui.mjs';
import {getVillageThemes,getVillageIdentity} from '../public/game/village-identity.mjs';
import {crowdHTML} from '../public/game/avatar-art.mjs';
import {avatarScreenHTML} from '../public/game/avatar-ui.mjs';
import {HIDDEN_MISSIONS} from '../public/game/hidden-missions-config.mjs';

const fresh=(era=7)=>E.createNation({nickname:'가상 탐험가',nationName:'시험 나라',startEra:era},DATA);
const ownPerson=(nation,id)=>nation.characters.some(p=>p.id===id)||nation.characters.push({id,level:1,copies:1});
const ownTreasure=(nation,id)=>nation.treasures.some(t=>t.id===id)||nation.treasures.push({id,foundAt:nation.createdAt});
const actions=html=>[...html.matchAll(/data-action="([^"]+)"/g)].map(match=>match[1]);
const deepFreeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(deepFreeze);Object.freeze(value);}return value;};
const secretData=()=>({...DATA,characters:DATA.characters.map((p,i)=>({...p,name:'비공개인물'+i+'비밀끝'})),treasures:DATA.treasures.map((t,i)=>({...t,name:'비공개보물'+i+'비밀끝'}))});
function assertNoUnownedIdentity(html,nation,data){
  const ownedPeople=new Set(nation.characters.map(p=>p.id)),ownedTreasures=new Set(nation.treasures.map(t=>t.id));
  for(const item of [...data.characters.filter(p=>!ownedPeople.has(p.id)),...data.treasures.filter(t=>!ownedTreasures.has(t.id))]){
    assert.ok(!html.includes(item.name),'unexpected hidden name: '+item.id);
    assert.ok(!html.includes('data-id="'+item.id+'"'),'unexpected detail target: '+item.id);
  }
  assert.doesNotMatch(html,/NaN|undefined/);
}

test('every character filter and era summary only exposes owned identities; unowned detail fragments are empty',()=>{
  const data=secretData();
  for(let era=0;era<8;era++){
    const nation=fresh(era),before=structuredClone(nation);
    for(const filter of ['owned','available','all','future','constructor']){
      const html=charactersScreenHTML({data,nation,filter});assertNoUnownedIdentity(html,nation,data);
    }
    assertNoUnownedIdentity(discoverySummaryHTML({data,nation}),nation,data);
    for(const p of data.characters.filter(p=>!nation.characters.some(o=>o.id===p.id))){
      assert.equal(characterCardHTML({data,nation,id:p.id}),'');
      assert.equal(characterAbilityHTML({data,nation,id:p.id}),'');
    }
    assert.deepEqual(nation,before);
  }
  assert.equal(charactersScreenHTML({data,nation:null}).includes('비공개인물'),false);
});

test('collected people keep historical, foundation-legend and fictional identities distinct',()=>{
  const nation=fresh();
  for(const [id,label] of [['sejong','역사 인물'],['dangun','건국 전승'],['cit-garam','마을 백성']]){
    ownPerson(nation,id);
    const html=characterCardHTML({data:DATA,nation,id});
    assert.ok(html.includes(label),id+' must not misrepresent its historical status');
  }
});

test('all treasure filters, all eight eras, teacher/read-only, busy and direct detail routes suppress undiscovered identities',()=>{
  const data=secretData(),nation=fresh();ownTreasure(nation,data.treasures[0].id);
  const before=structuredClone(nation);
  for(let era=0;era<8;era++)for(const filter of ['era','owned','wearable','display-only','all','constructor'])for(const readOnly of [false,true])for(const busy of [false,true]){
    const html=treasureScreenHTML({data,nation,era,filter,readOnly,busy});assertNoUnownedIdentity(html,nation,data);
    if(readOnly)assert.doesNotMatch(html,/data-action="(?:equip|exhibit|unequip|unexhibit|exhibit-picker)"/);
  }
  for(const t of data.treasures.filter(t=>!nation.treasures.some(o=>o.id===t.id)))for(const readOnly of [false,true]){
    const html=treasureDetailHTML({data,nation,id:t.id,readOnly,discovered:true});assertNoUnownedIdentity(html,nation,data);
    assert.doesNotMatch(html,/<svg|data-id=|treasure-detail-art|discovery-ribbon/);
  }
  for(const slot of [0,1,2,-1,3,NaN])assertNoUnownedIdentity(exhibitSlotPickerHTML({data,nation,slot}),nation,data);
  assert.deepEqual(nation,before);
});

test('stale exhibition references never reveal an unowned treasure or modify the saved three slots',()=>{
  const data=secretData(),nation=fresh();ownTreasure(nation,data.treasures[0].id);
  nation.exhibits=[data.treasures[0].id,data.treasures[1].id,null];
  const before=structuredClone(nation);
  for(const readOnly of [false,true])assertNoUnownedIdentity(exhibitionHTML({data,nation,readOnly}),nation,data);
  assert.deepEqual(nation,before);assert.equal(nation.exhibits.length,3);
});

test('the architectural construction shortcut only appears after collection and does not consume an exhibit slot',()=>{
  const nation=fresh(),id='treasure-gyeongcheonsa',replica='treasure-gyeongcheonsa-replica';
  const locked=treasureDetailHTML({data:DATA,nation,id});
  assert.doesNotMatch(locked,/treasure-architecture-panel|data-action="building-info"/);
  ownTreasure(nation,id);nation.exhibits[1]=id;
  const before=structuredClone(nation),html=treasureDetailHTML({data:DATA,nation,id});
  assert.match(html,/treasure-architecture-panel/);assert.ok(html.includes('data-id="'+replica+'"'));
  assert.doesNotMatch(treasureDetailHTML({data:DATA,nation,id,readOnly:true}),/treasure-architecture-panel|data-action="building-info"/);
  assert.deepEqual(nation,before);assert.deepEqual(nation.exhibits,[null,id,null]);
});

test('an undiscovered hidden achievement renders nothing; completed, removed, read-only and claimed states preserve the reveal boundary',()=>{
  const nation=fresh(),mission=HIDDEN_MISSIONS[0];
  assert.equal(hiddenAchievementsHTML({data:DATA,nation}),'' );
  assert.equal(hiddenAchievementsHTML({data:DATA,nation,readOnly:true}),'' );
  nation.buildings=mission.buildingIds.slice(0,3).map((id,x)=>({uid:'b'+(x+1),id,x,y:0,level:1,paidCost:{}}));
  assert.equal(hiddenAchievementsHTML({data:DATA,nation}),'' );
  nation.buildings.push({uid:'b4',id:mission.buildingIds[3],x:3,y:0,level:1,paidCost:{}});nation.nextBuildingId=5;
  const before=structuredClone(nation),eligible=hiddenAchievementsHTML({data:DATA,nation});
  assert.ok(eligible.includes(mission.name));assert.match(eligible,/data-action="hidden-mission-claim"/);
  assert.doesNotMatch(hiddenAchievementsHTML({data:DATA,nation,readOnly:true}),/data-action="hidden-mission-claim"/);
  assert.deepEqual(nation,before);
  const result=E.discoverHiddenMissions(nation,DATA);assert.equal(result.newlyDiscovered.length,1);
  const reveal=hiddenDiscoveryHTML({data:DATA,mission:result.newlyDiscovered[0]});assert.ok(reveal.includes(mission.name));
  const removed=nation.buildings.pop(),afterRemoval=structuredClone(nation),history=hiddenAchievementsHTML({data:DATA,nation});
  assert.ok(history.includes(mission.name));assert.doesNotMatch(history,/data-action="hidden-mission-claim"/);
  assert.deepEqual(nation,afterRemoval);nation.buildings.push(removed);
  assert.equal(E.claimHiddenMission(nation,{missionId:mission.id},DATA).ok,true);
  assert.match(hiddenAchievementsHTML({data:DATA,nation}),/기념 보상을 받았어요/);
  assert.doesNotMatch(hiddenAchievementsHTML({data:DATA,nation}),/data-action="hidden-mission-claim"/);
});

test('residents obey an explicit empty selection, ownership and maximum six; legendary presence stays visually distinct',()=>{
  const data=secretData(),nation=fresh();
  for(const person of data.characters.slice(0,12))ownPerson(nation,person.id);
  nation.villageCharacterIds=[];
  let before=structuredClone(nation),html=crowdHTML(nation,data);
  assert.equal((html.match(/class="crowd-home"/g)||[]).length,1);
  for(const person of data.characters)assert.ok(!html.includes(person.name));
  assert.deepEqual(nation,before);
  nation.villageCharacterIds=['dangun','wiman','not-owned','sejong'];before=structuredClone(nation);
  html=crowdHTML(nation,data);
  assert.equal((html.match(/class="crowd-home"/g)||[]).length,3);
  assert.match(html,/v9-crowd-legendary|v9-npc-halo/);assert.match(html,/전설 · /);
  assertNoUnownedIdentity(html,nation,data);assert.deepEqual(nation,before);
  nation.villageCharacterIds=nation.characters.map(p=>p.id);
  assert.equal((crowdHTML(nation,data).match(/class="crowd-home"/g)||[]).length,7);
  assertNoUnownedIdentity(villageResidentsHTML({data,nation}),nation,data);
  delete nation.villageCharacterIds;
  assert.equal((crowdHTML(nation,data).match(/class="crowd-home"/g)||[]).length,2,'legacy saves show one owned resident plus their explorer');
});

test('undiscovered architectural theme names, choices and art profiles are absent even from stale selections',()=>{
  const nation=fresh(),lockedNames=['경천사의 석탑 정원','고구려의 기상','별빛 학문의 도시','연등 문화의 정원','비취빛 장인의 마을','바닷길 교역도시'];
  nation.villageThemeId='stonepagoda';
  let before=structuredClone(nation),text=JSON.stringify(getVillageThemes(nation,DATA))+villageManagementHTML({data:DATA,nation});
  for(const name of lockedNames)assert.ok(!text.includes(name));
  assert.equal(getVillageIdentity(nation,DATA).id,'base');assert.deepEqual(nation,before);
  nation.buildings.push({id:'treasure-gyeongcheonsa-replica',uid:'replica',x:0,y:0,level:1});
  assert.ok(!JSON.stringify(getVillageThemes(nation,DATA)).includes('경천사의 석탑 정원'));
  ownTreasure(nation,'treasure-gyeongcheonsa');before=structuredClone(nation);
  text=villageManagementHTML({data:DATA,nation,readOnly:true});assert.match(text,/경천사의 석탑 정원/);
  for(const tag of text.match(/<button\b[^>]*>/g)||[])assert.match(tag,/disabled/);
  assert.deepEqual(nation,before);
});

test('production and investment screens quote the actual engine contract and reflect working versus claimable state',()=>{
  const nation=fresh(0),recipe=E.getProductionStatus(nation,DATA).recipes.find(r=>r.id==='harvest');
  assert.equal(recipe.canStart,true);
  let before=structuredClone(nation);
  const start=productionStartHTML({data:DATA,nation,recipeId:recipe.id,buildingUid:recipe.buildings[0].uid});
  for(const [key,value] of Object.entries(recipe.cost))assert.ok(start.includes(DATA.resources[key].name+'</span><b>'+value+'</b>'));
  for(const [key,value] of Object.entries(recipe.output))assert.ok(start.includes(DATA.resources[key].name+'</span><b>'+value+'</b>'));
  assert.ok(start.includes('data-building-uid="'+recipe.buildings[0].uid+'"'));assert.deepEqual(nation,before);
  const track=E.getDevelopmentStatus(nation,DATA).tracks[0],investment=developmentInvestmentHTML({data:DATA,nation,trackId:track.id});
  for(const [key,value] of Object.entries(track.next.cost))assert.ok(investment.includes(DATA.resources[key].name+'</span><b>'+value+'</b>'));
  assert.deepEqual(nation,before);
  assert.equal(E.startProduction(nation,{recipeId:recipe.id,buildingUid:recipe.buildings[0].uid},DATA).ok,true);
  let html=productionOrderHTML({data:DATA,nation});assert.match(html,/제작 중/);assert.ok(!actions(html).includes('production-claim'));
  for(const q of SERVER_DATA.questions.filter(q=>q.era===0).slice(0,3))assert.equal(E.answerQuestion(nation,{questionId:q.id,choice:q.answer},SERVER_DATA).ok,true);
  const order=E.getProductionStatus(nation,DATA).order;assert.equal(order.canClaim,true);
  before=structuredClone(nation);html=productionOrderHTML({data:DATA,nation});
  assert.match(html,/생산 완료/);assert.ok(html.includes('data-order-id="'+order.id+'"'));assert.ok(actions(html).includes('production-claim'));
  for(const [key,value] of Object.entries(order.output))assert.ok(html.includes(DATA.resources[key].name+'</span><b>'+value+'</b>'));
  assert.doesNotMatch(productionOrderHTML({data:DATA,nation,readOnly:true}),/data-action=/);
  const readonly=developmentScreenHTML({data:DATA,nation,readOnly:true});
  for(const tag of readonly.match(/<button\b[^>]*data-action="(?:development-invest|production-start)"[^>]*>/g)||[])assert.match(tag,/disabled/);
  assert.deepEqual(nation,before);
});

test('the composed village, collection, character, effect and growth renderers do not mutate a frozen saved nation',()=>{
  const nation=fresh();ownPerson(nation,'dangun');ownTreasure(nation,'treasure-bipa');nation.villageCharacterIds=['dangun'];nation.exhibits[0]='treasure-bipa';
  const item=DATA.treasures.find(t=>t.id==='treasure-bipa'),before=structuredClone(nation);deepFreeze(nation);
  const rendered=[charactersScreenHTML({data:DATA,nation}),characterCardHTML({data:DATA,nation,id:'dangun'}),characterAbilityHTML({data:DATA,nation,id:'dangun'}),
    treasureScreenHTML({data:DATA,nation,filter:'all'}),treasureDetailHTML({data:DATA,nation,id:item.id}),exhibitionHTML({data:DATA,nation}),exhibitSlotPickerHTML({data:DATA,nation,slot:0}),
    treasureEffectLinesHTML({data:DATA,item,nation}),treasureEffectDetailHTML({data:DATA,item,nation}),treasureBonusSummaryHTML({data:DATA,nation}),
    villageResidentsHTML({data:DATA,nation}),villageManagementHTML({data:DATA,nation}),hiddenAchievementsHTML({data:DATA,nation}),
    developmentScreenHTML({data:DATA,nation}),productionOrderHTML({data:DATA,nation}),crowdHTML(nation,DATA)];
  assert.ok(rendered.every(html=>typeof html==='string'));assert.deepEqual(nation,before);
});

test('an empty avatar wardrobe does not name an undiscovered treasure in its helper text',()=>{
  const nation=fresh(0),html=avatarScreenHTML({data:DATA,nation});
  for(const treasure of DATA.treasures)assert.ok(!html.includes(treasure.name),'undiscovered wardrobe hint: '+treasure.id);
});
