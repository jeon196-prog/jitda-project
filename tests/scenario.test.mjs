import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../lib/game-data.mjs';
import PUBLIC_DATA from '../public/game/game-data.mjs';
import DEMO_DATA from '../public/game/demo-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import * as S from '../public/game/scenario-engine.mjs';
import { SCENARIOS, SCENARIO_REWARDS, SCENARIO_REWARD_IDS } from '../public/game/scenario-data.mjs';
import { scenarioHTML } from '../public/game/scenario-ui.mjs';

const snapshot = value => JSON.stringify(value);
const clone = value => JSON.parse(snapshot(value));
// This suite retains the v8 expedition contract. Fixtures emulate saved JSON
// written before the separate access book existed; v2 behavior has its own suite.
const fresh = (era = 7) => {
  const state = E.createNation({ nickname: '역사 친구', nationName: '이어 가는 나라', startEra: era }, DATA);
  delete state.scenarioAccess;
  return state;
};
const progress = (state, id) => S.getScenarios(state, DATA).find(scenario => scenario.id === id);
const answer = (state, era, count) => {
  const oldFixture = !Object.hasOwn(state, 'scenarioAccess');
  for (const question of DATA.questions.filter(item => item.era === era).slice(0, count)) {
    if (!state.mastered.includes(question.id)) assert.equal(E.answerQuestion(state, { questionId: question.id, choice: question.answer }, DATA).ok, true);
  }
  if (oldFixture) delete state.scenarioAccess;
};
const collect = (state, era, count) => {
  if (era < state.era) {
    // These advanced-nation fixtures represent discoveries earned before v9.
    // Seed the old saved record; v9 intentionally forbids new past-era draws.
    const pool = DATA.treasures.filter(item => item.era === era).slice(0, count);
    for (const item of pool) if (!state.treasures.some(owned => owned.id === item.id)) state.treasures.push({id: item.id, foundAt: state.createdAt});
    assert.ok(E.getTreasureProgress(state, DATA, {era}).owned >= count);
    return;
  }
  while (E.getTreasureProgress(state, DATA, { era }).owned < count) {
    const result = E.excavate(state, { era }, DATA, { random: () => 0 });
    assert.equal(result.ok, true, result.message);
  }
};
const exhibit = (state, era, count) => {
  const owned = state.treasures.filter(item => DATA.treasures.find(treasure => treasure.id === item.id)?.era === era);
  for (let slot = 0; slot < count; slot += 1) assert.equal(E.exhibit(state, { treasureId: owned[slot].id, slot }, DATA).ok, true);
};
const build = (state, id) => {
  for (let y = 0; y < E.getGridSize(state); y += 1) for (let x = 0; x < E.getGridSize(state); x += 1) {
    if (state.buildings.some(item => item.x === x && item.y === y)) continue;
    const result = E.build(state, { buildingId: id, x, y, characterId: 'avatar' }, DATA);
    assert.equal(result.ok, true, result.message);
    return result;
  }
  throw new Error('No free village tile');
};
const prepare = (state, scenario) => {
  for (const goal of scenario.objectives) {
    if (goal.kind === 'quiz') answer(state, goal.era, goal.target);
    if (goal.kind === 'treasure') collect(state, goal.era, goal.target);
    if (goal.kind === 'exhibit') { collect(state, goal.era, goal.target); exhibit(state, goal.era, goal.target); }
    if (goal.kind === 'building') {
      const ids = goal.ids || ['tile-house', 'well', 'stone-table'];
      for (const id of ids.slice(0, goal.target)) if (!state.buildings.some(item => item.id === id)) build(state, id);
    }
  }
};
const complete = (state, scenario) => {
  prepare(state, scenario);
  // Snapshot the achievements as an old, already-open expedition, rather than
  // accidentally testing new v2 objectives against the frozen v1 definition.
  delete state.scenarioAccess;
  const beforeScore = E.getScore(state, DATA), beforeResources = clone(state.resources), beforeXp = state.xp;
  assert.equal(E.startScenario(state, { scenarioId: scenario.id }, DATA).ok, true);
  assert.equal(E.claimScenario(state, { scenarioId: scenario.id }, DATA).ok, true);
  assert.deepEqual(state.resources, beforeResources, 'expedition rewards cannot speed up the resource economy');
  assert.equal(state.xp, beforeXp);
  assert.deepEqual(E.getScore(state, DATA), beforeScore, 'decorative rewards cannot change competitive scores');
};

