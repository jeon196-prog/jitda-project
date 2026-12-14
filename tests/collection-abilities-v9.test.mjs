import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {getCharacterEffect,CHARACTER_EFFECT_CAPS} from '../public/game/character-effects.mjs';
import {getTreasureEffect,getTreasureEffectCaps,getTreasureBonuses} from '../public/game/treasure-effects.mjs';

const fresh = (era = 7) => E.createNation({nickname: '가상 탐험가', nationName: '발견하는 나라', startEra: era}, DATA);
const ownCharacter = (state, id, copies = 1) => {
  const old = state.characters.find(item => item.id === id);
  if (old) Object.assign(old, {copies, level: Math.min(5, 1 + Math.floor(copies / 3))});
  else state.characters.push({id, copies, level: Math.min(5, 1 + Math.floor(copies / 3))});
};
const ownTreasure = (state, id) => { if (!state.treasures.some(item => item.id === id)) state.treasures.push({id, foundAt: state.createdAt}); };
const question = (era = 0, index = 0) => DATA.questions.filter(item => item.era === era)[index];
const answer = (state, q) => E.answerQuestion(state, {questionId: q.id, choice: q.answer}, DATA);
const readyToAdvance = state => {
  for (const q of DATA.questions.filter(item => item.era === state.era).slice(0, E.getProgress(state, DATA).required)) answer(state, q);
  for (const item of DATA.buildings.filter(item => item.era === state.era && item.requirement <= 3)) {
    if (E.getProgress(state, DATA).eraBuildingCount >= E.getProgress(state, DATA).requiredBuildings) break;
    if (state.buildings.some(owned => owned.id === item.id)) continue;
    const result = E.build(state, {buildingId: item.id, x: state.buildings.length, y: 0, characterId: 'crew'}, DATA);
    assert.equal(result.ok, true, result.message);
  }
  for (let i = 0; i < E.getProgress(state, DATA).requiredTreasures; i++) assert.equal(E.excavate(state, {}, DATA, {random: () => 0}).ok, true);
};

test('all 48 authored identities have distinct source-connected specialties without changing the catalog or saved skills', () => {
  const state = fresh(), before = JSON.stringify(DATA);
  for (const person of DATA.characters) ownCharacter(state, person.id, 12);
  const original = JSON.stringify(state);
  const titles = new Set(), focuses = new Set();
  assert.equal(DATA.characters.length, 48);
  for (const person of DATA.characters) {
    const effect = getCharacterEffect(state, person.id, DATA);
    assert.equal(effect.id, person.id);
    assert.equal(effect.owned, true);
    assert.match(effect.connection, /착안|떠올렸/);
    assert.ok(effect.description.length > 10);
    assert.ok(effect.buildingIds.length > 0);
    for (const id of effect.buildingIds) assert.ok(DATA.buildings.some(item => item.id === id));
    for (const [key, max] of Object.entries(CHARACTER_EFFECT_CAPS)) assert.ok(effect[key] <= max && effect[key] >= 0);
    assert.deepEqual(E.getCharacterSkills(state, person.id, DATA), effect.skills);
    titles.add(effect.title); focuses.add(effect.focus);
  }
  assert.equal(titles.size, 48);
  assert.equal(focuses.size, 5);
  assert.equal(JSON.stringify(DATA), before);
  assert.equal(JSON.stringify(state), original);
});

test('undiscovered, future, avatar and crew identities grant no character specialty or authored description', () => {
  const state = fresh(0);
  for (const id of ['sejong', 'wiman', 'avatar', 'crew', 'constructor', null]) {
    const effect = getCharacterEffect(state, id, DATA);
    assert.equal(effect.owned, false);
    assert.equal(effect.id, null);
    assert.equal(effect.description, '');
    assert.equal(effect.buildDiscountPercent, 0);
  }
  ownCharacter(state, 'sejong');
  assert.equal(getCharacterEffect(state, 'sejong', DATA).owned, false);
});

