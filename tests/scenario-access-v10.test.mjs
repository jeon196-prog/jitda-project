import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import * as S from '../public/game/scenario-engine.mjs';
import {SCENARIOS, SCENARIO_REWARD_IDS} from '../public/game/scenario-data.mjs';

const snapshot = value => JSON.stringify(value);
const newNation = (era = 7) => {
  const state = E.createNation({nickname: '가상 원정 검사', nationName: '배움의 전시 정원', startEra: era}, DATA);
  state.scenarioAccess = S.createScenarioAccess();
  return state;
};
const rawLegacy = () => {const state = newNation(); delete state.scenarioAccess; return state;};
const progress = (state, id) => S.getScenarios(state, DATA).find(item => item.id === id);
const seedOldLearning = (state, era, count) => {
  for (const question of DATA.questions.filter(item => item.era === era).slice(0, count)) {
    state.mastered.push(question.id);
    state.attempts[question.id] = {count: 1, wrong: 0, correct: 1, lastRewardDay: '2026-10-19'};
  }
};
const learn = (state, era, count) => {
  for (const question of DATA.questions.filter(item => item.era === era).slice(0, count)) {
    if (!state.mastered.includes(question.id)) assert.equal(E.answerQuestion(state, {questionId: question.id, choice: question.answer}, DATA).ok, true);
  }
  assert.equal(S.recordScenarioAccess(state, DATA).ok, true);
};
function build(state, id) {
  if (state.buildings.some(item => item.id === id)) return;
  for (let y = 0; y < E.getGridSize(state); y++) for (let x = 0; x < E.getGridSize(state); x++) {
    if (state.buildings.some(item => item.x === x && item.y === y)) continue;
    const result = E.build(state, {buildingId: id, x, y, characterId: 'crew'}, DATA);
    assert.equal(result.ok, true, `${id}: ${result.message}`);
    return;
  }
  assert.fail('검사용 마을의 빈 땅이 없습니다.');
}
function prepareNewGoals(state, scenario) {
  for (const goal of scenario.objectives) {
    if (goal.kind === 'quiz') learn(state, goal.era, goal.target);
    if (goal.kind === 'building') {
      const candidates = goal.ids || DATA.buildings.filter(item => !item.requiredTreasureId && item.requirement <= 3 && (goal.scope === 'village' ? item.era <= state.era : item.era === goal.era)).map(item => item.id);
      for (const id of candidates) {
        const current = progress(state, scenario.id).objectives.find(item => item.label === goal.label);
        if (current.complete) break;
        build(state, id);
      }
      assert.equal(progress(state, scenario.id).objectives.find(item => item.label === goal.label).complete, true, goal.label);
    }
  }
}

test('old open, active and completed expeditions keep their exact v1 goals, rewards and saved fields', () => {
  const old = rawLegacy();
  seedOldLearning(old, 0, 6);
  old.scenarioProgress['three-kingdoms'] = {startedAt: old.createdAt, claimedAt: null};
  old.scenarioProgress['goryeo-artisans'] = {startedAt: old.createdAt, claimedAt: old.createdAt};
  old.scenarioRewards = ['celadon-artisan'];
  const before = structuredClone(old), normalized = S.normalizeScenarioState(old, DATA);
  assert.deepEqual(old, before, 'normalization is read-only');
  for (const [key, value] of Object.entries(old)) assert.deepEqual(normalized[key], value, key);
  assert.deepEqual(Object.values(normalized.scenarioAccess.entries).map(entry => entry.origin), ['legacy-open', 'legacy-started', 'legacy-claimed']);
  assert.ok(Object.values(normalized.scenarioAccess.entries).every(entry => entry.policyVersion === 1));
  for (const definition of SCENARIOS) {
    const actual = progress(normalized, definition.id);
    assert.equal(actual.policyVersion, 1);
    assert.equal(actual.unlocked, true);
    for (const [index, goal] of definition.objectives.entries()) {
      for (const [key, value] of Object.entries(goal)) assert.deepEqual(actual.objectives[index][key], value, `${definition.id}: ${key}`);
    }
    assert.equal(actual.rewardId, definition.rewardId);
  }
  const reloaded = JSON.parse(snapshot(normalized));
  reloaded.mastered = []; reloaded.attempts = {};
  assert.ok(S.getScenarios(reloaded, DATA).every(item => item.unlocked), 'later changes never relock earned access');
  assert.deepEqual(S.normalizeScenarioState(reloaded, DATA).scenarioAccess, normalized.scenarioAccess);
});

test('old locked expeditions and new students use 10/12/14 unlocks while new grants persist', () => {
  const old = rawLegacy(); seedOldLearning(old, 0, 5);
  const state = S.normalizeScenarioState(old, DATA);
  assert.deepEqual(state.scenarioAccess.entries, {});
  assert.deepEqual(S.getScenarios(state, DATA).map(item => item.unlock.find(goal => goal.kind === 'quiz').target), [10, 12, 14]);
  learn(state, 0, 9);
  assert.equal(progress(state, 'bronze-secrets').unlocked, false);
  learn(state, 0, 10);
  assert.equal(state.scenarioAccess.entries['bronze-secrets'].policyVersion, 2);
  const access = structuredClone(state.scenarioAccess);
  const reloaded = JSON.parse(snapshot(state));
  reloaded.mastered = []; reloaded.attempts = {};
  assert.equal(progress(reloaded, 'bronze-secrets').unlocked, true);
  assert.deepEqual(S.normalizeScenarioState(reloaded, DATA).scenarioAccess, access);
  assert.equal(progress(reloaded, 'three-kingdoms').unlocked, false, 'prior completion remains required');
});

