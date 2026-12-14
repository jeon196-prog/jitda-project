import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/game/civ-engine.mjs';
import * as D from '../public/game/development-engine.mjs';
import { DEVELOPMENT_CONFIG, PRODUCTION_POLICIES } from '../public/game/development-config.mjs';
import DATA from '../lib/game-data.mjs';

const fresh = () => D.normalizeDevelopmentState(E.createNation({ nickname: '개발 검증', nationName: '가상 학습 나라' }, DATA));
const sum = bag => Object.values(bag).reduce((value, amount) => value + amount, 0);
const today = '2026-10-20';
function learn(state, index, options = {}) {
  const question = DATA.questions[index], day = options.day || today;
  if (!state.mastered.includes(question.id)) state.mastered.push(question.id);
  state.attempts[question.id] = { count: 1, correct: 1, wrong: 0 };
  const reward = options.reward || { wood: 14, grain: 12 };
  const result = D.applyProductionLearning(state, { questionId: question.id, rewardType: options.rewardType || 'first', day, reward }, DATA);
  for (const [resource, amount] of Object.entries(reward)) state.resources[resource] += amount;
  return { result, reward };
}
function addBuilding(state, id) {
  const uid = `b${state.nextBuildingId++}`;
  state.buildings.push({ uid, id, x: 0, y: 0, level: 1, paidCost: {} });
  return uid;
}
function start(state, recipeId = 'harvest', buildingUid = 'b2') {
  const result = D.startProduction(state, { recipeId, buildingUid }, DATA);
  assert.equal(result.ok, true, result.message);
  return result.orderId;
}

test('optional normalization preserves all old records and unknown extension fields without mutating the source', () => {
  const old = E.createNation({ nickname: '가상 학생', nationName: '원래 나라' }, DATA);
  delete old.development; delete old.production;
  old.unknownFuture = { keep: ['all', 42] };
  const before = JSON.stringify(old), normalized = D.normalizeDevelopmentState(old);
  assert.equal(JSON.stringify(old), before);
  const { development, production, ...existing } = normalized;
  assert.deepEqual(existing, old);
  assert.deepEqual(development.levels, { agriculture: 0, technology: 0, culture: 0 });
  assert.equal(production.order, null);
  assert.deepEqual(D.normalizeDevelopmentState(normalized), normalized);
  assert.equal(D.validateDevelopmentState(normalized, DATA).ok, true);
});

test('partly deleted or malformed books are rejected instead of resetting order and receipt state', () => {
  for (const mutate of [state => delete state.production.nextId, state => { state.production.receipts = {}; }, state => delete state.development.levels.agriculture, state => { state.production = null; }]) {
    const state = fresh(); mutate(state);
    assert.equal(D.validateDevelopmentState(state, DATA).ok, false);
    const before = JSON.stringify(state);
    assert.equal(D.startProduction(state, { recipeId: 'harvest', buildingUid: 'b2' }, DATA).ok, false);
    assert.equal(JSON.stringify(state), before);
  }
});

test('a voluntary investment charges its published cost, grows the city immediately and preserves progress', () => {
  const state = fresh(), oldMastered = [...state.mastered], oldBuildings = JSON.stringify(state.buildings), oldEra = state.era;
  const quote = D.getDevelopmentStatus(state, DATA).tracks[0].next;
  const before = { ...state.resources };
  assert.equal(D.investDevelopment(state, { trackId: 'agriculture' }, DATA).ok, true);
  for (const resource of Object.keys(before)) assert.equal(state.resources[resource], before[resource] - (quote.cost[resource] || 0));
  const status = D.getDevelopmentStatus(state, DATA);
  assert.equal(status.visualLevel, 1);
  assert.equal(status.totalLevels, 1);
  assert.equal(status.bonuses.farmDiscountPercent, 2);
  assert.equal(status.bonuses.cultureScore, 10);
  assert.deepEqual(state.mastered, oldMastered);
  assert.equal(JSON.stringify(state.buildings), oldBuildings);
  assert.equal(state.era, oldEra);
});

