import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/game/civ-engine.mjs';
import REAL_DATA from '../lib/game-data.mjs';
// Keep the original192-question economy/progression contract under test.
const STANDARD_DATA={...REAL_DATA,questions:REAL_DATA.questions.filter(q=>(q.learningTrack||'basic')==='basic'&&Number(q.id.split('q')[1])<=24)};

const currencies = ['wood', 'stone', 'metal', 'celadon', 'coin', 'paper', 'energy', 'energy'];
const source = { label: '테스트 자료', url: 'https://example.test/history' };
const DATA = {
  eras: currencies.map((currency, id) => ({ id, name: `시대 ${id}`, currency, requiredCorrect: 6 })),
  resources: Object.fromEntries(['wood', 'grain', 'stone', 'metal', 'celadon', 'coin', 'paper', 'energy', 'summon'].map(id => [id, { name: id }])),
  questions: currencies.flatMap((_, era) => Array.from({ length: 8 }, (_, i) => ({ id: `q${era}-${i}`, era, prompt: `문제 ${i}`, choices: ['가', '나', '다', '라'], answer: i % 4, explanation: '사료를 읽으며 이해해 봅니다.', source }))),
  treasures: currencies.flatMap((_, era) => Array.from({ length: 3 }, (_, i) => ({ id: `treasure${era}-${i}`, name: `시대 ${era} 보물 ${i}`, era, equipSlot: ['hand', 'head', null][i], source }))),
  buildings: [
    { id: 'hut', name: '움집', era: 0, kind: 'home', cost: { wood: 20 }, culture: 1, ability: 'build', requirement: 1 },
    { id: 'farm', name: '밭', era: 0, kind: 'farm', cost: { wood: 18, grain: 10 }, culture: 2, ability: 'farm', requirement: 2 },
    { id: 'monument', name: '기념물', era: 0, kind: 'culture', cost: { wood: 30 }, culture: 8, ability: 'culture', requirement: 3, unique: true },
    { id: 'palace', name: '어려운 궁전', era: 0, kind: 'home', cost: { wood: 50 }, culture: 9, ability: 'build', requirement: 8 },
    ...currencies.slice(1).map((currency, i) => ({ id: `entry${i + 1}`, name: `${i + 1}시대 집`, era: i + 1, kind: `era${i + 1}`, cost: { wood: 12, [currency]: 10 }, culture: i + 2, ability: 'build', requirement: 3 }))
  ],
  characters: E.RARITIES.map((rarity, i) => ({ id: `person${i}`, name: `테스트 인물 ${i}`, era: 0, rarity, skills: { build: i === 3 ? 10 : 4, farm: 5, trade: 3, culture: 5, research: 5 }, bio: '테스트 전용 인물 데이터', source, status: 'legend' })).concat([{ id: 'future', name: '미래 인물', era: 5, rarity: 'common', skills: { build: 8, farm: 8, trade: 8, culture: 8, research: 8 }, bio: '', source, status: 'recorded' }])
};
const advanceConfirmed = (state, data) => E.advanceEra(state, data, {confirmation: E.getEraDepartureInfo(state, data).confirmation});
const fresh = () => E.createNation({ nickname: '햇반', nationName: '배움나라' }, DATA);
const snapshot = state => JSON.stringify(state);
const correct = (state, id) => E.answerQuestion(state, { questionId: id, choice: DATA.questions.find(q => q.id === id).answer }, DATA);
const answerEra = state => DATA.questions.filter(q => q.era === state.era).slice(0, 6).forEach(q => assert.equal(correct(state, q.id).ok, true));
const assertValid = state => assert.deepEqual(E.validateNation(state, DATA), { ok: true, errors: [] });
const freeTile = state => {
  const size = E.getGridSize(state);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!state.buildings.some(building => building.x === x && building.y === y)) return { x, y };
  throw new Error('No empty tile in test nation');
};
const prepareEra = (state, data = DATA) => {
  while (E.getProgress(state, data).eraBuildingCount < E.getProgress(state, data).requiredBuildings) {
    const candidates = data.buildings.filter(building => building.era === state.era && !state.buildings.some(owned => owned.id === building.id))
      .sort((a, b) => Object.values(a.cost).reduce((sum, amount) => sum + amount, 0) - Object.values(b.cost).reduce((sum, amount) => sum + amount, 0));
    let result;
    for (const candidate of candidates) {
      result = E.build(state, { buildingId: candidate.id, ...freeTile(state), characterId: null }, data);
      if (result.ok) break;
    }
    assert.equal(result?.ok, true, `era ${state.era} needs another distinct crew-buildable structure: ${result?.message}`);
  }
  while (E.getProgress(state, data).eraTreasureCount < E.getProgress(state, data).requiredTreasures) {
    const result = E.excavate(state, { era: state.era }, data, { random: () => 0 });
    assert.equal(result.ok, true, `era ${state.era}: ${result.message}`);
  }
};
const LONG_DATA = {
  ...DATA,
  eras: DATA.eras.map(era => ({ ...era, requiredCorrect: 18 })),
  questions: currencies.flatMap((_, era) => Array.from({ length: 24 }, (_, i) => ({ ...DATA.questions[era * 8 + i % 8], id: `long${era}-${i}`, era })))
};
const learnCount = (state, data, target) => {
  for (const question of data.questions.filter(item => item.era <= state.era && !state.mastered.includes(item.id)).slice(0, Math.max(0, target - state.mastered.length))) {
    const result = E.answerQuestion(state, { questionId: question.id, choice: question.answer }, data);
    assert.equal(result.rewardType, 'first', result.message);
  }
  assert.equal(state.mastered.length, target);
};
const withClock = (iso, work) => {
  const actualNow = Date.now;
  Date.now = () => Date.parse(iso);
  try { return work(); } finally { Date.now = actualNow; }
};

test('new nation has two correctly placed buildings, one real-pool character and serializable state', () => {
  const state = fresh();
  assert.equal(state.era, 0);
  assert.deepEqual(state.resources, { wood: 100, grain: 70, stone: 0, metal: 0, celadon: 0, coin: 0, paper: 0, energy: 0, summon: 6, excavation: 3 });
  assert.deepEqual(state.treasures, []);
  assert.deepEqual(state.exhibits, [null, null, null]);
  assert.deepEqual(state.buildings.map(b => [b.id, b.x, b.y]), [['hut', 4, 4], ['farm', 5, 4]]);
  assert.equal(state.characters[0].id, 'person0');
  assertValid(JSON.parse(snapshot(state)));
});

test('first correct answer rewards only once per Korean day and repeated same-day answers never farm resources or XP', () => {
  const state = fresh();
  const result = correct(state, 'q0-0');
  assert.deepEqual(result.reward, { wood: 22, grain: 12, summon: 1, excavation: 1, xp: 20 });
  assert.equal(result.firstCorrect, true);
  assert.equal(result.rewardType, 'first');
  assert.equal(state.resources.wood, 122);
  assert.equal(state.xp, 20);
  const resources = { ...state.resources };
  const repeat = correct(state, 'q0-0');
  assert.equal(repeat.firstCorrect, false);
  assert.equal(repeat.rewardType, 'none');
  assert.deepEqual(repeat.reward, {});
  assert.match(repeat.message, /추가 자원과 경험치는 없습니다/);
  assert.deepEqual(state.resources, resources);
  assert.equal(state.xp, 20);
  assert.deepEqual(state.attempts['q0-0'], { count: 2, wrong: 0, correct: 2, lastRewardDay: new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10) });
  assert.equal(state.mastered.length, 1);
  assertValid(state);
});

test('wrong answers record learning with explanation, no lost resources or negative score', () => {
  const state = fresh(), before = { ...state.resources }, score = E.getScore(state, DATA);
  const result = E.answerQuestion(state, { questionId: 'q0-0', choice: 1 }, DATA);
  assert.equal(result.ok, true);
  assert.equal(result.correct, false);
  assert.ok(result.explanation.length > 0);
  assert.deepEqual(result.source, source);
  assert.deepEqual(state.resources, before);
  assert.deepEqual(E.getScore(state, DATA), score);
  assert.deepEqual(state.attempts['q0-0'], { count: 1, wrong: 1, correct: 0 });
});

test('invalid or future questions fail atomically, including NaN, strings and out-of-range choices', () => {
  for (const action of [
    { questionId: 'q1-0', choice: 0 }, { questionId: 'missing', choice: 0 },
    { questionId: 'q0-0', choice: NaN }, { questionId: 'q0-0', choice: 9 },
    { questionId: 'q0-0', choice: '0' }, { questionId: 'q0-0', choice: -1 }
  ]) {
    const state = fresh(), before = snapshot(state);
    assert.equal(E.answerQuestion(state, action, DATA).ok, false);
    assert.equal(snapshot(state), before);
  }
});

