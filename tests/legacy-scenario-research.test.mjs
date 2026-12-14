import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {SCENARIOS} from '../public/game/scenario-data.mjs';
import {getScenarios} from '../public/game/scenario-engine.mjs';
import {validateLegacyScenarioResearch} from '../public/game/legacy-scenario-research.mjs';

const q3 = DATA.questions.filter(q => q.era === 3);
const answer = (state, q, choice = q.answer) => E.answerQuestion(state, {questionId: q.id, choice}, DATA);
const oldNation = ({started = true, ownedCount = 2} = {}) => {
  const state = E.createNation({nickname: '기존 가상 학생', nationName: '원정을 잇는 나라', startEra: 4}, DATA);
  delete state.scenarioAccess; // Seed the following records as a pre-v10 save.
  Object.keys(state.resources).forEach(key => {state.resources[key] = 2000;});
  for (const scenario of SCENARIOS.slice(0, 2)) {
    state.scenarioProgress[scenario.id] = {startedAt: state.createdAt, claimedAt: state.createdAt};
    state.scenarioRewards.push(scenario.rewardId);
  }
  for (const q of q3.slice(0, 8)) answer(state, q);
  if (started) state.scenarioProgress['goryeo-artisans'] = {startedAt: state.createdAt, claimedAt: null};
  state.treasures = DATA.treasures.filter(item => item.era === 3).slice(0, ownedCount).map(item => ({id: item.id, foundAt: state.createdAt}));
  delete state.legacyScenarioResearch;
  delete state.scenarioAccess; // This fixture is a v8 save, before the access book.
  return state;
};

test('cutover snapshots only previously opened or active expeditions without changing old records or resources', () => {
  for (const started of [true, false]) {
    const old = oldNation({started}), before = JSON.stringify(old);
    const noCatalog = E.normalizeNation(old);
    assert.equal(Object.hasOwn(noCatalog, 'legacyScenarioResearch'), false, 'a catalog-free read cannot erase a legacy entitlement');
    const normalized = E.normalizeNation(old, DATA);
    assert.deepEqual(normalized.legacyScenarioResearch.entitlements, ['goryeo-artisans']);
    assert.equal(normalized.legacyScenarioResearch.entries['goryeo-artisans'].grantLimit, 1);
    for (const key of Object.keys(old)) assert.deepEqual(normalized[key], old[key], key);
    assert.equal(JSON.stringify(old), before);
    assert.equal(E.validateNation(normalized, DATA).ok, true);
    const info = E.getLegacyScenarioRecovery(normalized, DATA);
    assert.equal(info.length, 1); assert.equal(info[0].remaining, 1); assert.equal(info[0].progress, 0);
    assert.equal(JSON.stringify(info).includes('treasure-'), false);
  }
});

test('new players and expeditions opened after cutover never gain old-era investigation rights', () => {
  const newNation = oldNation();
  newNation.legacyScenarioResearch = {version: 1, entitlements: [], entries: {}};
  assert.deepEqual(E.getLegacyScenarioRecovery(newNation, DATA), []);
  const unopened = oldNation({started: false});
  delete unopened.scenarioProgress['three-kingdoms'];
  unopened.scenarioRewards = [SCENARIOS[0].rewardId];
  const migrated = E.normalizeNation(unopened, DATA);
  assert.deepEqual(migrated.legacyScenarioResearch.entitlements, []);
  assert.equal(E.claimScenarioResearch(migrated, {scenarioId: 'goryeo-artisans', reward: {excavation: 999}}, DATA).ok, false);
});