test('all three expeditions use reachable goals and existing historical references', () => {
  assert.equal(SCENARIOS.length, 3);
  const seen = new Set();
  for (const scenario of SCENARIOS) {
    assert.ok(!seen.has(scenario.id));
    assert.equal(scenario.objectives.length, 3);
    assert.ok(DATA.eras.some(era => era.id === scenario.era));
    assert.ok(DATA.treasures.some(treasure => treasure.id === scenario.artifactId));
    const clue = (scenario.clue.kind === 'treasure' ? DATA.treasures : DATA.buildings).find(item => item.id === scenario.clue.id);
    assert.ok(clue.fact && clue.source?.url);
    for (const prerequisite of scenario.unlock.filter(item => item.kind === 'prerequisite')) assert.ok(seen.has(prerequisite.scenarioId));
    const reward = SCENARIO_REWARDS[scenario.rewardId];
    assert.equal(reward.scenarioId, scenario.id);
    assert.ok(reward.title && reward.flagName && reward.pattern);
    seen.add(scenario.id);
  }
  assert.ok(S.getScenarios(fresh(), DATA).every(item => item.available));
  assert.equal(Object.keys(SCENARIO_REWARDS).length, SCENARIOS.length);
});

test('legacy normalization adds an empty journal once and preserves the entire base game', () => {
  const old = fresh();
  answer(old, 0, 12); collect(old, 0, 2); exhibit(old, 0, 1);
  for (const key of ['scenarioVersion', 'scenarioProgress', 'scenarioRewards']) delete old[key];
  const before = snapshot(old), normalized = S.normalizeScenarioState(old);
  assert.equal(snapshot(old), before);
  assert.equal(normalized.scenarioVersion, 1);
  assert.deepEqual(normalized.scenarioProgress, {});
  assert.deepEqual(normalized.scenarioRewards, []);
  for (const key of Object.keys(old)) assert.deepEqual(normalized[key], old[key]);
  assert.deepEqual(S.normalizeScenarioState(normalized), normalized);
  assert.equal(S.validateScenarioState(old, DATA).ok, true);
  const malformed = clone(normalized); delete malformed.scenarioRewards;
  assert.equal(S.validateScenarioState(malformed, DATA).ok, false, 'missing fields in a versioned book are not reset');
});

test('locked, unknown and not-started expeditions cannot be forged through action arguments', () => {
  const state = fresh(0), before = snapshot(state);
  assert.equal(S.startScenario(state, 'bronze-secrets', DATA).ok, false);
  assert.equal(S.startScenario(state, 'goryeo-artisans', DATA).ok, false);
  assert.equal(S.startScenario(state, '__proto__', DATA).ok, false);
  assert.equal(S.startScenario(state, { id: 'bronze-secrets', unlocked: true, current: 99 }, DATA).ok, false);
  assert.equal(S.claimScenario(state, 'bronze-secrets', DATA).ok, false);
  assert.equal(snapshot(state), before);
  const later = fresh(); answer(later, 1, 12);
  assert.equal(progress(later, 'three-kingdoms').unlock.find(item => item.kind === 'quiz').complete, true);
  assert.equal(S.startScenario(later, 'three-kingdoms', DATA).ok, false, 'era and mastery cannot skip the prior expedition');
});

