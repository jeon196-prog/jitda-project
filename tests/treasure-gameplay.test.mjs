import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {getTreasureEffect,getTreasureBonuses} from '../public/game/treasure-effects.mjs';

const fresh = (era = 7, data = DATA) => E.createNation({nickname:'보물 탐험가',nationName:'이어 가는 정원',startEra:era},data);
const own = (state, ...ids) => ids.forEach(id => {
  if (!state.treasures.some(item => item.id === id)) state.treasures.push({id,foundAt:state.createdAt});
});
const clone = value => structuredClone(value);
const answer = (state, question, data = DATA) => E.answerQuestion(state,{questionId:question.id,choice:question.answer},data);
const withClock = (iso, work) => {
  const realNow = Date.now;
  Date.now = () => Date.parse(iso);
  try { return work(); } finally { Date.now = realNow; }
};
const makeExpert = state => {
  for (const question of DATA.questions.slice(0,64)) assert.equal(answer(state,question).ok,true);
  assert.equal(E.getAvatarProfile(state,DATA).level,17);
};
const displayKind = (state, kind, count = 3) => {
  const selected = DATA.treasures.filter(item => getTreasureEffect(item).display.kind === kind)
    .sort((a,b) => getTreasureEffect(b).display.amount - getTreasureEffect(a).display.amount).slice(0,count);
  assert.equal(selected.length,count,`real catalog needs ${count} ${kind} objects`);
  own(state,...selected.map(item => item.id));
  state.exhibits = Array.from({length:3},(_,index) => selected[index]?.id || null);
  return selected;
};

test('an existing saved sword and exhibition gain effects without migrating or mutating the nation', () => {
  const state = fresh(0), emptyScore = E.getScore(state,DATA);
  own(state,'treasure-bipa','treasure-misongri','treasure-stone-knife');
  state.avatar.equipment.hand = 'treasure-bipa';
  state.exhibits = ['treasure-bipa','treasure-misongri','treasure-stone-knife'];
  const saved = JSON.stringify(state), resources = clone(state.resources);
  const profile = E.getAvatarProfile(state,DATA), score = E.getScore(state,DATA);
  assert.equal(profile.baseSkills.build,3);
  assert.equal(profile.equipmentSkills.build,3);
  assert.equal(profile.effectiveEquipmentSkills.build,3);
  assert.equal(profile.skills.build,6);
  assert.equal(profile.level,1);
  assert.equal(score.exhibitCulture,21,'epic 9 + rare 7 + common 5');
  assert.equal(score.design,emptyScore.design + 21);
  assert.equal(score.growth,emptyScore.growth);
  assert.deepEqual(E.normalizeNation(JSON.parse(saved)),state);
  assert.equal(JSON.stringify(state),saved,'derived power must not add saved fields');
  assert.deepEqual(state.resources,resources);
  assert.equal(state.xp,0);
  assert.equal(E.validateNation(state,DATA).ok,true);
});

test('equipped abilities affect the avatar only, respect the skill cap, and do not depend on clothing era', () => {
  const state = fresh();
  makeExpert(state);
  const crew = E.getCharacterSkills(state,'crew',DATA), npc = E.getCharacterSkills(state,state.characters[0].id,DATA);
  own(state,'treasure-hunminjeongeum','treasure-baekje-ornament');
  assert.equal(E.equipTreasure(state,{treasureId:'treasure-hunminjeongeum',slot:'hand'},DATA).ok,true);
  assert.equal(E.equipTreasure(state,{treasureId:'treasure-baekje-ornament',slot:'head'},DATA).ok,true);
  const profile = E.getAvatarProfile(state,DATA);
  assert.equal(profile.baseSkills.research,7);
  assert.equal(profile.equipmentSkills.research,7);
  assert.equal(profile.effectiveEquipmentSkills.research,3);
  assert.equal(profile.skills.research,10);
  assert.equal(profile.skills.culture,10);
  assert.deepEqual(E.getCharacterSkills(state,'crew',DATA),crew);
  assert.deepEqual(E.getCharacterSkills(state,state.characters[0].id,DATA),npc);
  assert.deepEqual(E.getCharacterSkills(state,'avatar',DATA),profile.skills);
  assert.equal(E.customizeAvatar(state,{outfitEra:0},DATA).ok,true);
  assert.deepEqual(E.getAvatarProfile(state,DATA).skills,profile.skills,'an old costume never weakens newer gear');
  assert.equal(E.equipTreasure(state,{treasureId:null,slot:'hand'},DATA).ok,true);
  assert.equal(E.getAvatarProfile(state,DATA).skills.research,7);
  assert.equal(E.getAvatarProfile(state,DATA).skills.culture,10);
});