test('era advancement requires distinct current-era buildings and treasures as well as the fixture quiz target', () => {
  const state = fresh();
  for (let i = 0; i < 8; i++) correct(state, 'q0-0');
  assert.equal(E.getProgress(state, DATA).eraCorrect, 1);
  assert.equal(advanceConfirmed(state, DATA).ok, false);
  answerEra(state);
  assert.equal(E.getProgress(state, DATA).required, 6);
  assert.equal(E.getProgress(state, DATA).requiredBuildings, 3);
  assert.equal(E.getProgress(state, DATA).requiredTreasures, 2);
  assert.equal(E.getProgress(state, DATA).eraBuildingCount, 2);
  assert.equal(advanceConfirmed(state, DATA).ok, false);
  assert.equal(E.build(state, { buildingId: 'hut', x: 1, y: 1 }, DATA).ok, true);
  assert.equal(E.getProgress(state, DATA).eraBuildingCount, 2, 'repeated houses are a single building type');
  assert.equal(E.build(state, { buildingId: 'monument', x: 2, y: 1 }, DATA).ok, true);
  assert.equal(E.getProgress(state, DATA).eraBuildingCount, 3);
  assert.equal(advanceConfirmed(state, DATA).ok, false, 'buildings cannot replace treasure discovery');
  assert.equal(E.excavate(state, {}, DATA, { random: () => 0 }).ok, true);
  assert.equal(E.getProgress(state, DATA).eraTreasureCount, 1);
  assert.equal(advanceConfirmed(state, DATA).ok, false);
  assert.equal(E.excavate(state, {}, DATA, { random: () => 0 }).ok, true);
  assert.equal(E.getProgress(state, DATA).canAdvance, true);
  const result = advanceConfirmed(state, DATA);
  assert.equal(result.ok, true);
  assert.equal(state.era, 1);
  assert.deepEqual(result.reward, { summon: 2, stone: 20 });
  assert.equal(E.getProgress(state, DATA).eraCorrect, 0);
  assert.equal(E.getProgress(state, DATA).hasEraBuilding, false);
  assert.equal(E.getProgress(state, DATA).requiredBuildings, 1, 'small fixtures do not require nonexistent buildings');
  assert.equal(E.getProgress(state, DATA).eraTreasureCount, 0, 'old-era treasures do not satisfy a new era');
  assertValid(state);
});

test('all eight eras are reachable with default crew, first-correct rewards and zero summons', () => {
  const state = fresh();
  for (let era = 0; era <= 7; era++) {
    assert.equal(state.era, era);
    answerEra(state);
    prepareEra(state);
    if (era < 7) assert.equal(advanceConfirmed(state, DATA).ok, true);
    else {
      assert.equal(E.getProgress(state, DATA).completed, true);
      const before = snapshot(state);
      assert.equal(advanceConfirmed(state, DATA).ok, false);
      assert.equal(snapshot(state), before);
    }
    assertValid(state);
  }
  assert.equal(state.drawCount, 0);
  assert.equal(state.mastered.length, 48);
  assert.equal(state.xp, 960);
  assert.equal(E.getScore(state, DATA).growth, 1180);
});

test('resources for an old question use that question’s historical-era currency while preserving unique reward', () => {
  const state = fresh(); answerEra(state); prepareEra(state); advanceConfirmed(state, DATA);
  const result = correct(state, 'q0-7');
  assert.deepEqual(result.reward, { wood: 22, grain: 12, summon: 1, excavation: 1, xp: 20 });
});

test('yesterday’s review grants the question-era resource once today, with no XP or growth score increase', () => {
  const state = fresh(); answerEra(state); prepareEra(state); advanceConfirmed(state, DATA);
  answerEra(state); prepareEra(state); advanceConfirmed(state, DATA);
  state.attempts['q1-0'].lastRewardDay = '2026-10-18';
  const score = E.getScore(state, DATA), xp = state.xp, mastered = [...state.mastered];
  withClock('2026-10-19T10:00:00Z', () => {
    const result = correct(state, 'q1-0');
    assert.equal(result.correct, true);
    assert.equal(result.firstCorrect, false);
    assert.equal(result.rewardType, 'review');
    assert.deepEqual(result.reward, { wood: 8, grain: 6, summon: 1, excavation: 1, xp: 0, stone: 4 });
    assert.equal(state.attempts['q1-0'].lastRewardDay, '2026-10-19');
    const resources = { ...state.resources };
    const second = correct(state, 'q1-0');
    assert.equal(second.rewardType, 'none');
    assert.deepEqual(second.reward, {});
    assert.deepEqual(state.resources, resources);
  });
  assert.equal(state.xp, xp);
  assert.deepEqual(state.mastered, mastered);
  assert.deepEqual(E.getScore(state, DATA), score);
  assertValid(state);
});

test('reward resets exactly at Korean midnight; caller dates cannot override the authoritative clock', () => {
  const state = fresh();
  withClock('2026-10-19T14:59:59Z', () => {
    assert.equal(correct(state, 'q0-0').rewardType, 'first');
    assert.equal(state.attempts['q0-0'].lastRewardDay, '2026-10-19');
    const resources = { ...state.resources };
    const forged = E.answerQuestion(state, { questionId: 'q0-0', choice: 0, today: '2099-01-01', date: '2099-01-01', lastRewardDay: '1900-01-01' }, DATA);
    assert.equal(forged.rewardType, 'none');
    assert.deepEqual(state.resources, resources);
  });
  withClock('2026-10-19T15:00:00Z', () => {
    const result = correct(state, 'q0-0');
    assert.equal(result.rewardType, 'review');
    assert.deepEqual(result.reward, { wood: 12, grain: 6, summon: 1, excavation: 1, xp: 0 });
    assert.equal(state.attempts['q0-0'].lastRewardDay, '2026-10-20');
    assert.equal(correct(state, 'q0-0').rewardType, 'none');
  });
});

test('wrong answers never alter the last rewarded day or permit repeated farming', () => {
  const state = fresh();
  withClock('2026-10-19T03:00:00Z', () => {
    correct(state, 'q0-0');
    state.attempts['q0-0'].lastRewardDay = '2026-10-18';
    const resources = { ...state.resources };
    const wrong = E.answerQuestion(state, { questionId: 'q0-0', choice: 1 }, DATA);
    assert.equal(wrong.rewardType, 'none');
    assert.equal(state.attempts['q0-0'].lastRewardDay, '2026-10-18');
    assert.deepEqual(state.resources, resources);
    assert.equal(correct(state, 'q0-0').rewardType, 'review');
    const rewardedResources = { ...state.resources };
    E.answerQuestion(state, { questionId: 'q0-0', choice: 2 }, DATA);
    assert.equal(correct(state, 'q0-0').rewardType, 'none');
    assert.deepEqual(state.resources, rewardedResources);
  });
});

test('old saves without reward dates remain valid, while invalid calendar days are rejected', () => {
  const state = fresh(); correct(state, 'q0-0');
  delete state.attempts['q0-0'].lastRewardDay;
  assertValid(state);
  for (const day of ['2026-2-19', '2026-02-30', '2026-13-01', null, 20261019]) {
    state.attempts['q0-0'].lastRewardDay = day;
    assert.equal(E.validateNation(state, DATA).ok, false);
  }
  state.attempts['q0-0'].lastRewardDay = '2024-02-29';
  assertValid(state);
});

test('construction validates unlock, occupancy, ability, resources and finite coordinates atomically', () => {
  const actions = [
    { buildingId: 'hut', x: 4, y: 4 }, { buildingId: 'entry2', x: 1, y: 1 },
    { buildingId: 'palace', x: 1, y: 1 }, { buildingId: 'hut', x: NaN, y: 1 },
    { buildingId: 'hut', x: 9, y: 1 }, { buildingId: 'hut', x: 1.5, y: 1 },
    { buildingId: 'hut', x: 1, y: 1, characterId: 'future' }
  ];
  for (const action of actions) {
    const state = fresh(), before = snapshot(state);
    assert.equal(E.build(state, action, DATA).ok, false);
    assert.equal(snapshot(state), before);
  }
  const empty = fresh(); empty.resources.wood = 0;
  const before = snapshot(empty);
  assert.equal(E.build(empty, { buildingId: 'hut', x: 1, y: 1 }, DATA).ok, false);
  assert.equal(snapshot(empty), before);
});