test('a selected historical specialist reduces only its authored buildings, within the same combined 35% limit', () => {
  const state = fresh();
  ownCharacter(state, 'jeongyakyong');
  const expert = E.getBuildingCost(state, 'hwaseong', DATA, 'jeongyakyong');
  const other = E.getBuildingCost(state, 'hut', DATA, 'jeongyakyong');
  assert.ok(expert.specialtyDiscountPercent > 0);
  assert.equal(other.specialtyDiscountPercent, 0);
  assert.ok(expert.discountPercent > expert.characterBaseDiscountPercent);
  ownCharacter(state, 'gwanggaeto', 12);
  for (const item of DATA.treasures.filter(item => getTreasureEffect(item).display.kind === 'construction').slice(0, 3)) ownTreasure(state, item.id);
  state.exhibits = state.treasures.map(item => item.id).slice(0, 3);
  state.development.levels.technology = 3;
  const capped = E.getBuildingCost(state, 'hwaseong', DATA, 'gwanggaeto');
  assert.equal(capped.discountPercent, 35);
  assert.ok(capped.treasureDiscountPercent >= 0 && capped.developmentDiscountPercent >= 0);
  assert.equal(Math.round((capped.characterDiscountPercent + capped.treasureDiscountPercent + capped.developmentDiscountPercent) * 10), 350);
});

test('farm and research roles affect only already-eligible question rewards and changing roles cannot re-award a question', () => {
  const state = fresh();
  ownCharacter(state, 'munikjeom'); ownCharacter(state, 'sejong');
  state.activeCharacterId = 'munikjeom';
  const farm = answer(state, question(3));
  assert.deepEqual(farm.characterReward, {grain: 2});
  state.activeCharacterId = 'sejong';
  const resources = {...state.resources};
  const replay = answer(state, question(3));
  assert.equal(replay.rewardType, 'none');
  assert.deepEqual(replay.characterReward, {});
  assert.deepEqual(state.resources, resources);
  const research = answer(state, question(3, 1));
  assert.deepEqual(research.characterReward, {celadon: 2});
  const q = question(3, 2);
  const wrong = E.answerQuestion(state, {questionId: q.id, choice: (q.answer + 1) % q.choices.length}, DATA);
  assert.deepEqual(wrong.characterReward, {});
});

test('trade and cultural identities apply only when selected and remain bounded without earning history points', () => {
  const state = fresh(); ownCharacter(state, 'jangbogo'); ownCharacter(state, 'kimgu');
  state.activeCharacterId = 'jangbogo';
  for (const treasure of DATA.treasures.filter(item => getTreasureEffect(item).display.kind === 'trade').slice(0, 3)) ownTreasure(state, treasure.id);
  state.exhibits = state.treasures.map(item => item.id);
  const trade = E.getMerchantOffers(state, DATA);
  assert.equal(trade.characterBonus, 2);
  assert.ok(trade.offers.every(item => Object.values(item.receive)[0] < Object.values(item.give)[0]));
  const old = E.getScore(state, DATA);
  state.activeCharacterId = 'kimgu';
  const score = E.getScore(state, DATA);
  assert.equal(score.growth, old.growth);
  assert.equal(score.culture - old.culture, getCharacterEffect(state, 'kimgu', DATA).cultureScore);
  assert.equal(E.getMerchantOffers(state, DATA).characterBonus, 0);
});

test('current-era draws reject submitted past or future eras without cost and never discard previous discoveries', () => {
  const state = fresh(5); state.resources.summon = 100; state.resources.excavation = 100;
  ownCharacter(state, 'wiman'); ownTreasure(state, 'treasure-bipa');
  const oldPeople = structuredClone(state.characters), oldTreasures = structuredClone(state.treasures);
  for (const era of [0, 4, 6, 7, '5', -1]) {
    const saved = JSON.stringify(state);
    assert.equal(E.summon(state, DATA, {era, random: () => 0}).ok, false);
    assert.equal(E.excavate(state, {era}, DATA, {random: () => 0}).ok, false);
    assert.equal(E.getTreasureProgress(state, DATA, {era}).canExcavate, false);
    assert.equal(JSON.stringify(state), saved);
  }
  for (let i = 0; i < 15; i++) assert.equal(E.summon(state, DATA, {random: () => (i % 10) / 10}).character.era, 5);
  assert.equal(E.excavate(state, {}, DATA, {random: () => 0}).treasure.era, 5);
  for (const old of oldPeople) assert.deepEqual(state.characters.find(item => item.id === old.id), old);
  for (const old of oldTreasures) assert.deepEqual(state.treasures.find(item => item.id === old.id), old);
});