test('construction display discounts charge and refund actual rounded costs, with a combined 35 percent ceiling', () => {
  const state = fresh(); makeExpert(state);
  own(state,'treasure-bipa'); state.avatar.equipment.hand = 'treasure-bipa';
  displayKind(state,'construction');
  Object.keys(state.resources).forEach(key => { state.resources[key] = 2000; });
  const quote = E.getBuildingCost(state,'hut',DATA,'avatar');
  assert.equal(quote.characterDiscountPercent,25);
  assert.equal(quote.treasureRequestedDiscountPercent,12);
  assert.equal(quote.treasureDiscountPercent,10);
  assert.equal(quote.discountPercent,35);
  assert.deepEqual(quote.cost,{wood:12,grain:6});
  assert.equal(E.getBuildingCost(state,'farm',DATA,'avatar').treasureDiscountPercent,0,'construction benefits only construction buildings');
  const before = clone(state.resources);
  const built = E.build(state,{buildingId:'hut',x:0,y:0,characterId:'avatar',cost:{wood:0}},DATA);
  assert.equal(built.ok,true,built.message);
  assert.deepEqual(built.building.paidCost,{wood:12,grain:6});
  assert.equal(state.resources.wood,before.wood - 12);
  assert.equal(state.resources.grain,before.grain - 6);
  const upgraded = E.upgradeBuilding(state,{uid:built.building.uid,characterId:'avatar'},DATA);
  assert.equal(upgraded.ok,true,upgraded.message);
  assert.deepEqual(upgraded.cost,{wood:18,grain:8});
  assert.deepEqual(upgraded.building.paidCost,{wood:30,grain:14});
  state.exhibits = [null,null,null]; state.avatar.equipment.hand = null;
  const refund = E.removeBuilding(state,{uid:built.building.uid},DATA);
  assert.deepEqual(refund.refund,{wood:22,grain:10},'removing discounts later cannot inflate the paid-cost refund');
  assert.equal(state.resources.wood,before.wood - 8);
  assert.equal(state.resources.grain,before.grain - 4);
  assert.ok(E.getBuildingCost(state,'path',DATA,'avatar').cost.wood >= 1,'tiny building costs remain positive');
});

test('culture displays lower only culture-building costs and change design rather than history growth', () => {
  const state = fresh(), before = E.getScore(state,DATA);
  displayKind(state,'culture');
  const cultureBuilding = DATA.buildings.find(item => item.ability === 'culture');
  const quote = E.getBuildingCost(state,cultureBuilding.id,DATA,'crew');
  assert.equal(quote.characterDiscountPercent,7.5);
  assert.equal(quote.treasureDiscountPercent,12);
  assert.equal(quote.discountPercent,19.5);
  assert.equal(E.getBuildingCost(state,'hut',DATA,'crew').treasureDiscountPercent,0);
  assert.equal(E.getScore(state,DATA).growth,before.growth);
  assert.ok(E.getScore(state,DATA).design > before.design);
});

test('harvest bonuses require an eligible correct answer and cannot be farmed by retries or display changes', () => {
  withClock('2026-10-20T03:00:00Z',() => {
    const state = fresh(0), control = fresh(0), question = DATA.questions.find(item => item.era === 0);
    own(state,'treasure-stone-knife','treasure-misongri');
    state.exhibits = ['treasure-stone-knife','treasure-misongri',null];
    const basic = answer(control,question), rewarded = answer(state,question);
    assert.deepEqual(rewarded.treasureReward,{grain:3});
    assert.equal(rewarded.reward.grain,basic.reward.grain + 3);
    assert.equal(rewarded.reward.wood,basic.reward.wood);
    for (const key of ['xp','summon','excavation']) assert.equal(rewarded.reward[key],basic.reward[key]);
    const resources = clone(state.resources), xp = state.xp;
    const sameDay = answer(state,question);
    assert.deepEqual(sameDay.reward,{});
    assert.deepEqual(sameDay.treasureReward,{});
    assert.equal(E.exhibit(state,{treasureId:'treasure-misongri',slot:2},DATA).ok,true);
    assert.deepEqual(answer(state,question).treasureReward,{});
    const other = DATA.questions.find(item => item.era === 0 && item.id !== question.id);
    const wrong = E.answerQuestion(state,{questionId:other.id,choice:(other.answer + 1) % other.choices.length,treasureReward:{grain:999}},DATA);
    assert.equal(wrong.correct,false); assert.deepEqual(wrong.treasureReward,{});
    assert.deepEqual(state.resources,resources); assert.equal(state.xp,xp);
    withClock('2026-10-21T03:00:00Z',() => {
      const review = answer(state,question);
      assert.equal(review.rewardType,'review');
      assert.deepEqual(review.treasureReward,{grain:3});
      assert.equal(review.reward.xp,0);
      assert.equal(state.xp,xp);
      assert.deepEqual(answer(state,question).treasureReward,{});
    });
  });
});