test('crew always has 3 skills; owned character skills scale by level and discounts cap at 25%', () => {
  const state = fresh();
  assert.deepEqual(E.getCharacterSkills(state, null, DATA), { build: 3, farm: 3, trade: 3, culture: 3, research: 3 });
  assert.equal(E.getCharacterSkills(state, 'future', DATA), null);
  state.characters.push({ id: 'person3', level: 5, copies: 12 });
  assert.equal(E.getCharacterSkills(state, 'person3', DATA).build, 10);
  const quote = E.getBuildingCost(state, 'palace', DATA, 'person3');
  assert.equal(quote.discount, 0.25);
  assert.equal(quote.meetsRequirement, true);
  assert.deepEqual(quote.cost, { wood: 38 });
  assert.equal(E.build(state, { buildingId: 'palace', x: 1, y: 1, characterId: 'person3' }, DATA).ok, true);
  assertValid(state);
});

test('unique buildings are unique while huts and farms can be repeated', () => {
  const state = fresh(); state.resources.wood = 1000;
  assert.equal(E.build(state, { buildingId: 'monument', x: 1, y: 1 }, DATA).ok, true);
  const before = snapshot(state);
  assert.equal(E.build(state, { buildingId: 'monument', x: 2, y: 1 }, DATA).ok, false);
  assert.equal(snapshot(state), before);
  assert.equal(E.build(state, { buildingId: 'hut', x: 2, y: 1 }, DATA).ok, true);
  assert.equal(E.build(state, { buildingId: 'farm', x: 3, y: 1 }, DATA).ok, true);
});

test('moving costs nothing, cannot overlap, and cannot create buildings', () => {
  const state = fresh(), resources = { ...state.resources };
  assert.equal(E.moveBuilding(state, { uid: 'b1', x: 1, y: 2 }, DATA).ok, true);
  assert.deepEqual(state.resources, resources);
  assert.deepEqual([state.buildings[0].x, state.buildings[0].y], [1, 2]);
  const before = snapshot(state);
  assert.equal(E.moveBuilding(state, { uid: 'b1', x: 5, y: 4 }, DATA).ok, false);
  assert.equal(E.moveBuilding(state, { uid: 'missing', x: 1, y: 1 }, DATA).ok, false);
  assert.equal(snapshot(state), before);
});

test('removal refunds actual paid costs only; no resources from free starter buildings or repeated removals', () => {
  const state = fresh(), initialWood = state.resources.wood;
  const built = E.build(state, { buildingId: 'hut', x: 1, y: 1 }, DATA);
  assert.equal(built.ok, true);
  const removal = E.removeBuilding(state, { uid: built.building.uid }, DATA);
  assert.equal(removal.refund.wood, Math.floor(built.cost.wood * 0.75));
  assert.ok(state.resources.wood < initialWood);
  const before = snapshot(state);
  assert.equal(E.removeBuilding(state, { uid: built.building.uid }, DATA).ok, false);
  assert.equal(snapshot(state), before);
  const resources = { ...state.resources };
  assert.deepEqual(E.removeBuilding(state, { uid: 'b1' }, DATA).refund, {});
  assert.deepEqual(state.resources, resources);
});

test('upgrades stop at level 3, increase culture and refund 75% of actual cumulative expenditure', () => {
  const state = fresh(); state.resources.wood = 1000;
  const scoreBefore = E.getScore(state, DATA);
  const first = E.upgradeBuilding(state, { uid: 'b1' }, DATA);
  const second = E.upgradeBuilding(state, { uid: 'b1' }, DATA);
  assert.equal(first.ok, true); assert.equal(second.ok, true);
  assert.equal(state.buildings[0].level, 3);
  assert.ok(E.getScore(state, DATA).culture > scoreBefore.culture);
  const before = snapshot(state);
  assert.equal(E.upgradeBuilding(state, { uid: 'b1' }, DATA).ok, false);
  assert.equal(snapshot(state), before);
  assert.equal(E.removeBuilding(state, { uid: 'b1' }, DATA).refund.wood, Math.floor((first.cost.wood + second.cost.wood) * 0.75));
  assertValid(state);
});

test('summon probability boundaries are exactly common55 rare30 epic12 legendary3', () => {
  for (const [roll, rarity] of [[0, 'common'], [0.549999, 'common'], [0.55, 'rare'], [0.849999, 'rare'], [0.85, 'epic'], [0.969999, 'epic'], [0.97, 'legendary'], [0.999999, 'legendary']]) {
    const state = fresh();
    let count = 0;
    const result = E.summon(state, DATA, { random: () => count++ === 0 ? roll : 0 });
    assert.equal(result.ok, true);
    assert.equal(result.rarity, rarity, `roll=${roll}`);
    assert.equal(state.resources.summon, 3);
    assert.equal(state.drawCount, 1);
    assert.notEqual(result.character.id, 'future');
    assertValid(state);
  }
});

test('deterministic worst-case rolls activate 10/30/60 pity and correctly reset lower counters', () => {
  const state = fresh(); state.resources.summon = 300;
  const results = [];
  for (let draw = 1; draw <= 60; draw++) {
    const result = E.summon(state, DATA, { random: () => 0 });
    assert.equal(result.ok, true, `draw ${draw}: ${result.message}`);
    results.push(result);
    assertValid(state);
  }
  assert.equal(results[9].rarity, 'rare');
  assert.equal(results[29].rarity, 'epic');
  assert.equal(results[59].rarity, 'legendary');
  assert.equal(results[59].pityApplied, 'legendary');
  assert.deepEqual([state.pityRare, state.pityEpic, state.pityLegendary], [0, 0, 0]);
  assert.equal(state.drawCount, 60);
  assert.equal(state.resources.summon, 120);
});

test('duplicates level at total copies 3,6,9,12; no direct growth or design points for luck', () => {
  const state = fresh(); state.resources.summon = 100;
  const beforeScore = E.getScore(state, DATA);
  E.summon(state, DATA, { random: () => 0 });
  assert.deepEqual(state.characters[0], { id: 'person0', copies: 2, level: 1 });
  const thirdCopy = E.summon(state, DATA, { random: () => 0 });
  assert.equal(thirdCopy.isDuplicate, true);
  assert.equal(thirdCopy.levelUp, true);
  assert.deepEqual(state.characters[0], { id: 'person0', copies: 3, level: 2 });
  state.characters[0] = { id: 'person0', copies: 11, level: 4 };
  E.summon(state, DATA, { random: () => 0 });
  assert.deepEqual(state.characters[0], { id: 'person0', copies: 12, level: 5 });
  E.summon(state, DATA, { random: () => 0 });
  assert.equal(state.characters[0].level, 5);
  assert.deepEqual(E.getScore(state, DATA), beforeScore);
  assertValid(state);
});

test('invalid random source or insufficient scrolls never consumes a draw, resource, or pity count', () => {
  for (const random of [() => NaN, () => -0.01, () => 1, () => Infinity, () => { throw new Error('unavailable'); }]) {
    const state = fresh(), before = snapshot(state);
    assert.equal(E.summon(state, DATA, { random }).ok, false);
    assert.equal(snapshot(state), before);
  }
  const state = fresh(); state.resources.summon = 2;
  const before = snapshot(state);
  assert.equal(E.summon(state, DATA, { random: () => 0 }).ok, false);
  assert.equal(snapshot(state), before);
});

test('pity with an unavailable rarity uses the highest existing historical pool, without invented characters', () => {
  const limited = { ...DATA, characters: DATA.characters.filter(c => c.era === 0 && c.rarity === 'common') };
  const state = E.createNation({ nickname: '학생', nationName: '역사나라' }, limited);
  state.drawCount = 59; state.pityRare = 9; state.pityEpic = 29; state.pityLegendary = 59;
  const result = E.summon(state, limited, { random: () => 0.999 });
  assert.equal(result.ok, true);
  assert.equal(result.character.id, 'person0');
  assert.equal(result.pityApplied, 'legendary');
  assert.deepEqual([state.pityRare, state.pityEpic, state.pityLegendary], [0, 0, 0]);
});

test('save round-trip keeps pity, payments, question mastery and future draw results', () => {
  const state = fresh(); answerEra(state);
  E.build(state, { buildingId: 'hut', x: 2, y: 2 }, DATA);
  E.summon(state, DATA, { random: () => 0.6 });
  const restored = JSON.parse(snapshot(state));
  assertValid(restored);
  const first = E.summon(state, DATA, { random: () => 0.99 });
  const second = E.summon(restored, DATA, { random: () => 0.99 });
  assert.deepEqual(first, second);
  assert.deepEqual(state.resources, restored.resources);
  assert.deepEqual(state.characters, restored.characters);
  assert.deepEqual(E.getScore(state, DATA), E.getScore(restored, DATA));
});

