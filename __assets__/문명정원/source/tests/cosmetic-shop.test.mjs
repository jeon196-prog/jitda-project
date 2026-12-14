import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {COSMETIC_ITEMS,getCosmetics,shopItemStatus,getCosmeticStudyProgress} from '../public/game/cosmetic-shop.mjs';
const at = (day,fn) => {const clock=Date.now;Date.now=()=>Date.parse(`${day}T03:00:00Z`);try{return fn();}finally{Date.now=clock;}};
function ready(era=7) {
  const nation = E.createNation({nickname:'가상 학습자',nationName:'꾸미기 시험',startEra:era},DATA);
  const pool = DATA.questions.filter(q=>q.era===0 && q.rewardProfile!=='exploration');
  for(let day=1;day<=6;day++)at(`2026-10-${String(day).padStart(2,'0')}`,()=>{
    for(const q of pool) assert.equal(E.answerQuestion(nation,{questionId:q.id,choice:q.answer},DATA).ok,true);
  });
  for(const resource of Object.keys(nation.resources))nation.resources[resource]=100000;
  return nation;
}
test('84 immutable era cosmetics have no effects and no new currency',()=>{
  assert.equal(COSMETIC_ITEMS.length,84);
  assert.equal(new Set(COSMETIC_ITEMS.map(item=>item.id)).size,84);
  for(const item of COSMETIC_ITEMS){assert.deepEqual(item.effects,{});assert.equal(Object.isFrozen(item),true);assert.equal(Object.isFrozen(item.cost),true);assert.ok(Object.keys(item.cost).every(key=>['wood','grain',DATA.eras[item.era].currency].includes(key)));}
});
test('the original 24 shop contracts remain byte-identical while new era silhouettes accumulate',()=>{
  // This digest is the shipped v10.1 catalog, including IDs, names, prices,
  // requirements and descriptions. Existing purchases must retain that contract.
  assert.equal(createHash('sha256').update(JSON.stringify(COSMETIC_ITEMS.slice(0,24))).digest('hex'),'1576dfda8322035b97ed78ef9b0d61aa31f85871ee97d560acc9439910556e26');
  assert.deepEqual(Array.from({length:8},(_,era)=>COSMETIC_ITEMS.filter(item=>item.era===era&&item.slot==='outfit').length),[2,3,4,5,6,7,8,9]);
  const expected=[7,15,24,34,45,57,70,84];
  for(let era=0;era<8;era++){
    const n=E.createNation({nickname:'가상',nationName:'시대별 옷장',startEra:era},DATA);
    assert.equal(COSMETIC_ITEMS.filter(item=>shopItemStatus(n,item.id,DATA).eraUnlocked).length,expected[era]);
    for(const item of COSMETIC_ITEMS.filter(item=>item.id!==`e${item.era}-${item.slot}`)){
      const original=COSMETIC_ITEMS.find(old=>old.id===`e${item.era}-${item.slot}`);
      assert.deepEqual(item.requirements,original.requirements);assert.deepEqual(item.effects,{});
      for(const [key,cost]of Object.entries(original.cost))assert.ok(item.cost[key]>=cost,'new designs must not bypass the saved high-price budget');
    }
  }
});
test('legacy migration is additive, credits only proven study days and never mutates the original',()=>{
  const old=ready(),fields=['cosmeticVersion','cosmetics','cosmeticStudy'];for(const key of fields)delete old[key];
  const original=structuredClone(old),migrated=E.normalizeNation(old,DATA);
  assert.deepEqual(old,original);
  for(const [key,value]of Object.entries(original))assert.deepEqual(migrated[key],value,key);
  assert.equal(migrated.cosmeticStudy.days.length,1,'latest per-question reward dates prove one day only');
  assert.deepEqual(getCosmetics(migrated),{owned:[],equipped:{outfit:null,accessory:null,pet:null}});
  for(const key of fields){const corrupt=structuredClone(migrated);delete corrupt[key];assert.equal(E.validateNation(corrupt,DATA).ok,false,key);}
});
test('study requires 3 different rewarded correct answers per cumulative KST day; gifts and repeats do not qualify',()=>{
  const n=E.createNation({nickname:'가상',nationName:'꾸준한 공부'},DATA),pool=DATA.questions.filter(q=>q.era===0);
  for(const resource of Object.keys(n.resources))n.resources[resource]=100000;
  at('2026-10-01',()=>{
    for(let i=0;i<15;i++)E.answerQuestion(n,{questionId:pool[0].id,choice:pool[0].answer},DATA);
    assert.equal(getCosmeticStudyProgress(n,DATA).days,0);
    E.answerQuestion(n,{questionId:pool[1].id,choice:(pool[1].answer+1)%4},DATA);
    assert.equal(getCosmeticStudyProgress(n,DATA).todayQuestions,1);
    for(const q of pool.slice(1,12))E.answerQuestion(n,{questionId:q.id,choice:q.answer},DATA);
    assert.equal(getCosmeticStudyProgress(n,DATA).days,1);
    assert.equal(E.buyCosmetic(n,{itemId:'e0-accessory'},DATA).ok,false);
  });
  for(const day of ['2026-10-04','2026-10-10'])at(day,()=>{for(const q of pool.slice(0,3))E.answerQuestion(n,{questionId:q.id,choice:q.answer},DATA);});
  assert.equal(getCosmeticStudyProgress(n,DATA).days,3,'gaps never reset cumulative study');
  assert.equal(shopItemStatus(n,'e0-accessory',DATA).canBuy,true);
});
test('buying charges the authoritative price once, rejects future eras and insufficient balances atomically',()=>{
  const n=ready(0),before=structuredClone(n);
  assert.equal(E.buyCosmetic(n,{itemId:'e1-outfit',cost:{wood:0}},DATA).ok,false);assert.deepEqual(n,before);
  const item=COSMETIC_ITEMS.find(item=>item.id==='e0-outfit');
  const bought=E.buyCosmetic(n,{itemId:item.id,cost:{wood:0},effects:{build:99}},DATA);assert.equal(bought.ok,true);assert.deepEqual(bought.cost,item.cost);
  for(const [key,value]of Object.entries(item.cost))assert.equal(n.resources[key],before.resources[key]-value);
  const after=structuredClone(n);assert.equal(E.buyCosmetic(n,{itemId:item.id},DATA).ok,false);assert.deepEqual(n,after);
  n.resources.wood=0;const poor=structuredClone(n);assert.equal(E.buyCosmetic(n,{itemId:'e0-pet'},DATA).ok,false);assert.deepEqual(n,poor);
});
test('cosmetics require purchase, preserve free customization and treasure equipment, and change no ability or score',()=>{
  const n=ready(),skills=E.getAvatarProfile(n,DATA).skills,score=E.getScore(n,DATA),free=structuredClone(n.avatar);
  assert.equal(E.equipCosmetic(n,{itemId:'e0-outfit',slot:'outfit'},DATA).ok,false);
  for(const slot of ['outfit','accessory','pet']){const id=`e0-${slot}`;assert.equal(E.buyCosmetic(n,{itemId:id},DATA).ok,true);assert.equal(E.equipCosmetic(n,{itemId:id,slot},DATA).ok,true);}
  assert.deepEqual(n.avatar,free);assert.deepEqual(E.getAvatarProfile(n,DATA).skills,skills);assert.deepEqual(E.getScore(n,DATA),score);
  assert.equal(E.equipCosmetic(n,{itemId:'e0-outfit',slot:'pet'},DATA).ok,false);
  assert.equal(E.customizeAvatar(n,{skin:'cocoa',outfitEra:3},DATA).ok,true);
  assert.deepEqual(getCosmetics(n).equipped,{outfit:'e0-outfit',accessory:'e0-accessory',pet:'e0-pet'});
  for(const slot of ['outfit','accessory','pet'])assert.equal(E.equipCosmetic(n,{itemId:null,slot},DATA).ok,true);
  assert.equal(n.avatar.outfitEra,3);assert.equal(n.avatar.skin,'cocoa');assert.equal(E.validateNation(n,DATA).ok,true);
});
test('forged unknown, duplicated, mismatched and erased shop books are invalid',()=>{
  const original=ready();
  for(const edit of [n=>n.cosmetics.owned.push('bad'),n=>n.cosmetics.owned.push('e0-pet','e0-pet'),n=>n.cosmetics.equipped.pet='e0-pet',n=>n.cosmetics.equipped.pet=undefined,n=>n.cosmeticStudy.days.push(n.cosmeticStudy.days[0]),n=>n.cosmeticStudy.today.questionIds.push('bad'),n=>n.cosmeticVersion=2]){const n=structuredClone(original);edit(n);assert.equal(E.validateNation(n,DATA).ok,false);}
});
test('expanded wardrobes survive reload and preserve independent outfit, accessory and pet slots',()=>{
  const n=ready(),before=structuredClone(n),skills=E.getAvatarProfile(n,DATA).skills;
  const totals={};for(const item of COSMETIC_ITEMS){for(const[key,cost]of Object.entries(item.cost))totals[key]=(totals[key]||0)+cost;assert.equal(E.buyCosmetic(n,{itemId:item.id},DATA).ok,true,item.id);}
  assert.equal(n.cosmetics.owned.length,84);assert.equal(E.validateNation(n,DATA).ok,true);
  for(const [key,total]of Object.entries(totals))assert.equal(n.resources[key],before.resources[key]-total);
  const selected={outfit:'e7-outfit-modern-school-dress',accessory:'e4-accessory-lotus-brooch',pet:'e0-pet-brown-rabbit'};
  for(const [slot,itemId]of Object.entries(selected))assert.equal(E.equipCosmetic(n,{slot,itemId},DATA).ok,true);
  assert.deepEqual(n.cosmetics.equipped,selected);assert.deepEqual(E.getAvatarProfile(n,DATA).skills,skills);
  const restored=E.normalizeNation(JSON.parse(JSON.stringify(n)),DATA);assert.deepEqual(restored,n);
  assert.deepEqual(restored.cosmetics.owned,before.cosmetics.owned.concat(COSMETIC_ITEMS.map(item=>item.id)));
  assert.equal(E.equipCosmetic(n,{slot:'outfit',itemId:null},DATA).ok,true);
  assert.equal(n.cosmetics.equipped.outfit,null);assert.equal(n.cosmetics.equipped.accessory,selected.accessory);assert.equal(n.cosmetics.equipped.pet,selected.pet);
  assert.deepEqual(n.mastered,before.mastered);assert.deepEqual(n.cosmeticStudy,before.cosmeticStudy);assert.equal(n.xp,before.xp);
});