test('learning displays reward the question era material, never future materials, XP, or extra draw currency', () => {
  const state = fresh();
  own(state,'treasure-hunminjeongeum','treasure-stone-knife');
  state.exhibits = ['treasure-hunminjeongeum','treasure-stone-knife',null];
  const question = DATA.questions.find(item => item.era === 1);
  const result = answer(state,question);
  assert.deepEqual(result.treasureReward,{grain:4,stone:7});
  assert.equal(result.reward.stone,15);
  assert.equal(result.reward.energy,undefined);
  assert.equal(result.reward.xp,20);
  assert.equal(result.reward.summon,1);
  assert.equal(result.reward.excavation,1);
  assert.equal(state.mastered.length,1);
});

test('harvest and learning bonuses for the same material merge before their owner-era ceiling', () => {
  const data = {...DATA,eras:DATA.eras.map(era => era.id === 0 ? {...era,currency:'grain'} : era)};
  const state = fresh(7,data);
  own(state,'treasure-hunminjeongeum','treasure-stone-knife','treasure-misongri');
  state.exhibits = ['treasure-hunminjeongeum','treasure-stone-knife','treasure-misongri'];
  const result = answer(state,data.questions.find(item => item.era === 0),data);
  assert.deepEqual(result.treasureReward,{grain:7});
  assert.equal(result.reward.grain,27,'20 ordinary grain plus seven total bonus grain in the final era');
});

test('trade exhibits improve merchant receipts while keeping five daily lossy exchanges and ignoring caller bonuses', () => {
  withClock('2026-10-20T03:00:00Z',() => {
    const state = fresh(); displayKind(state,'trade');
    state.resources.wood = 200; state.resources.grain = 200;
    const listing = E.getMerchantOffers(state,DATA);
    assert.equal(listing.baseReceive,12); assert.equal(listing.treasureBonus,5);
    assert.deepEqual(listing.offers.find(offer => offer.id === 'wood-grain').receive,{grain:17});
    const sum = state.resources.wood + state.resources.grain, xp = state.xp, score = E.getScore(state,DATA);
    for (let turn = 0; turn < 5; turn++) {
      const result = E.tradeMerchant(state,{offerId:turn % 2 === 0 ? 'wood-grain' : 'grain-wood',receive:{grain:999},treasureBonus:999},DATA);
      assert.equal(result.ok,true,result.message);
      assert.equal(result.treasureBonus,5);
      assert.equal(Object.values(result.receive)[0],17);
      assert.equal(Object.values(result.give)[0],20);
    }
    assert.equal(state.resources.wood + state.resources.grain,sum - 15);
    assert.equal(state.merchantDaily.count,5);
    const saved = JSON.stringify(state);
    assert.equal(E.tradeMerchant(state,{offerId:'wood-grain'},DATA).ok,false);
    assert.equal(JSON.stringify(state),saved);
    assert.equal(state.xp,xp); assert.deepEqual(E.getScore(state,DATA),score);
  });
});

test('the same owned treasure may equip and exhibit; removing either effect preserves the other and the collection', () => {
  const state = fresh(0);
  own(state,'treasure-bipa');
  const resources = clone(state.resources);
  assert.equal(E.equipTreasure(state,{treasureId:'treasure-bipa',slot:'hand'},DATA).ok,true);
  assert.equal(E.exhibit(state,{treasureId:'treasure-bipa',slot:0},DATA).ok,true);
  assert.equal(E.getAvatarProfile(state,DATA).skills.build,6);
  assert.equal(getTreasureBonuses(state,DATA).exhibitCulture,9);
  assert.equal(E.exhibit(state,{treasureId:null,slot:0},DATA).ok,true);
  assert.equal(E.getAvatarProfile(state,DATA).skills.build,6);
  assert.equal(getTreasureBonuses(state,DATA).exhibitCulture,0);
  assert.equal(E.getProgress(state,DATA).canAdvance,false);
  assert.deepEqual(state.resources,resources);
  assert.equal(state.treasures.length,1);
  assert.equal(state.xp,0);
});