test('validation rejects tampered negative resources, duplicate tiles, unknown names and mismatched copy levels', () => {
  for (const mutate of [
    state => { state.resources.wood = -1; },
    state => { state.resources.grain = NaN; },
    state => { state.buildings[1].x = 4; },
    state => { state.characters.push({ id: 'invented', copies: 1, level: 1 }); },
    state => { state.characters[0].level = 5; },
    state => { state.pityLegendary = 20; },
    state => { state.mastered.push('q1-0'); },
    state => { state.buildings[0].paidCost.wood = -20; }
  ]) {
    const state = fresh(); mutate(state);
    assert.equal(E.validateNation(state, DATA).ok, false);
  }
  assert.equal(E.validateNation(null, DATA).ok, false);
  assert.equal(E.validateNation({}, DATA).ok, false);
});

test('published historical data has valid questions, complete starter rarity pool and no duplicate entity IDs', () => {
  assert.equal(REAL_DATA.eras.length, 8);
  assert.equal(REAL_DATA.questions.length, 576);
  assert.equal(STANDARD_DATA.questions.length,192);
  for (const field of ['questions', 'characters', 'buildings']) {
    assert.equal(new Set(REAL_DATA[field].map(item => item.id)).size, REAL_DATA[field].length, `unique ${field} IDs`);
  }
  for (const era of REAL_DATA.eras) {
    assert.equal(era.requiredCorrect, 18);
    assert.equal(REAL_DATA.questions.filter(question => question.era === era.id).length, 72);
    assert.ok(STANDARD_DATA.questions.filter(q=>q.era===era.id&&q.difficulty!=='advanced').length>=18);
    assert.ok(REAL_DATA.questions.filter(question => question.era === era.id).length >= era.requiredCorrect);
    assert.ok(REAL_DATA.buildings.filter(building => building.era === era.id && building.requirement <= 3).length >= 3, `crew can build three kinds in era ${era.id}`);
  }
  for (const question of REAL_DATA.questions) {
    assert.equal(question.choices.length, 4);
    assert.ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < 4);
    assert.ok(question.explanation.trim().length > 0);
    if(question.learningTrack==='playful')assert.equal(question.source,null);
    else assert.match(question.source.url, /^https:\/\//);
  }
  for (const rarity of E.RARITIES) assert.ok(REAL_DATA.characters.some(character => character.era === 0 && character.rarity === rarity));
  for (const character of REAL_DATA.characters) {
    for (const skill of Object.values(character.skills)) assert.ok(Number.isInteger(skill) && skill >= 0 && skill <= 10);
    assert.ok(['recorded', 'legend', 'fictional'].includes(character.status));
    if (character.status === 'fictional') assert.ok(typeof character.namingNote === 'string' && character.namingNote.length > 0);
    assert.match(character.source.url, /^https:\/\//);
  }
});

test('published 192-question game is completable at 18 answers, three building kinds and two treasures per era with zero draws', () => {
  const state = E.createNation({ nickname: '햇반', nationName: '역사 정원' }, STANDARD_DATA);
  for (let era = 0; era < 8; era++) {
    assert.equal(state.era, era);
    for (const question of STANDARD_DATA.questions.filter(item => item.era === era).slice(0, 18)) {
      assert.equal(E.answerQuestion(state, { questionId: question.id, choice: question.answer }, STANDARD_DATA).ok, true);
      if (E.getProgress(state, STANDARD_DATA).eraCorrect <= 6) assert.equal(E.getProgress(state, STANDARD_DATA).canAdvance, false);
    }
    prepareEra(state, STANDARD_DATA);
    const progress = E.getProgress(state, STANDARD_DATA);
    assert.equal(progress.required, 18);
    assert.equal(progress.eraCorrect, 18);
    assert.equal(progress.eraBuildingCount, 3);
    assert.equal(progress.eraTreasureCount, 2);
    if (era < 7) assert.equal(advanceConfirmed(state, STANDARD_DATA).ok, true);
    assert.deepEqual(E.validateNation(state, STANDARD_DATA), { ok: true, errors: [] });
  }
  assert.equal(E.getProgress(state, STANDARD_DATA).completed, true);
  assert.equal(state.drawCount, 0);
  assert.equal(state.mastered.length, 144);
  assert.equal(state.xp, 2880);
  assert.equal(E.getScore(state, STANDARD_DATA).growth, 2140);
  learnCount(state, STANDARD_DATA, 192);
  assert.equal(state.xp, 3840);
  assert.equal(E.getAvatarProfile(state, STANDARD_DATA).level, 17, 'appearance and skill growth stop at the supported level');
  assert.ok(Object.values(E.getAvatarProfile(state, STANDARD_DATA).skills).every(skill => skill === 7));
  assert.equal(E.getMilestones(state, STANDARD_DATA).find(goal => goal.id === 'quiz192').completed, true);
});

test('published game’s spaced reviews keep earning scrolls after all learning without adding growth points', () => {
  const state = E.createNation({ nickname: '햇반', nationName: '복습 정원' }, STANDARD_DATA);
  withClock('2026-10-19T03:00:00Z', () => {
    for (let era = 0; era < 8; era++) {
      for (const question of STANDARD_DATA.questions.filter(item => item.era === era)) {
        assert.equal(E.answerQuestion(state, { questionId: question.id, choice: question.answer }, STANDARD_DATA).rewardType, 'first');
      }
      prepareEra(state, STANDARD_DATA);
      if (era < 7) assert.equal(advanceConfirmed(state, STANDARD_DATA).ok, true);
    }
  });
  assert.equal(state.resources.summon, 212);
  const score = E.getScore(state, STANDARD_DATA), xp = state.xp;
  for (const day of ['2026-10-20T03:00:00Z', '2026-10-21T03:00:00Z']) {
    withClock(day, () => {
      for (const question of STANDARD_DATA.questions) {
        const result = E.answerQuestion(state, { questionId: question.id, choice: question.answer }, STANDARD_DATA);
        assert.equal(result.rewardType, 'review');
        assert.equal(result.firstCorrect, false);
      }
    });
  }
  assert.equal(state.resources.summon, 596);
  let sixtieth;
  while (state.resources.summon >= E.SUMMON_COST) {
    const result = E.summon(state, STANDARD_DATA, { random: () => 0 });
    assert.equal(result.ok, true);
    if (state.drawCount === 60) sixtieth = result;
  }
  assert.equal(state.drawCount, 198);
  assert.equal(sixtieth.rarity, 'legendary');
  assert.equal(sixtieth.pityApplied, 'legendary');
  assert.equal(state.xp, xp);
  assert.equal(state.mastered.length, 192);
  assert.deepEqual(E.getScore(state, STANDARD_DATA), score);
  assert.deepEqual(E.validateNation(state, STANDARD_DATA), { ok: true, errors: [] });
});

test('legacy saves gain one welcome dig without mutation, reset, or repeat grants', () => {
  const legacy = fresh(); answerEra(legacy);
  delete legacy.collectionVersion; delete legacy.resources.excavation; delete legacy.treasures; delete legacy.exhibits; delete legacy.lastSummonedId;
  delete legacy.avatarVersion; delete legacy.avatar;
  const original = snapshot(legacy);
  const normalized = E.normalizeNation(legacy);
  assert.equal(snapshot(legacy), original);
  assert.equal(normalized.resources.excavation, 3);
  assert.deepEqual(normalized.mastered, legacy.mastered);
  assert.deepEqual(normalized.characters, legacy.characters);
  assert.deepEqual(normalized.buildings, legacy.buildings);
  assert.equal(normalized.avatarVersion, 1);
  assert.deepEqual(normalized.avatar, E.DEFAULT_AVATAR);
  assertValid(legacy); assertValid(normalized);
  assert.equal(E.excavate(legacy, { era: 1 }, DATA).ok, false);
  assert.equal(snapshot(legacy), original, 'failed action cannot migrate or alter the old save');
  assert.equal(E.excavate(legacy, { era: 0 }, DATA, { random: () => 0 }).ok, true);
  assert.equal(legacy.resources.excavation, 0);
  assert.equal(legacy.collectionVersion, 1);
  assert.equal(E.normalizeNation(legacy).resources.excavation, 0);
  assert.deepEqual(E.normalizeNation(E.normalizeNation(legacy)), legacy);
  const broken = JSON.parse(snapshot(legacy)); delete broken.resources.excavation;
  assert.equal(E.validateNation(broken, DATA).ok, false, 'a versioned save cannot receive welcome stamps again');
});

test('chosen rarity meets unowned citizens first, then avoids the immediately previous person', () => {
  const common = DATA.characters[0];
  const expanded = { ...DATA, characters: [...DATA.characters, ...['reed', 'stone'].map(id => ({ ...common, id, name: id, status: 'fictional' }))] };
  const state = E.createNation({ nickname: '학생', nationName: '백성나라' }, expanded);
  state.resources.summon = 30;
  const draws = Array.from({ length: 5 }, () => E.summon(state, expanded, { random: () => 0 }));
  assert.deepEqual(draws.map(result => result.characterId), ['reed', 'stone', 'person0', 'reed', 'person0']);
  assert.deepEqual(draws.map(result => result.newCharacterPriority), [true, true, false, false, false]);
  assert.ok(draws.every(result => result.rarity === 'common'));
  assert.ok(draws.slice(2).every(result => result.isDuplicate));
  assert.equal(state.characters.find(character => character.id === 'person0').level, 2);
  assert.equal(state.drawCount, 5);
  assert.equal(E.validateNation(state, expanded).ok, true);
});

test('excavation spends exactly three stamps for an unowned same-era treasure and never repeats a completed era', () => {
  const state = fresh(); state.resources.excavation = 9;
  const initialScore = E.getScore(state, DATA);
  const discoveries = Array.from({ length: 3 }, () => E.excavate(state, { era: 0 }, DATA, { random: () => 0 }));
  assert.ok(discoveries.every(result => result.ok));
  assert.deepEqual(discoveries.map(result => result.treasureId), ['treasure0-0', 'treasure0-1', 'treasure0-2']);
  assert.equal(discoveries[2].eraComplete, true);
  assert.equal(discoveries[2].remaining, 0);
  assert.deepEqual(discoveries[0].cost, { excavation: 3 });
  assert.equal(state.resources.excavation, 0);
  assert.equal(E.getScore(state, DATA).growth, initialScore.growth);
  assert.equal(E.getScore(state, DATA).design, initialScore.design);
  state.resources.excavation = 3;
  const before = snapshot(state);
  const completed = E.excavate(state, { era: 0 }, DATA);
  assert.equal(completed.ok, false);
  assert.match(completed.message, /모았어요/);
  assert.equal(snapshot(state), before, 'no charge on completed collections');
  assert.deepEqual(E.getTreasureProgress(state, DATA, { era: 0 }), { era: 0, total: 3, owned: 3, remaining: 0, complete: true, stamps: 3, cost: 3, unlocked: true, canExcavate: false });
  assertValid(state);
});

test('invalid, future, missing, and unaffordable excavations leave every saved field untouched', () => {
  for (const input of [{ era: 1 }, { era: -1 }, { era: '0' }, { era: null }, { era: 0.5 }]) {
    const state = fresh(), before = snapshot(state);
    assert.equal(E.excavate(state, input, DATA).ok, false);
    assert.equal(snapshot(state), before);
  }
  for (const random of [() => -1, () => 1, () => NaN, () => Infinity, () => { throw new Error('no random'); }]) {
    const state = fresh(), before = snapshot(state);
    assert.equal(E.excavate(state, {}, DATA, { random }).ok, false);
    assert.equal(snapshot(state), before);
  }
  const poor = fresh(); poor.resources.excavation = 2;
  const beforePoor = snapshot(poor);
  assert.equal(E.excavate(poor, {}, DATA).ok, false);
  assert.equal(snapshot(poor), beforePoor);
  const empty = fresh(), beforeEmpty = snapshot(empty);
  assert.equal(E.excavate(empty, {}, { ...DATA, treasures: [] }).ok, false);
  assert.equal(snapshot(empty), beforeEmpty);
});

test('three free exhibit slots move rather than duplicate treasures and add culture only while displayed', () => {
  const state = fresh(); state.resources.excavation = 9;
  for (let i = 0; i < 3; i++) assert.equal(E.excavate(state, {}, DATA, { random: () => 0 }).ok, true);
  const initialScore = E.getScore(state, DATA), resources = { ...state.resources };
  for (let i = 0; i < 3; i++) assert.equal(E.exhibit(state, { treasureId: `treasure0-${i}`, slot: i }, DATA).ok, true);
  const score = E.getScore(state, DATA);
  assert.equal(score.growth, initialScore.growth);
  assert.equal(score.culture, initialScore.culture + 9);
  assert.equal(score.design, initialScore.design + 9);
  assert.equal(score.exhibitCulture, 9);
  assert.deepEqual(state.resources, resources);
  assert.equal(E.exhibit(state, { treasureId: 'treasure0-0', slot: 2 }, DATA).previousSlot, 0);
  assert.deepEqual(state.exhibits, [null, 'treasure0-1', 'treasure0-0']);
  assert.equal(E.getScore(state, DATA).exhibitCulture, 6);
  assert.equal(E.exhibit(state, { treasureId: null, slot: 2 }, DATA).ok, true);
  assert.equal(state.treasures.length, 3);
  assert.deepEqual(state.resources, resources);
  for (const payload of [{ treasureId: 'treasure1-0', slot: 0 }, { treasureId: 'treasure0-0', slot: 3 }, { treasureId: null, slot: -1 }, { treasureId: null, slot: 2 }]) {
    const before = snapshot(state);
    assert.equal(E.exhibit(state, payload, DATA).ok, false);
    assert.equal(snapshot(state), before);
  }
  assertValid(state);
});

test('collection validation rejects forged ownership, duplicate displays and hidden extra display slots', () => {
  const seed = fresh(); E.excavate(seed, {}, DATA, { random: () => 0 });
  for (const mutate of [
    state => { state.treasures.push({ ...state.treasures[0] }); },
    state => { state.treasures[0].id = 'not-real'; },
    state => { state.treasures[0].id = 'treasure1-0'; },
    state => { state.treasures[0].foundAt = 'yesterday'; },
    state => { state.exhibits = ['treasure0-0', 'treasure0-0', null]; },
    state => { state.exhibits = ['treasure0-1', null, null]; },
    state => { state.exhibits.push('treasure0-0'); },
    state => { state.collectionVersion = 99; },
    state => { state.resources.excavation = -1; },
  ]) {
    const state = JSON.parse(snapshot(seed)); mutate(state);
    assert.equal(E.validateNation(state, DATA).ok, false);
  }
});

test('avatar appearance persists across normalization and rejects unknown colors and locked era clothes atomically', () => {
  const state = fresh();
  const changed = E.customizeAvatar(state, { skin: 'cocoa', hair: 'chestnut', hairStyle: 'tied', outfitColor: 'coral', outfitEra: 0 }, DATA);
  assert.equal(changed.ok, true);
  assert.equal(state.avatar.skin, 'cocoa');
  assert.deepEqual(E.normalizeNation(state).avatar, state.avatar);
  assert.equal(changed.avatarProfile.era, 0);
  for (const patch of [{ skin: 'url(script)' }, { hair: 9 }, { hairStyle: 'other' }, { outfitColor: 'transparent' }, { outfitEra: 1 }, { outfitEra: '7' }, { outfitEra: null }, { level: 999 }, { equipment: { hand: 'treasure0-0' } }]) {
    const before = snapshot(state);
    assert.equal(E.customizeAvatar(state, patch, DATA).ok, false);
    assert.equal(snapshot(state), before);
  }
  answerEra(state); prepareEra(state); assert.equal(advanceConfirmed(state, DATA).ok, true);
  assert.equal(E.getAvatarProfile(state, DATA).era, 0, 'chosen old-era clothing stays selected');
  assert.equal(E.customizeAvatar(state, { outfitEra: 'auto' }, DATA).ok, true);
  assert.equal(E.getAvatarProfile(state, DATA).era, 1);
  assertValid(state);
});

test('personal character grows from unique learning and can build with earned skills, independently of gacha', () => {
  const state = E.createNation({ nickname: '학생', nationName: '주인공 나라', startEra: 7 }, DATA);
  assert.equal(E.setActiveCharacter(state, { characterId: 'avatar' }, DATA).ok, true);
  assert.equal(state.activeCharacterId, 'avatar');
  assert.equal(E.getAvatarProfile(state, DATA).level, 1);
  assert.ok(Object.values(E.getCharacterSkills(state, 'avatar', DATA)).every(value => value === 3));
  assert.equal(E.build(state, { buildingId: 'hut', x: 0, y: 0, characterId: 'avatar' }, DATA).ok, true);
  for (const question of DATA.questions.slice(0, 16)) correct(state, question.id);
  assert.equal(E.getAvatarProfile(state, DATA).level, 5);
  assert.ok(Object.values(E.getCharacterSkills(state, 'avatar', DATA)).every(value => value === 4));
  const profile = E.getAvatarProfile(state, DATA);
  withClock('2030-01-01T00:00:00Z', () => correct(state, 'q0-0'));
  assert.deepEqual(E.getAvatarProfile(state, DATA), profile, 'daily resources do not repeat character growth');
  for (const question of DATA.questions.slice(16)) correct(state, question.id);
  assert.equal(E.getAvatarProfile(state, DATA).level, 17);
  assert.ok(Object.values(E.getCharacterSkills(state, 'avatar', DATA)).every(value => value === 7));
  assert.equal(E.getBuildingCost(state, 'palace', DATA, 'avatar').meetsRequirement, false, 'high-specialty historical people keep a role');
  assert.equal(state.drawCount, 0);
  assertValid(state);
});

test('only owned wearable treasures can dress an avatar, with free removal and neutral custom-fixture effects', () => {
  const state = fresh(); state.resources.excavation = 9;
  for (let i = 0; i < 3; i++) E.excavate(state, {}, DATA, { random: () => 0 });
  const resources = { ...state.resources }, score = E.getScore(state, DATA), skills = E.getCharacterSkills(state, 'avatar', DATA);
  assert.equal(E.equipTreasure(state, { treasureId: 'treasure0-0', slot: 'hand' }, DATA).ok, true);
  assert.equal(E.equipTreasure(state, { treasureId: 'treasure0-1', slot: 'head' }, DATA).ok, true);
  assert.deepEqual(state.avatar.equipment, { hand: 'treasure0-0', head: 'treasure0-1' });
  assert.deepEqual(E.getScore(state, DATA), score);
  assert.deepEqual(E.getCharacterSkills(state, 'avatar', DATA), skills);
  assert.deepEqual(state.resources, resources);
  for (const payload of [{ treasureId: 'treasure0-2', slot: 'hand' }, { treasureId: 'treasure0-0', slot: 'head' }, { treasureId: 'treasure1-0', slot: 'hand' }, { treasureId: 'treasure0-0', slot: 'extra' }]) {
    const before = snapshot(state);
    assert.equal(E.equipTreasure(state, payload, DATA).ok, false);
    assert.equal(snapshot(state), before);
  }
  assert.equal(E.equipTreasure(state, { treasureId: null, slot: 'hand' }, DATA).ok, true);
  assert.equal(state.treasures.length, 3);
  assert.equal(state.avatar.equipment.head, 'treasure0-1');
  assert.deepEqual(state.resources, resources);
  const restored = JSON.parse(snapshot(state));
  assert.equal(E.validateNation(restored, DATA).ok, true);
  restored.avatar.equipment.hand = 'treasure1-0';
  assert.equal(E.validateNation(restored, DATA).ok, false);
});

test('actual Gojoseon expansion supplies eight distinct new common citizens before a Jun duplicate', () => {
  assert.equal(REAL_DATA.characters.length, 48);
  const commonCitizens = REAL_DATA.characters.filter(character => character.era === 0 && character.rarity === 'common' && character.status === 'fictional');
  assert.equal(commonCitizens.length, 8);
  const state = E.createNation({ nickname: '학생', nationName: '다함께 고조선' }, REAL_DATA);
  assert.equal(state.characters[0].id, 'jun');
  state.resources.summon = 24;
  const drawn = [];
  for (let i = 0; i < 8; i++) {
    const result = E.summon(state, REAL_DATA, { random: () => 0 });
    assert.equal(result.ok, true);
    assert.equal(result.rarity, 'common');
    assert.equal(result.isDuplicate, false);
    assert.equal(result.character.status, 'fictional');
    drawn.push(result.characterId);
  }
  assert.equal(new Set(drawn).size, 8);
  assert.equal(state.characters.find(character => character.id === 'jun').copies, 1);
  assert.equal(E.validateNation(state, REAL_DATA).ok, true);
});

test('all forty actual treasures are reachable from first learning alone and equipped gear improves only its matching skills', () => {
  assert.equal(REAL_DATA.treasures.length, 40);
  assert.equal(new Set(REAL_DATA.treasures.map(treasure => treasure.id)).size, 40);
  for (const era of REAL_DATA.eras) assert.equal(REAL_DATA.treasures.filter(treasure => treasure.era === era.id).length, 5);
  for (const treasure of REAL_DATA.treasures) {
    assert.ok(treasure.fact && treasure.period && treasure.thinkQuestion);
    assert.match(treasure.source.url, /^https:\/\//);
  }
  const state = E.createNation({ nickname: '학생', nationName: '역사 박물관' }, REAL_DATA);
  withClock('2026-10-20T01:00:00Z', () => {
    for (const era of REAL_DATA.eras) {
      for (const question of STANDARD_DATA.questions.filter(item => item.era === era.id)) assert.equal(E.answerQuestion(state, { questionId: question.id, choice: question.answer }, REAL_DATA).rewardType, 'first');
      const score = E.getScore(state, REAL_DATA);
      for (let i = 0; i < 5; i++) assert.equal(E.excavate(state, { era: era.id }, REAL_DATA, { random: () => 0 }).ok, true);
      assert.equal(E.getTreasureProgress(state, REAL_DATA, { era: era.id }).complete, true);
      assert.equal(E.getScore(state, REAL_DATA).growth, score.growth);
      assert.equal(E.getScore(state, REAL_DATA).design, score.design);
      prepareEra(state, REAL_DATA);
      if (era.id < 7) assert.equal(advanceConfirmed(state, REAL_DATA).ok, true);
    }
  });
  const initialProfile = E.getAvatarProfile(state, REAL_DATA);
  assert.equal(state.treasures.length, 40);
  assert.equal(state.resources.excavation, 75);
  assert.equal(E.equipTreasure(state, { treasureId: 'treasure-bipa', slot: 'hand' }, REAL_DATA).ok, true);
  assert.equal(E.equipTreasure(state, { treasureId: 'treasure-silla-crown', slot: 'head' }, REAL_DATA).ok, true);
  assert.equal(E.getAvatarProfile(state, REAL_DATA).level, initialProfile.level);
  assert.deepEqual(E.getAvatarProfile(state, REAL_DATA).skills, { ...initialProfile.skills, build: 10, culture: 10 });
  assert.equal(E.validateNation(state, REAL_DATA).ok, true);
});

test('long play requires eighteen different answers even after the town and treasures are ready; tiny fixtures remain reachable', () => {
  const state = E.createNation({ nickname: '학생', nationName: '차근차근 나라' }, LONG_DATA);
  learnCount(state, LONG_DATA, 17);
  prepareEra(state, LONG_DATA);
  assert.equal(E.getProgress(state, LONG_DATA).required, 18);
  assert.equal(E.getProgress(state, LONG_DATA).canAdvance, false);
  const before = snapshot(state);
  assert.equal(advanceConfirmed(state, LONG_DATA).ok, false);
  assert.equal(snapshot(state), before);
  const question = LONG_DATA.questions[17];
  assert.equal(E.answerQuestion(state, { questionId: question.id, choice: (question.answer + 1) % 4 }, LONG_DATA).correct, false);
  assert.equal(E.getProgress(state, LONG_DATA).eraCorrect, 17);
  assert.equal(E.answerQuestion(state, { questionId: question.id, choice: question.answer }, LONG_DATA).firstCorrect, true);
  assert.equal(E.getProgress(state, LONG_DATA).canAdvance, true);
  assert.equal(advanceConfirmed(state, LONG_DATA).ok, true);

  const tinyData = { ...DATA, eras: DATA.eras.map(era => ({ ...era, requiredCorrect: 18 })), treasures: [] };
  const tiny = E.createNation({ nickname: '학생', nationName: '작은 자료 나라', startEra: 1 }, tinyData);
  for (const item of tinyData.questions.filter(item => item.era === 1)) assert.equal(E.answerQuestion(tiny, { questionId: item.id, choice: item.answer }, tinyData).ok, true);
  prepareEra(tiny, tinyData);
  const progress = E.getProgress(tiny, tinyData);
  assert.equal(progress.required, 8);
  assert.equal(progress.requiredBuildings, 1);
  assert.equal(progress.requiredTreasures, 0);
  assert.equal(advanceConfirmed(tiny, tinyData).ok, true);
});

test('expansion migration preserves old eras, resources, avatar, treasures and coordinates without resetting an existing save', () => {
  const legacy = E.createNation({ nickname: '학생', nationName: '오래 가꾼 나라', startEra: 5 }, LONG_DATA);
  learnCount(legacy, LONG_DATA, 3);
  legacy.treasures.push({id: LONG_DATA.treasures.find(item => item.era === 0).id, foundAt: legacy.createdAt});
  assert.equal(E.customizeAvatar(legacy, { hairStyle: 'tied', outfitEra: 2 }, LONG_DATA).ok, true);
  for (const key of ['expansionVersion', 'landLevel', 'dailyTasks', 'milestonesClaimed', 'merchantDaily']) delete legacy[key];
  const original = snapshot(legacy), normalized = E.normalizeNation(legacy);
  assert.equal(snapshot(legacy), original);
  for (const key of ['era', 'resources', 'avatar', 'treasures', 'buildings', 'mastered']) assert.deepEqual(normalized[key], legacy[key]);
  assert.equal(normalized.era, 5, 'new progression requirements never move an old nation backward');
  assert.equal(normalized.landLevel, 0);
  assert.equal(normalized.expansionVersion, 1);
  assert.deepEqual(normalized.dailyTasks.answered, []);
  assert.deepEqual(normalized.milestonesClaimed, []);
  assert.equal(normalized.merchantDaily.count, 0);
  assert.equal(E.validateNation(legacy, LONG_DATA).ok, true);
  assert.equal(E.expandLand(legacy, { level: 3, correct: 192 }, LONG_DATA).ok, false);
  assert.equal(snapshot(legacy), original, 'failed actions do not partially migrate old saves');
  assert.equal(E.moveBuilding(legacy, { uid: 'b1', x: 1, y: 1 }, LONG_DATA).ok, true);
  assert.equal(legacy.era, 5);
  assert.equal(legacy.expansionVersion, 1);
  assert.deepEqual(E.normalizeNation(E.normalizeNation(legacy)), legacy);
  const incomplete = JSON.parse(snapshot(legacy)); delete incomplete.dailyTasks;
  assert.equal(E.validateNation(incomplete, LONG_DATA).ok, false, 'a versioned record must retain its daily ledger');
});

test('land expansion charges each tier exactly once, preserves coordinates, and validates all new map boundaries', () => {
  const state = E.createNation({ nickname: '학생', nationName: '넓어지는 나라', startEra: 7 }, LONG_DATA);
  for (const key of ['wood', 'grain', 'stone', 'metal', 'coin']) state.resources[key] = 10000;
  assert.equal(E.GRID_SIZE, 9);
  assert.equal(E.getGridSize(state), 9);
  const original = snapshot(state);
  assert.equal(E.expandLand(state, { level: 3, cost: {} }, LONG_DATA).ok, false);
  assert.equal(snapshot(state), original);
  for (const tier of E.LAND_EXPANSIONS) {
    learnCount(state, LONG_DATA, tier.requiredCorrect - 1);
    const beforeLearning = snapshot(state);
    assert.equal(E.expandLand(state, {}, LONG_DATA).ok, false);
    assert.equal(snapshot(state), beforeLearning);
    learnCount(state, LONG_DATA, tier.requiredCorrect);
    const positions = state.buildings.map(building => [building.uid, building.x, building.y]);
    const resources = { ...state.resources }, score = E.getScore(state, LONG_DATA), xp = state.xp;
    const progress = E.getLandProgress(state, LONG_DATA);
    assert.equal(progress.canExpand, true);
    assert.equal(progress.nextSize, tier.size);
    const result = E.expandLand(state, {}, LONG_DATA);
    assert.equal(result.ok, true);
    assert.equal(result.landLevel, tier.level);
    assert.equal(result.size, tier.size);
    assert.deepEqual(result.cost, tier.cost);
    for (const [resource, amount] of Object.entries(resources)) assert.equal(state.resources[resource], amount - (tier.cost[resource] || 0));
    assert.deepEqual(state.buildings.map(building => [building.uid, building.x, building.y]), positions);
    assert.deepEqual(E.getScore(state, LONG_DATA), score, 'buying land does not award history points');
    assert.equal(state.xp, xp);
    assert.equal(E.moveBuilding(state, { uid: 'b1', x: tier.size - 1, y: tier.size - 1 }, LONG_DATA).ok, true);
    const expanded = snapshot(state);
    assert.equal(E.build(state, { buildingId: 'hut', x: tier.size, y: 0 }, LONG_DATA).ok, false);
    assert.equal(E.moveBuilding(state, { uid: 'b2', x: 0, y: tier.size }, LONG_DATA).ok, false);
    assert.equal(snapshot(state), expanded);
    assert.equal(E.build(state, { buildingId: 'hut', x: tier.size - 1, y: 0 }, LONG_DATA).ok, true);
    assert.equal(E.validateNation(JSON.parse(snapshot(state)), LONG_DATA).ok, true);
  }
  assert.equal(E.getLandProgress(state, LONG_DATA).maxed, true);
  assert.equal(E.getGridSize(state), 15);
  const completed = snapshot(state);
  assert.equal(E.expandLand(state, {}, LONG_DATA).ok, false);
  assert.equal(snapshot(state), completed);
  assert.equal(E.claimMilestone(state, { milestoneId: 'land3' }, LONG_DATA).ok, true);
  assert.equal(E.claimMilestone(state, { milestoneId: 'land3' }, LONG_DATA).ok, false);
});

test('land expansion refuses a locked era and insufficient resources without consuming anything', () => {
  const state = E.createNation({ nickname: '학생', nationName: '땅을 준비하는 나라' }, LONG_DATA);
  learnCount(state, LONG_DATA, 12);
  state.resources.wood = 0;
  const poor = snapshot(state);
  assert.equal(E.getLandProgress(state, LONG_DATA).affordable, false);
  assert.equal(E.expandLand(state, {}, LONG_DATA).ok, false);
  assert.equal(snapshot(state), poor);
  state.resources.wood = 240;
  assert.equal(E.expandLand(state, {}, LONG_DATA).ok, true);
  state.era = 1;
  const locked = snapshot(state);
  assert.equal(E.getLandProgress(state, LONG_DATA).requiredEra, 2);
  assert.equal(E.getLandProgress(state, LONG_DATA).eraUnlocked, false);
  assert.equal(E.expandLand(state, {}, LONG_DATA).ok, false);
  assert.equal(snapshot(state), locked);
});

test('daily tasks count distinct eligible answers and successful construction only, with manual once-per-day rewards and no XP', () => {
  withClock('2026-10-19T03:00:00Z', () => {
    const state = fresh();
    assert.ok(E.getDailyTasks(state, DATA).every(task => task.progress === 0 && !task.claimed));
    E.answerQuestion(state, { questionId: 'q0-0', choice: 1 }, DATA);
    assert.equal(state.dailyTasks.answered.length, 0);
    correct(state, 'q0-0'); correct(state, 'q0-0');
    assert.deepEqual(state.dailyTasks.answered, ['q0-0']);
    assert.equal(E.tradeMerchant(state, { offerId: 'wood-grain' }, DATA).ok, true);
    assert.equal(E.moveBuilding(state, { uid: 'b1', x: 1, y: 1 }, DATA).ok, true);
    assert.deepEqual(state.dailyTasks.built, []);
    correct(state, 'q0-1'); correct(state, 'q0-2');
    const resources = { ...state.resources }, xp = state.xp, growth = E.getScore(state, DATA).growth;
    const result = E.claimDailyTask(state, { taskId: 'quiz3', reward: { summon: 999 } }, DATA);
    assert.equal(result.ok, true);
    assert.deepEqual(result.reward, { wood: 24, grain: 16, excavation: 1 });
    for (const [key, amount] of Object.entries(resources)) assert.equal(state.resources[key], amount + (result.reward[key] || 0));
    assert.equal(state.xp, xp);
    assert.equal(E.getScore(state, DATA).growth, growth);
    const claimed = snapshot(state);
    assert.equal(E.claimDailyTask(state, { taskId: 'quiz3' }, DATA).ok, false);
    assert.equal(E.claimDailyTask(state, { taskId: 'quiz6' }, DATA).ok, false);
    assert.equal(E.claimDailyTask(state, { taskId: 'missing' }, DATA).ok, false);
    assert.equal(snapshot(state), claimed);
    const built = E.build(state, { buildingId: 'hut', x: 0, y: 0 }, DATA);
    assert.equal(built.ok, true);
    assert.equal(E.upgradeBuilding(state, { uid: built.building.uid }, DATA).ok, true);
    assert.deepEqual(state.dailyTasks.built, [built.building.uid], 'one building appears once even when upgraded the same day');
    assert.equal(E.claimDailyTask(state, { taskId: 'build1' }, DATA).ok, true);
    assert.equal(E.removeBuilding(state, { uid: built.building.uid }, DATA).ok, true);
    assertValid(state);
    assert.equal(E.claimDailyTask(state, { taskId: 'build1' }, DATA).ok, false, 'removing a building does not forget a received reward');
    for (let i = 3; i < 6; i++) correct(state, `q0-${i}`);
    assert.equal(E.claimDailyTask(state, { taskId: 'quiz6' }, DATA).ok, true);
    assert.ok(E.getDailyTasks(state, DATA).every(task => task.completed && task.claimed));
    assert.equal(state.xp, 120);
    assert.equal(state.mastered.length, 6);
  });
});

test('daily tasks reset at Korean midnight and spaced reviews count once on the new day without added mastery', () => {
  const state = fresh();
  withClock('2026-10-19T14:59:59Z', () => {
    for (let i = 0; i < 3; i++) correct(state, `q0-${i}`);
    assert.equal(E.claimDailyTask(state, { taskId: 'quiz3' }, DATA).ok, true);
    assert.equal(state.dailyTasks.day, '2026-10-19');
  });
  const xp = state.xp, growth = E.getScore(state, DATA).growth;
  withClock('2026-10-19T15:00:00Z', () => {
    assert.ok(E.getDailyTasks(state, DATA).every(task => task.day === '2026-10-20' && task.progress === 0 && !task.claimed));
    const before = snapshot(state);
    assert.equal(E.claimDailyTask(state, { taskId: 'quiz3', day: '2026-10-19', answered: ['q0-0', 'q0-1', 'q0-2'] }, DATA).ok, false);
    assert.equal(snapshot(state), before);
    for (let i = 0; i < 3; i++) {
      assert.equal(correct(state, `q0-${i}`).rewardType, 'review');
      assert.equal(correct(state, `q0-${i}`).rewardType, 'none');
    }
    assert.equal(state.dailyTasks.answered.length, 3);
    assert.equal(E.claimDailyTask(state, { taskId: 'quiz3' }, DATA).ok, true);
    assert.equal(E.claimDailyTask(state, { taskId: 'quiz6' }, DATA).ok, false);
    assert.equal(state.xp, xp);
    assert.equal(E.getScore(state, DATA).growth, growth);
    assert.equal(state.mastered.length, 3);
    assertValid(state);
  });
});

test('milestones pay once and keep claimed building goals after removal, rebuilding and a save round-trip', () => {
  const state = E.createNation({ nickname: '학생', nationName: '꾸준한 나라', startEra: 7 }, LONG_DATA);
  assert.equal(E.getMilestones(state, LONG_DATA).length, 12);
  assert.equal(E.claimMilestone(state, { milestoneId: 'quiz12' }, LONG_DATA).ok, false);
  assert.equal(E.claimMilestone(state, { milestoneId: 'unknown' }, LONG_DATA).ok, false);
  learnCount(state, LONG_DATA, 12);
  const score = E.getScore(state, LONG_DATA), xp = state.xp;
  assert.equal(E.claimMilestone(state, { milestoneId: 'quiz12' }, LONG_DATA).ok, true);
  assert.deepEqual(E.getScore(state, LONG_DATA), score);
  assert.equal(state.xp, xp);
  assert.equal(E.claimMilestone(state, { milestoneId: 'quiz12' }, LONG_DATA).ok, false);
  for (let i = 0; i < 6; i++) assert.equal(E.build(state, { buildingId: 'hut', ...freeTile(state) }, LONG_DATA).ok, true);
  assert.equal(E.claimMilestone(state, { milestoneId: 'buildings8' }, LONG_DATA).ok, true);
  assert.equal(E.removeBuilding(state, { uid: 'b3' }, LONG_DATA).ok, true);
  const removedGoal = E.getMilestones(state, LONG_DATA).find(goal => goal.id === 'buildings8');
  assert.equal(removedGoal.progress, 7);
  assert.equal(removedGoal.completed, false);
  assert.equal(removedGoal.claimed, true);
  assert.equal(E.build(state, { buildingId: 'hut', ...freeTile(state) }, LONG_DATA).ok, true);
  const rebuilt = snapshot(state);
  assert.equal(E.claimMilestone(state, { milestoneId: 'buildings8' }, LONG_DATA).ok, false);
  assert.equal(snapshot(state), rebuilt);
  // Existing old-era discoveries remain eligible for earned collection goals.
  for (const treasure of LONG_DATA.treasures.slice(0, 5)) state.treasures.push({id: treasure.id, foundAt: state.createdAt});
  assert.equal(E.claimMilestone(state, { milestoneId: 'treasures5' }, LONG_DATA).ok, true);
  const restored = JSON.parse(snapshot(state));
  assert.equal(E.validateNation(restored, LONG_DATA).ok, true);
  assert.deepEqual(restored.milestonesClaimed, ['quiz12', 'buildings8', 'treasures5']);
  assert.equal(E.claimMilestone(restored, { milestoneId: 'treasures5' }, LONG_DATA).ok, false);
  assert.equal(restored.xp, xp);
});

test('merchant exchanges only unlocked physical resources at a loss, five times per Korean day, with no learning points', () => {
  const state = fresh();
  withClock('2026-10-19T14:59:59Z', () => {
    assert.deepEqual(E.getMerchantOffers(state, DATA).offers.map(offer => offer.id), ['wood-grain', 'grain-wood']);
    const locked = snapshot(state);
    assert.equal(E.tradeMerchant(state, { offerId: 'wood-stone' }, DATA).ok, false);
    assert.equal(snapshot(state), locked);
    const score = E.getScore(state, DATA), xp = state.xp;
    const total = state.resources.wood + state.resources.grain;
    const first = E.tradeMerchant(state, { offerId: 'wood-grain', give: {}, receive: { summon: 9999 } }, DATA);
    assert.deepEqual(first.give, { wood: 20 });
    assert.deepEqual(first.receive, { grain: 12 });
    assert.equal(E.tradeMerchant(state, { offerId: 'grain-wood' }, DATA).ok, true);
    assert.equal(state.resources.wood + state.resources.grain, total - 16, 'even a complete round trip cannot create resources');
    for (let i = 0; i < 3; i++) assert.equal(E.tradeMerchant(state, { offerId: 'wood-grain' }, DATA).ok, true);
    assert.equal(E.getMerchantOffers(state, DATA).remaining, 0);
    assert.ok(E.getMerchantOffers(state, DATA).offers.every(offer => !offer.available));
    const used = snapshot(state);
    assert.equal(E.tradeMerchant(state, { offerId: 'grain-wood', today: '2099-01-01' }, DATA).ok, false);
    assert.equal(snapshot(state), used);
    assert.deepEqual(E.getScore(state, DATA), score);
    assert.equal(state.xp, xp);
    assert.equal(state.resources.summon, 6);
    assert.deepEqual(state.dailyTasks.answered, []);
    assert.deepEqual(state.dailyTasks.built, []);
  });
  withClock('2026-10-19T15:00:00Z', () => {
    state.era = 1;
    assert.equal(E.getMerchantOffers(state, DATA).used, 0);
    assert.ok(E.getMerchantOffers(state, DATA).offers.some(offer => offer.id === 'wood-stone'));
    assert.equal(E.tradeMerchant(state, { offerId: 'wood-stone' }, DATA).ok, true);
    assert.equal(state.resources.stone, 12);
    assert.equal(state.merchantDaily.day, '2026-10-20');
    assert.equal(state.merchantDaily.count, 1);
    const poor = snapshot(state);
    assert.equal(E.tradeMerchant(state, { offerId: 'stone-wood' }, DATA).ok, false);
    assert.equal(snapshot(state), poor);
    assertValid(state);
  });
});

test('new saved ledgers reject invalid land, duplicate tasks, unknown goals and forged daily trade counts', () => {
  const seed = fresh(); correct(seed, 'q0-0');
  for (const mutate of [
    state => { state.landLevel = -1; },
    state => { state.landLevel = 4; },
    state => { state.landLevel = '1'; },
    state => { state.expansionVersion = 2; },
    state => { delete state.dailyTasks; },
    state => { state.dailyTasks.day = '2026-02-30'; },
    state => { state.dailyTasks.answered.push('q0-0'); },
    state => { state.dailyTasks.answered.push('q1-0'); },
    state => { state.dailyTasks.built = {}; },
    state => { state.dailyTasks.built = ['b9999']; },
    state => { state.dailyTasks.claimed = ['quiz3', 'quiz3']; },
    state => { state.dailyTasks.claimed = ['free-money']; },
    state => { state.milestonesClaimed = ['quiz12', 'quiz12']; },
    state => { state.milestonesClaimed = ['free-land']; },
    state => { state.merchantDaily.count = -1; },
    state => { state.merchantDaily.count = 6; },
    state => { state.merchantDaily.day = 'tomorrow'; },
    state => { delete state.merchantDaily; }
  ]) {
    const state = JSON.parse(snapshot(seed)); mutate(state);
    assert.equal(E.validateNation(state, DATA).ok, false);
    const invalid = snapshot(state);
    assert.equal(E.claimDailyTask(state, { taskId: 'quiz3' }, DATA).ok, false);
    assert.equal(snapshot(state), invalid);
  }
});