test('the first expedition progresses through live learning, discovery and display records', () => {
  const state = fresh(0);
  answer(state, 0, 6);
  const history = clone(state.activity), lastActive = state.lastActive;
  assert.equal(S.startScenario(state, 'bronze-secrets', DATA).status, 'active');
  assert.deepEqual(state.activity, history, 'the base engine alone owns activity logging');
  assert.equal(state.lastActive, lastActive);
  const started = snapshot(state);
  assert.equal(S.startScenario(state, 'bronze-secrets', DATA).ok, false);
  assert.equal(S.claimScenario(state, 'bronze-secrets', DATA).ok, false);
  assert.equal(snapshot(state), started, 'failed actions leave even migration fields unchanged');
  answer(state, 0, 12); collect(state, 0, 2);
  assert.equal(progress(state, 'bronze-secrets').completedObjectives, 2);
  assert.equal(S.claimScenario(state, 'bronze-secrets', DATA).ok, false);
  exhibit(state, 0, 1);
  assert.equal(progress(state, 'bronze-secrets').status, 'ready');
  const resources = clone(state.resources), score = E.getScore(state, DATA), era = state.era;
  const result = S.claimScenario(state, 'bronze-secrets', DATA);
  assert.equal(result.ok, true);
  assert.equal(result.rewardId, 'bronze-keeper');
  assert.deepEqual(state.scenarioRewards, ['bronze-keeper']);
  assert.equal(state.era, era);
  assert.deepEqual(state.resources, resources);
  assert.deepEqual(E.getScore(state, DATA), score);
  assert.equal(progress(state, 'bronze-secrets').status, 'claimed');
});

test('old advanced nations can claim immediately after starting without discarding achievements', () => {
  const state = fresh(); prepare(state, SCENARIOS[0]);
  const prior = clone(state);
  assert.equal(progress(state, 'bronze-secrets').canStart, true);
  assert.equal(progress(state, 'bronze-secrets').goalsMet, true);
  assert.equal(S.startScenario(state, 'bronze-secrets', DATA).status, 'ready');
  assert.equal(S.claimScenario(state, 'bronze-secrets', DATA).ok, true);
  for (const key of ['era', 'xp', 'resources', 'mastered', 'attempts', 'buildings', 'characters', 'treasures', 'exhibits', 'avatar', 'landLevel', 'activity', 'lastActive']) assert.deepEqual(state[key], prior[key]);
});

test('all three expeditions award once, preserve rewards after redecorating and log once per action', () => {
  const state = fresh();
  for (const scenario of SCENARIOS) {
    complete(state, scenario);
    assert.equal(state.activity[0].type, 'claimScenario');
    assert.equal(state.activity[1].type, 'startScenario');
    assert.equal(state.activity.filter(item => item.type === 'scenarioStart' || item.type === 'scenarioClaim').length, 0);
    const claimed = snapshot(state);
    assert.equal(S.claimScenario(state, scenario.id, DATA).ok, false);
    assert.equal(S.startScenario(state, scenario.id, DATA).ok, false);
    assert.equal(snapshot(state), claimed);
  }
  assert.deepEqual(state.scenarioRewards, SCENARIO_REWARD_IDS);
  assert.equal(S.getScenarioRewards(state).length, 3);
  assert.ok(S.getScenarios(state, DATA).every(item => item.status === 'claimed'));
  for (let slot = 0; slot < 3; slot += 1) if (state.exhibits[slot] !== null) assert.equal(E.exhibit(state, { treasureId: null, slot }, DATA).ok, true);
  const kiln = state.buildings.find(item => item.id === 'kiln');
  assert.equal(E.removeBuilding(state, { uid: kiln.uid }, DATA).ok, true);
  assert.equal(E.validateNation(state, DATA).ok, true);
  assert.deepEqual(state.scenarioRewards, SCENARIO_REWARD_IDS);
  assert.ok(S.getScenarios(state, DATA).every(item => item.claimed));
});

test('each counter counts distinct real records, and current displays count owned era-matching treasures', () => {
  const state = fresh(); answer(state, 0, 1); collect(state, 0, 1);
  state.scenarioAccess = {...S.createScenarioAccess(), entries: {'bronze-secrets': {policyVersion: 1, origin: 'legacy-open', recordedAt: state.createdAt}}};
  const id = state.mastered[0], treasure = state.treasures[0];
  state.mastered.push(id, id, 'made-up-question');
  state.treasures.push(clone(treasure));
  state.exhibits = [treasure.id, treasure.id, 'treasure-baekje-incense'];
  const bronze = progress(state, 'bronze-secrets');
  assert.equal(bronze.objectives.find(item => item.kind === 'quiz').current, 1);
  assert.equal(bronze.objectives.find(item => item.kind === 'treasure').current, 1);
  assert.equal(bronze.objectives.find(item => item.kind === 'exhibit').current, 1);
  state.attempts[id].correct = 0;
  assert.equal(progress(state, 'bronze-secrets').objectives[0].current, 0);
});