test('later investments respect eras and funds; maximum levels have fixed bounded benefits', () => {
  const state = fresh(); state.era = 7;
  for (const key of Object.keys(state.resources)) state.resources[key] = 10000;
  for (const track of DEVELOPMENT_CONFIG.tracks) for (let level = 0; level < track.stages.length; level++) assert.equal(D.investDevelopment(state, { trackId: track.id }, DATA).ok, true);
  assert.deepEqual(D.getDevelopmentBonuses(state), { buildDiscountPercent: 3, farmDiscountPercent: 6, cultureDiscountPercent: 6, cultureScore: 90, cityStage: 3 });
  const before = JSON.stringify(state);
  assert.equal(D.investDevelopment(state, { trackId: 'agriculture' }, DATA).ok, false);
  assert.equal(JSON.stringify(state), before);
  const early = fresh(); early.development.levels.agriculture = 1;
  assert.equal(D.investDevelopment(early, { trackId: 'agriculture' }, DATA).ok, false);
});

test('production starts at exactly one owned eligible workshop and charges materials once', () => {
  const state = fresh(), before = { ...state.resources };
  assert.equal(D.startProduction(state, { recipeId: 'tools', buildingUid: 'b1' }, DATA).ok, false);
  const id = start(state);
  assert.equal(state.resources.wood, before.wood - 6);
  assert.equal(state.resources.grain, before.grain - 6);
  assert.equal(D.hasActiveProductionAt(state, 'b2'), true);
  const accepted = JSON.stringify(state);
  assert.equal(D.startProduction(state, { recipeId: 'harvest', buildingUid: 'b2' }, DATA).ok, false);
  assert.equal(JSON.stringify(state), accepted);
  assert.equal(D.getProductionStatus(state, DATA).order.id, id);
});

test('wrong answers, unrewarded repeats, invalid questions and duplicate daily questions do not copy work', () => {
  const state = fresh(); start(state);
  const noWork = D.applyProductionLearning(state, { questionId: DATA.questions[0].id, rewardType: 'none', day: today, reward: { wood: 14 } }, DATA);
  assert.equal(noWork.progressed, false);
  assert.equal(learn(state, 0).result.progressed, true);
  assert.equal(learn(state, 0).result.progressed, false);
  assert.equal(learn(state, 1, { rewardType: 'none' }).result.progressed, false);
  assert.equal(state.production.order.progress, 1);
  assert.equal(state.production.order.deferredWood, 4);
});

test('a next-day rewarded review can help one order; no same-day labor can move to a second order', () => {
  const state = fresh(); const id = start(state);
  learn(state, 0); learn(state, 1); learn(state, 2);
  assert.equal(D.claimProduction(state, { orderId: id }, DATA).ok, true);
  start(state);
  assert.equal(learn(state, 0, { rewardType: 'review' }).result.progressed, false);
  assert.equal(learn(state, 0, { rewardType: 'review', day: '2026-10-21' }).result.progressed, true);
});

test('three accepted answers produce one conserved material budget and collecting is idempotent', () => {
  const state = fresh(), before = sum(state.resources), id = start(state);
  for (let index = 0; index < 3; index++) learn(state, index);
  const status = D.getProductionStatus(state, DATA);
  assert.equal(status.order.status, 'ready');
  assert.deepEqual(status.order.output, { grain: 24 });
  assert.equal(status.order.percent, 100);
  assert.equal(D.claimProduction(state, { orderId: id }, DATA).ok, true);
  assert.equal(sum(state.resources) - before, 3 * (14 + 12));
  const once = JSON.stringify(state);
  assert.equal(D.claimProduction(state, { orderId: id }, DATA).ok, false);
  assert.equal(JSON.stringify(state), once);
  assert.equal(state.production.completedCount, 1);
});