test('three distinct eligible old-era answers and three real stamps reveal one deterministic missing artifact, once', () => {
  const state = E.normalizeNation(oldNation(), DATA), originalTreasures = structuredClone(state.treasures);
  const originalGoals = structuredClone(getScenarios(state, DATA).find(item => item.id === 'goryeo-artisans').objectives);
  assert.equal(E.excavate(state, {era: 3}, DATA).ok, false, 'the general past-era draw remains closed');
  const snapshots = () => JSON.stringify(state);
  const before = snapshots();
  assert.equal(E.claimScenarioResearch(state, {scenarioId: 'goryeo-artisans'}, DATA).ok, false);
  assert.equal(snapshots(), before);
  assert.equal(answer(state, q3[0]).scenarioResearchProgress.progressed, false, 'already rewarded today');
  assert.equal(answer(state, q3[8], (q3[8].answer + 1) % 4).scenarioResearchProgress.progressed, false);
  assert.equal(answer(state, DATA.questions.find(q => q.era === 4)).scenarioResearchProgress.progressed, false);
  for (const [i, q] of q3.slice(8, 11).entries()) {
    const earned = answer(state, q);
    assert.equal(earned.scenarioResearchProgress.progress, i + 1);
    assert.equal(earned.reward.excavation, 1, 'proof does not add draw currency');
    assert.equal(answer(state, q).scenarioResearchProgress.progressed, false);
  }
  state.resources.excavation = 2;
  const poor = snapshots();
  assert.equal(E.claimScenarioResearch(state, {scenarioId: 'goryeo-artisans'}, DATA).ok, false);
  assert.equal(snapshots(), poor);
  state.resources.excavation = 3;
  const total = state.treasures.length;
  const found = E.claimScenarioResearch(state, {scenarioId: 'goryeo-artisans', treasureId: 'treasure-hunminjeongeum', cost: {}}, DATA);
  assert.equal(found.ok, true, found.message);
  assert.equal(found.treasureId, DATA.treasures.filter(item => item.era === 3)[2].id);
  assert.equal(state.resources.excavation, 0);
  assert.equal(state.treasures.length, total + 1);
  for (const item of originalTreasures) assert.deepEqual(state.treasures.find(t => t.id === item.id), item);
  assert.deepEqual(E.getLegacyScenarioRecovery(state, DATA), []);
  const saved = snapshots();
  assert.equal(E.claimScenarioResearch(state, {scenarioId: 'goryeo-artisans'}, DATA).ok, false);
  assert.equal(snapshots(), saved);
  assert.equal(E.validateNation(JSON.parse(saved), DATA).ok, true);
  const goals = getScenarios(state, DATA).find(item => item.id === 'goryeo-artisans').objectives;
  assert.deepEqual(goals.map(({current, complete, progress, currentLabel, ...rest}) => rest), originalGoals.map(({current, complete, progress, currentLabel, ...rest}) => rest), 'authored objectives and final reward are unchanged');
});

test('completed, current-era and already-sufficient legacy objectives expose no recovery card', () => {
  const full = E.normalizeNation(oldNation({ownedCount: 3}), DATA);
  assert.deepEqual(E.getLegacyScenarioRecovery(full, DATA), []);
  const current = oldNation(); current.era = 3;
  assert.deepEqual(E.getLegacyScenarioRecovery(E.normalizeNation(current, DATA), DATA), []);
  const completed = oldNation();
  completed.scenarioProgress['goryeo-artisans'].claimedAt = completed.createdAt;
  completed.scenarioRewards.push(SCENARIOS[2].rewardId);
  assert.deepEqual(E.normalizeNation(completed, DATA).legacyScenarioResearch.entitlements, []);
});

test('damaged versioned investigation ledgers cannot reset rights, invent progress or duplicate proof', () => {
  const state = E.normalizeNation(oldNation(), DATA); answer(state, q3[8]);
  for (const edit of [
    s => {delete s.legacyScenarioResearch.entries;},
    s => {s.legacyScenarioResearch.version = 2;},
    s => {s.legacyScenarioResearch.entitlements.push('goryeo-artisans');},
    s => {s.legacyScenarioResearch.entries['goryeo-artisans'].grantLimit = 4;},
    s => {s.legacyScenarioResearch.entries['goryeo-artisans'].learning.push(...s.legacyScenarioResearch.entries['goryeo-artisans'].learning);},
    s => {s.legacyScenarioResearch.entries['goryeo-artisans'].claims = [null];}
  ]) {
    const copy = structuredClone(state); edit(copy);
    assert.equal(validateLegacyScenarioResearch(copy, DATA).ok, false);
    const before = JSON.stringify(copy);
    assert.equal(E.claimScenarioResearch(copy, {scenarioId: 'goryeo-artisans'}, DATA).ok, false);
    assert.equal(JSON.stringify(copy), before);
  }
});