test('departure warning contains aggregate counts and requires exact current confirmation but never forces complete collecting', () => {
  const state = fresh(0); readyToAdvance(state);
  const info = E.getEraDepartureInfo(state, DATA), saved = JSON.stringify(state);
  assert.equal(info.characters.remaining, DATA.characters.filter(item => item.era === 0).length - 1);
  assert.equal(info.treasures.remaining, 3);
  assert.equal(info.requiresConfirmation, true);
  assert.match(info.message, /넘어가면.*뽑을 수 없습니다/);
  assert.equal(JSON.stringify(info).includes('wiman'), false);
  for (const confirmation of [undefined, true, {}, {...info.confirmation, era: 1}, {...info.confirmation, missingCharacters: 0}]) {
    assert.equal(E.advanceEra(state, DATA, {confirmation}).code, 'ERA_DEPARTURE_CONFIRMATION_REQUIRED');
    assert.equal(JSON.stringify(state), saved);
  }
  assert.equal(E.advanceEra(state, DATA, {confirmation: info.confirmation}).ok, true);
  assert.equal(state.era, 1);
  assert.equal(state.treasures.length, 2);
  assert.equal(state.characters.length, 1);
  assert.equal(E.validateNation(state, DATA).ok, true);
  assert.equal(E.excavate(state, {era: 0}, DATA).ok, false);
});

test('old artifacts grow with the owner, caps increase only at fixed era steps and saved resources and identities stay intact', () => {
  const state = fresh(0); ownTreasure(state, 'treasure-stone-knife');
  state.exhibits[0] = 'treasure-stone-knife';
  const artifact = DATA.treasures.find(item => item.id === 'treasure-stone-knife');
  const initial = getTreasureEffect(artifact, state), resources = {...state.resources}, treasures = structuredClone(state.treasures);
  state.era = 7;
  const later = getTreasureEffect(artifact, state);
  assert.equal(later.growthPower, 3);
  assert.equal(later.power, initial.power + 3);
  assert.equal(getTreasureBonuses(state, DATA).grainBonus, later.display.amount);
  assert.deepEqual(Array.from({length: 8}, (_, era) => getTreasureEffectCaps(era).grainBonus), [4, 4, 5, 5, 6, 6, 7, 7]);
  assert.deepEqual(state.resources, resources);
  assert.deepEqual(state.treasures, treasures);
});

test('old nations normalize additively without rewriting resources, era, quizzes, collection, placement or scenario progress', () => {
  const state = fresh(5); answer(state, question(0)); ownCharacter(state, 'wiman'); ownTreasure(state, 'treasure-bipa');
  delete state.development; delete state.production;
  state.customPreserved = {key: ['history']};
  const original = JSON.stringify(state), normalized = E.normalizeNation(state);
  for (const key of ['resources', 'era', 'mastered', 'attempts', 'characters', 'treasures', 'buildings', 'avatar', 'exhibits', 'scenarioProgress', 'scenarioRewards', 'customPreserved']) assert.deepEqual(normalized[key], state[key], key);
  assert.equal(JSON.stringify(state), original);
  assert.equal(normalized.production.order, null);
  assert.equal(E.validateNation(normalized, DATA).ok, true);
});