test('part-completed cancellation refunds every invested and deferred material exactly once', () => {
  const state = fresh(), before = { ...state.resources }, id = start(state);
  learn(state, 0);
  const result = D.cancelProduction(state, { orderId: id }, DATA);
  assert.equal(result.ok, true);
  assert.deepEqual(result.refund, { wood: 10, grain: 6 });
  assert.equal(state.resources.wood, before.wood + 14);
  assert.equal(state.resources.grain, before.grain + 12);
  assert.equal(D.hasActiveProductionAt(state, 'b2'), false);
  const after = JSON.stringify(state);
  assert.equal(D.cancelProduction(state, { orderId: id }, DATA).ok, false);
  assert.equal(JSON.stringify(state), after);
});

test('completed cancellation and stale requests cannot claim a later order', () => {
  const state = fresh(), id = start(state);
  for (let index = 0; index < 3; index++) learn(state, index);
  assert.equal(D.cancelProduction(state, { orderId: id }, DATA).ok, true);
  const nextId = start(state);
  assert.notEqual(nextId, id);
  const before = JSON.stringify(state);
  assert.equal(D.claimProduction(state, { orderId: id }, DATA).ok, false);
  assert.equal(D.cancelProduction(state, { orderId: id }, DATA).ok, false);
  assert.equal(JSON.stringify(state), before);
});

test('an order retains its original era resource and materials through era advancement and reload', () => {
  let state = fresh(); const uid = addBuilding(state, 'bronze'), id = start(state, 'tools', uid);
  state.era = 1;
  state = JSON.parse(JSON.stringify(state));
  for (let index = 0; index < 3; index++) learn(state, index);
  assert.deepEqual(state.production.order.output, { wood: 24 });
  assert.equal(D.validateDevelopmentState(state, DATA).ok, true);
  assert.equal(D.claimProduction(state, { orderId: id }, DATA).ok, true);
});

test('a future smaller quiz reward is deferred safely without negative resources or invented output', () => {
  const state = fresh(), id = start(state);
  for (let index = 0; index < 3; index++) assert.equal(learn(state, index, { reward: { wood: 2, grain: 1 } }).result.deferredWood, 2);
  assert.deepEqual(state.production.order.output, { grain: 18 });
  assert.equal(D.validateDevelopmentState(state, DATA).ok, true);
  assert.equal(D.claimProduction(state, { orderId: id }, DATA).ok, true);
});

test('every production recipe preserves exact resource-count supply and only the chosen building works', () => {
  for (const recipe of PRODUCTION_POLICIES[1].recipes) {
    const state = fresh(); state.era = 7;
    const uid = addBuilding(state, recipe.buildingIds[0]), before = sum(state.resources), id = start(state, recipe.id, uid);
    for (let index = 0; index < 3; index++) learn(state, index);
    assert.equal(state.production.order.progress, 3);
    assert.equal(D.claimProduction(state, { orderId: id }, DATA).ok, true);
    assert.equal(sum(state.resources) - before, 78, recipe.id);
  }
});

test('tampering with production output or removing an in-flight workshop fails validation', () => {
  for (const mutate of [state => { state.production.order.output.grain += 1; }, state => { state.buildings = state.buildings.filter(item => item.uid !== 'b2'); }, state => { state.production.order.progress = 3; state.production.order.status = 'ready'; }, state => { state.production.receipts = {}; }]) {
    const state = fresh(); start(state); mutate(state);
    assert.equal(D.validateDevelopmentState(state, DATA).ok, false);
    const before = JSON.stringify(state);
    assert.equal(D.claimProduction(state, { orderId: state.production.order.id }, DATA).ok, false);
    assert.equal(JSON.stringify(state), before);
  }
});

test('cancel and claim fail atomically at the resource integer limit without losing the order', () => {
  for (const action of ['cancel', 'claim']) {
    const state = fresh(), id = start(state);
    if (action === 'claim') for (let index = 0; index < 3; index++) learn(state, index);
    state.resources.grain = 1_000_000_000;
    const before = JSON.stringify(state), result = action === 'claim' ? D.claimProduction(state, { orderId: id }, DATA) : D.cancelProduction(state, { orderId: id }, DATA);
    assert.equal(result.ok, false);
    assert.equal(JSON.stringify(state), before);
  }
});