test('malformed books, duplicate rewards and reward/progress mismatches are rejected without changes', () => {
  const state = fresh(); complete(state, SCENARIOS[0]);
  const mutations = [
    draft => { draft.scenarioVersion = 2; },
    draft => { draft.scenarioRewards.push('bronze-keeper'); },
    draft => { draft.scenarioRewards.push('invented-reward'); },
    draft => { draft.scenarioRewards = []; },
    draft => { draft.scenarioProgress = {}; },
    draft => { draft.scenarioProgress['unknown-journey'] = { startedAt: new Date().toISOString(), claimedAt: null }; },
    draft => { draft.scenarioProgress['bronze-secrets'].claimedAt = null; },
    draft => { draft.scenarioProgress['bronze-secrets'].startedAt = 'not-a-date'; },
    draft => { draft.scenarioProgress['bronze-secrets'].unlocked = true; }
  ];
  for (const mutate of mutations) {
    const draft = clone(state); mutate(draft);
    assert.equal(S.validateScenarioState(draft, DATA).ok, false);
    const before = snapshot(draft);
    assert.equal(S.claimScenario(draft, 'bronze-secrets', DATA).ok, false);
    assert.equal(snapshot(draft), before);
  }
  const visible = clone(state);
  delete visible.mastered; delete visible.attempts; visible.exhibits = [null, null, null]; visible.buildings = [];
  assert.equal(S.validateScenarioState(visible, PUBLIC_DATA).ok, true, 'schema validation must not re-evaluate past objectives or require private learning history');
});

test('the demo exposes only its playable expedition without pretending later goals are available', () => {
  const state = E.createNation({ nickname: '체험 친구', nationName: '체험 나라' }, DEMO_DATA);
  const scenarios = S.getScenarios(state, DEMO_DATA);
  assert.equal(scenarios[0].available, true);
  assert.equal(scenarios[1].available, false);
  assert.equal(scenarios[2].available, false);
  assert.equal(S.startScenario(state, 'three-kingdoms', DEMO_DATA).ok, false);
});

test('student and teacher journals expose the navigation/action contract and cite existing clues safely', () => {
  const state = fresh(); answer(state, 0, 6);
  state.treasures.push({id: 'treasure-bipa', foundAt: state.createdAt});
  const html = scenarioHTML({ data: PUBLIC_DATA, nation: state });
  assert.match(html, /나의 나라 연대기/);
  assert.match(html, /기본 시나리오 계속하기/);
  assert.match(html, /이전에 달성한 학습·보물·마을 기록도 즉시 인정/);
  assert.match(html, /data-action="scenario-start" data-id="bronze-secrets"/);
  assert.match(html, /data-action="scenario-learn" data-era="0"/);
  assert.match(html, /data-view="treasures" data-era="0"/);
  assert.match(html, /data-view="build" data-filter="all"/);
  assert.match(html, /data-view="garden"/);
  assert.match(html, /data-view="atlas"/);
  for (const tag of html.matchAll(/<button\b[^>]*data-view="(?:garden|treasures|build|atlas)"[^>]*>/g)) assert.match(tag[0], /data-action="nav"/, 'view buttons use the app navigation event contract');
  assert.match(html, /가상 원정/);
  assert.match(html, /국립중앙박물관/);
  const teacher = scenarioHTML({ data: PUBLIC_DATA, nation: null, readOnly: true });
  assert.match(teacher, /선생님 원정 미리보기/);
  assert.match(teacher, /목표 16개/);
  assert.doesNotMatch(teacher, /data-action="scenario-(start|claim|learn)"/);
  assert.doesNotMatch(teacher, /현재 0/);
  const hostile = clone(PUBLIC_DATA), target = hostile.treasures.find(item => item.id === 'treasure-bipa');
  target.name = '<img src=x onerror=alert(1)>'; target.fact = '<script>alert(1)</script>'; target.source.url = 'javascript:alert(1)';
  const escaped = scenarioHTML({ data: hostile, nation: state });
  assert.doesNotMatch(escaped, /<script>|<img src=x|href="javascript:/);
  assert.match(escaped, /&lt;script&gt;/);
});