test('walking selections are independent of working abilities, save at most six owned people and accept an empty party', () => {
  const state = fresh();
  for (const person of DATA.characters.slice(0, 8)) ownCharacter(state, person.id);
  const resources = {...state.resources}, active = state.activeCharacterId;
  const selected = DATA.characters.slice(1, 7).map(item => item.id);
  assert.equal(E.setVillageCharacters(state, {characterIds: selected}, DATA).ok, true);
  assert.deepEqual(state.villageCharacterIds, selected);
  assert.equal(state.activeCharacterId, active);
  assert.deepEqual(state.resources, resources);
  assert.equal(E.setVillageCharacters(state, {characterIds: []}, DATA).ok, true);
  assert.deepEqual(state.villageCharacterIds, []);
  for (const characterIds of [null, 'jun', ['crew'], ['avatar'], ['unowned'], ['jun', 'jun'], DATA.characters.slice(0, 7).map(item => item.id)]) {
    const before = JSON.stringify(state);
    assert.equal(E.setVillageCharacters(state, {characterIds}, DATA).ok, false);
    assert.equal(JSON.stringify(state), before);
  }
  assert.deepEqual(JSON.parse(JSON.stringify(state)).villageCharacterIds, []);
});

test('old saved walking parties begin quietly with the active owned person or one first person and never reset damaged new fields', () => {
  const state = fresh(); ownCharacter(state, 'sejong'); state.activeCharacterId = 'sejong';
  delete state.villageCharactersVersion; delete state.villageCharacterIds;
  const before = JSON.stringify(state), normalized = E.normalizeNation(state);
  assert.deepEqual(normalized.villageCharacterIds, ['sejong']);
  assert.equal(normalized.villageCharactersVersion, 1);
  assert.equal(JSON.stringify(state), before);
  for (const id of ['avatar', null]) {
    const copy = structuredClone(state); copy.activeCharacterId = id;
    assert.deepEqual(E.normalizeNation(copy).villageCharacterIds, [copy.characters[0].id]);
  }
  for (const edit of [copy => {delete copy.villageCharacterIds;}, copy => {copy.villageCharacterIds = ['sejong', 'sejong'];}, copy => {copy.villageCharacterIds = ['not-owned'];}, copy => {copy.villageCharactersVersion = 2;}]) {
    const copy = structuredClone(normalized); edit(copy);
    assert.equal(E.validateNation(copy, DATA).ok, false);
  }
});

test('treasure-inspired architecture needs the real saved discovery and keeps ordinary placement, cost and unique-building rules', () => {
  const architecture = {id: 'test-pagoda-replica', name: '보물 건축물 시제품', era: 4, kind: 'pagoda-replica', ability: 'build', requirement: 3, culture: 8, cost: {stone: 40, wood: 24, coin: 16}, unique: true, requiredTreasureId: 'treasure-gyeongcheonsa'};
  const data = {...DATA, buildings: [...DATA.buildings, architecture]};
  const state = fresh(); Object.keys(state.resources).forEach(key => {state.resources[key] = 1000;});
  const before = JSON.stringify(state);
  assert.equal(E.getBuildingCost(state, architecture.id, data, 'crew').lockedByTreasure, true);
  assert.equal(E.build(state, {buildingId: architecture.id, x: 0, y: 0, requiredTreasureId: null}, data).ok, false);
  assert.equal(JSON.stringify(state), before);
  ownTreasure(state, 'treasure-gyeongcheonsa');
  const quote = E.getBuildingCost(state, architecture.id, data, 'crew');
  const built = E.build(state, {buildingId: architecture.id, x: 0, y: 0, characterId: 'crew'}, data);
  assert.equal(built.ok, true, built.message);
  assert.deepEqual(built.building.paidCost, quote.cost);
  assert.equal(E.build(state, {buildingId: architecture.id, x: 1, y: 0}, data).ok, false);
  assert.equal(E.moveBuilding(state, {uid: built.building.uid, x: 2, y: 0}, data).ok, true);
  ownCharacter(state, 'gwanggaeto');
  assert.equal(E.upgradeBuilding(state, {uid: built.building.uid, characterId: 'gwanggaeto'}, data).ok, true);
  const removed = E.removeBuilding(state, {uid: built.building.uid}, data);
  assert.equal(removed.ok, true);
  assert.equal(state.treasures.some(item => item.id === 'treasure-gyeongcheonsa'), true);
});