test('the cutover does not move an active v1 expedition to the new building objectives', () => {
  const old = rawLegacy();
  old.scenarioProgress['bronze-secrets'] = {startedAt: old.createdAt, claimedAt: null};
  seedOldLearning(old, 0, 12);
  old.treasures = DATA.treasures.filter(item => item.era === 0).slice(0, 2).map(item => ({id: item.id, foundAt: old.createdAt}));
  old.exhibits = [old.treasures[0].id, null, null];
  const state = S.normalizeScenarioState(old, DATA);
  const before = structuredClone({resources: state.resources, era: state.era, mastered: state.mastered, attempts: state.attempts, buildings: state.buildings, treasures: state.treasures});
  assert.equal(progress(state, 'bronze-secrets').policyVersion, 1);
  assert.equal(progress(state, 'bronze-secrets').canClaim, true);
  assert.equal(S.claimScenario(state, 'bronze-secrets', DATA).ok, true);
  assert.deepEqual({resources: state.resources, era: state.era, mastered: state.mastered, attempts: state.attempts, buildings: state.buildings, treasures: state.treasures}, before);
  assert.equal(progress(state, 'bronze-secrets').claimed, true);
  assert.equal(progress(state, 'bronze-secrets').rewardId, 'bronze-keeper');
});

test('a new class starting in the last era can finish every v2 expedition without any past-era draw', () => {
  const state = newNation();
  // Reachability fixture, not an economy simulation: building funds are wholly
  // synthetic. Every learning/start/build/claim still uses the actual engine.
  for (const key of Object.keys(state.resources)) state.resources[key] = 20_000;
  const originalDefinitions = snapshot(SCENARIOS);
  for (const definition of SCENARIOS) {
    const scenario = progress(state, definition.id);
    assert.equal(scenario.policyVersion, 2);
    assert.equal(scenario.objectives.some(goal => ['treasure', 'exhibit', 'production'].includes(goal.kind)), false);
    prepareNewGoals(state, scenario);
    assert.equal(S.recordScenarioAccess(state, DATA).ok, true);
    const before = structuredClone({resources: state.resources, xp: state.xp, treasures: state.treasures});
    assert.equal(E.startScenario(state, {scenarioId: definition.id}, DATA).ok, true);
    assert.equal(E.claimScenario(state, {scenarioId: definition.id}, DATA).ok, true);
    assert.deepEqual({resources: state.resources, xp: state.xp, treasures: state.treasures}, before, 'titles and flags add no new resource income');
    const claimed = snapshot(state);
    assert.equal(E.claimScenario(state, {scenarioId: definition.id}, DATA).ok, false);
    assert.equal(snapshot(state), claimed, 'repeat claims cannot alter any saved fields');
  }
  assert.deepEqual(state.scenarioRewards, SCENARIO_REWARD_IDS);
  assert.equal(state.treasures.length, 0);
  assert.equal(E.getTreasureProgress(state, DATA, {era: 0}).canExcavate, false);
  assert.equal(state.production.completedCount, 0);
  assert.equal(snapshot(SCENARIOS), originalDefinitions, 'v1 source contracts stay frozen');
  assert.equal(E.validateNation(JSON.parse(snapshot(state)), DATA).ok, true);
});

test('damaged or forged access books reject actions instead of resetting rights or changing objectives', () => {
  const state = newNation(); learn(state, 0, 10);
  for (const edit of [
    item => {delete item.scenarioAccess.entries;},
    item => {item.scenarioAccess.version = 99;},
    item => {item.scenarioAccess.currentPolicy = 1;},
    item => {item.scenarioAccess.entries.unknown = {policyVersion: 2, origin: 'earned', recordedAt: state.createdAt};},
    item => {item.scenarioAccess.entries['bronze-secrets'].policyVersion = 9;},
    item => {item.scenarioAccess.entries['bronze-secrets'].origin = 'legacy-open';},
    item => {item.scenarioAccess.entries['bronze-secrets'].recordedAt = 'tomorrow';},
    item => {item.scenarioAccess.entries['bronze-secrets'].reward = {wood: 999};}
  ]) {
    const copy = structuredClone(state); edit(copy);
    assert.equal(S.validateScenarioState(copy, DATA).ok, false);
    const before = snapshot(copy);
    assert.equal(S.startScenario(copy, 'bronze-secrets', DATA).ok, false);
    assert.equal(S.recordScenarioAccess(copy, DATA).ok, false);
    assert.equal(snapshot(copy), before);
  }
  const active = newNation(); learn(active, 0, 10);
  assert.equal(S.startScenario(active, 'bronze-secrets', DATA).ok, true);
  delete active.scenarioAccess.entries['bronze-secrets'];
  const before = snapshot(active);
  assert.equal(S.validateScenarioState(active, DATA).ok, false);
  assert.equal(S.recordScenarioAccess(active, DATA).ok, false);
  assert.equal(snapshot(active), before, 'a deleted active contract cannot be replaced by new objectives');
});
