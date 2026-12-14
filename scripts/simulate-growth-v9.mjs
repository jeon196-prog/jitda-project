/** Reproducible offline economy inspection. No HTTP, DB or production writes. */
import assert from 'node:assert/strict';
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import * as E from '../public/game/civ-engine.mjs';
import FULL_DATA from '../lib/game-data.mjs';
// Keep the original 192-question economy path comparable; optional exploration is audited separately.
const DATA={...FULL_DATA,questions:FULL_DATA.questions.filter(q=>q.learningTrack!=='exploration')};
import * as Development from '../public/game/development-engine.mjs';
import * as Treasures from '../public/game/treasure-effects.mjs';
import { getCharacterEffect } from '../public/game/character-effects.mjs';
import { HIDDEN_MISSIONS } from '../public/game/hidden-missions-config.mjs';
import { getHiddenMissionStatus } from '../public/game/hidden-missions.mjs';

const args = Object.fromEntries(process.argv.slice(2).filter(value => value.startsWith('--') && value.includes('=')).map(value => { const at = value.indexOf('='); return [value.slice(2, at), value.slice(at + 1)]; }));
const baselineRoot = args['baseline-root'] ? path.resolve(args['baseline-root']) : fileURLToPath(new URL('../../map-v7/', import.meta.url));
const baselineEngine = await import(pathToFileURL(path.join(baselineRoot, 'public/game/civ-engine.mjs')).href);
const baselineData = (await import(pathToFileURL(path.join(baselineRoot, 'lib/game-data.mjs')).href)).default;
const baselineTreasures = await import(pathToFileURL(path.join(baselineRoot, 'public/game/treasure-effects.mjs')).href);
const materialKeys = ['wood', 'grain', 'stone', 'metal', 'celadon', 'coin', 'paper', 'energy'];
const sum = bag => Object.values(bag).reduce((sum, value) => sum + value, 0);
const clone = value => JSON.parse(JSON.stringify(value));
const add = (target, bag) => { for (const [key, value] of Object.entries(bag || {})) target[key] = (target[key] || 0) + value; };
const assertOK = result => assert.equal(result?.ok, true, result?.message);
const oldNow = Date.now;
let simulatedDay = 0;
Date.now = () => Date.parse('2026-10-20T03:00:00Z') + simulatedDay * 86_400_000;

function fresh(engine, data, era = 0) { return engine.createNation({ nickname: '가상 검증자', nationName: '검증용 나라', startEra: era }, data); }
function collectionFixture(engine, data, era) {
  const state = fresh(engine, data, era);
  state.characters = data.characters.filter(item => item.era <= era).map(item => ({ id: item.id, level: 1, copies: 1 }));
  state.treasures = data.treasures.filter(item => item.era <= era).map(item => ({ id: item.id, foundAt: '2026-10-20T00:00:00.000Z' }));
  state.activeCharacterId = 'avatar';
  return state;
}

function maxTreasureLoadout(state, data, treasureModule) {
  const items = data.treasures.filter(item => item.era <= state.era), pairs = new Map();
  const inspect = ids => {
    state.exhibits = [...ids, null, null, null].slice(0, 3);
    const bonus = treasureModule.getTreasureBonuses(state, data), key = `${bonus.grainBonus}:${bonus.currencyBonus}`;
    if (!pairs.has(key)) pairs.set(key, { grain: bonus.grainBonus, currency: bonus.currencyBonus, exhibits: [...state.exhibits] });
  };
  inspect([]);
  for (let a = 0; a < items.length; a++) {
    inspect([items[a].id]);
    for (let b = a + 1; b < items.length; b++) {
      inspect([items[a].id, items[b].id]);
      for (let c = b + 1; c < items.length; c++) inspect([items[a].id, items[b].id, items[c].id]);
    }
  }
  const options = [...pairs.values()], best = options.sort((a, b) => b.grain + b.currency - a.grain - a.currency)[0];
  return { ...best, maxGrain: Math.max(...options.map(value => value.grain)), maxCurrency: Math.max(...options.map(value => value.currency)) };
}

function answerReward(engine, state, data, question, review = false) {
  const draft = clone(state);
  if (review) {
    draft.mastered = [question.id];
    draft.attempts = { [question.id]: { count: 1, correct: 1, wrong: 0, lastRewardDay: '2026-10-19' } };
  }
  const result = engine.answerQuestion(draft, { questionId: question.id, choice: question.answer }, data);
  assertOK(result);
  return result.reward;
}

function incomeTable(engine, data, treasureModule, withCharacters) {
  return data.eras.map(era => {
    const question = data.questions.find(question => question.era === era.id), neutral = fresh(engine, data, era.id);
    neutral.activeCharacterId = 'avatar';
    const owned = collectionFixture(engine, data, era.id), treasure = maxTreasureLoadout(owned, data, treasureModule);
    owned.exhibits = treasure.exhibits;
    let character = { id: 'avatar', grainBonus: 0, currencyBonus: 0 };
    if (withCharacters) for (const item of owned.characters) {
      const candidate = getCharacterEffect(owned, item.id, data);
      if (candidate.grainBonus + candidate.currencyBonus > character.grainBonus + character.currencyBonus) character = candidate;
    }
    owned.activeCharacterId = character.id;
    const treasureOnly = clone(owned); treasureOnly.activeCharacterId = 'avatar';
    const characterOnly = clone(owned); characterOnly.exhibits = [null, null, null];
    return { era: era.id, name: era.name, currency: era.currency, questionCount: data.questions.filter(question => question.era === era.id).length,
      first: answerReward(engine, neutral, data, question), review: answerReward(engine, neutral, data, question, true),
      characterOnlyFirst: answerReward(engine, characterOnly, data, question), characterOnlyReview: answerReward(engine, characterOnly, data, question, true),
      treasureBestCombinedFirst: answerReward(engine, treasureOnly, data, question), treasureBestCombinedReview: answerReward(engine, treasureOnly, data, question, true),
      treasureAndCharacterBestFirst: answerReward(engine, owned, data, question), treasureAndCharacterBestReview: answerReward(engine, owned, data, question, true),
      treasureMaxGrain: treasure.maxGrain, treasureMaxCurrency: treasure.maxCurrency, treasureCombinedBonus: { grain: treasure.grain, currency: treasure.currency },
      activeCharacterId: character.id, activeCharacterBonus: { grain: character.grainBonus, currency: character.currencyBonus },
      note: '최대 조합은 해당 시대까지 인물·보물을 전부 보유한 합성 상태의 상한 점검이며 정상 플레이의 기대 수입이 아님. 보물 슬롯은 실제 세 칸만 사용.' };
  });
}

function freeTile(state, engine) {
  for (let y = 0; y < engine.getGridSize(state); y++) for (let x = 0; x < engine.getGridSize(state); x++) if (!state.buildings.some(item => item.x === x && item.y === y)) return { x, y };
  throw Error('검증용 마을에 빈 칸이 없습니다.');
}

function run(engine, data, optional = false, sets = false) {
  const state = fresh(engine, data), eraRows = [], ledger = { quiz: {}, tasks: {}, milestones: {}, advancement: {}, construction: {}, expansion: {}, investment: {}, productionInput: {}, productionOutput: {}, merchantGive: {}, merchantReceive: {}, hiddenMissions: {} };
  let productionCount = 0, rng = 1931;
  const random = () => { rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0; return rng / 4294967296; };
  const claimGoals = () => {
    for (const item of engine.getDailyTasks(state, data)) if (item.completed && !item.claimed) { const result = engine.claimDailyTask(state, { taskId: item.id }, data); assertOK(result); add(ledger.tasks, result.reward); }
    for (const item of engine.getMilestones(state, data)) if (item.completed && !item.claimed) { const result = engine.claimMilestone(state, { milestoneId: item.id }, data); assertOK(result); add(ledger.milestones, result.reward); }
  };
  const buildCandidate = candidate => {
    const actors = [null, 'avatar', ...state.characters.map(item => item.id)];
    const quotes = actors.map(actor => ({ actor, ...engine.getBuildingCost(state, candidate.id, data, actor) })).filter(quote => quote.ok && quote.meetsRequirement && Object.entries(quote.cost).every(([key, amount]) => state.resources[key] >= amount)).sort((a, b) => sum(a.cost) - sum(b.cost));
    if (!quotes.length) return false;
    const quote = quotes[0], result = engine.build(state, { buildingId: candidate.id, ...freeTile(state, engine), characterId: quote.actor }, data);
    assertOK(result); add(ledger.construction, result.cost); return true;
  };
  const requiredBuildings = () => {
    while (engine.getProgress(state, data).eraBuildingCount < engine.getProgress(state, data).requiredBuildings) {
      const candidates = data.buildings.filter(item => item.era === state.era && !state.buildings.some(building => building.id === item.id)).sort((a, b) => sum(a.cost) - sum(b.cost));
      if (!candidates.some(buildCandidate)) break;
    }
  };
  const collect = () => {
    while (engine.getProgress(state, data).eraTreasureCount < engine.getProgress(state, data).requiredTreasures && state.resources.excavation >= engine.EXCAVATION_COST) assertOK(engine.excavate(state, { era: state.era }, data, { random }));
    // Two real collection attempts per era; no guaranteed legendary fixture.
    for (let index = 0; index < 2 && state.resources.summon >= engine.SUMMON_COST; index++) assertOK(engine.summon(state, data, { random, era: state.era }));
    const choices = data.treasures.filter(item => state.treasures.some(owned => owned.id === item.id));
    choices.sort((a, b) => b.era - a.era);
    for (let slot = 0; slot < Math.min(3, choices.length); slot++) if (state.exhibits[slot] !== choices[slot].id) assertOK(engine.exhibit(state, { treasureId: choices[slot].id, slot }, data));
  };
  const cityActions = () => {
    if (!optional) return;
    for (const track of Development.getDevelopmentStatus(state, data).tracks) if (track.next?.canInvest && state.resources.wood - (track.next.cost.wood || 0) >= 160) {
      const result = engine.investDevelopment(state, { trackId: track.id }, data); assertOK(result); add(ledger.investment, result.cost);
    }
  };
  const missionActions = () => {
    if (!sets) return;
    assert.equal(typeof engine.claimHiddenMission, 'function', '숨은 미션도 실제 엔진 wrapper를 사용해야 합니다.');
    for (const mission of HIDDEN_MISSIONS.filter(item => item.era <= state.era)) for (const id of mission.buildingIds) if (!state.buildings.some(item => item.id === id)) buildCandidate(data.buildings.find(item => item.id === id));
    for (const mission of getHiddenMissionStatus(state, data)) if (mission.canClaim) {
      const result = engine.claimHiddenMission(state, { missionId: mission.id }, data); assertOK(result); add(ledger.hiddenMissions, result.reward);
    }
  };
  const landActions = () => {
    let land = engine.getLandProgress(state, data);
    while (land.canExpand) { const result = engine.expandLand(state, {}, data); assertOK(result); add(ledger.expansion, result.cost); claimGoals(); land = engine.getLandProgress(state, data); }
    if (land.maxed || !land.eraUnlocked || !land.knowledgeReady) return;
    for (let attempt = 0; attempt < 5; attempt++) {
      const missing = Object.entries(land.cost).filter(([key, required]) => state.resources[key] < required).sort((a, b) => (b[1] - state.resources[b[0]]) - (a[1] - state.resources[a[0]]));
      if (!missing.length) break;
      const offers = engine.getMerchantOffers(state, data).offers;
      const offer = offers.filter(item => item.available && missing.some(([key]) => Object.hasOwn(item.receive, key)) && Object.entries(item.give).every(([key, value]) => state.resources[key] - value >= (land.cost[key] || (key === 'wood' ? 160 : 0)))).sort((a, b) => (Object.hasOwn(b.give, 'wood') ? 1 : 0) - (Object.hasOwn(a.give, 'wood') ? 1 : 0))[0];
      if (!offer) break;
      const result = engine.tradeMerchant(state, { offerId: offer.id }, data); assertOK(result); add(ledger.merchantGive, result.give); add(ledger.merchantReceive, result.receive);
      land = engine.getLandProgress(state, data);
      if (land.canExpand) { const result = engine.expandLand(state, {}, data); assertOK(result); add(ledger.expansion, result.cost); claimGoals(); land = engine.getLandProgress(state, data); }
    }
  };
  const productionActions = () => {
    if (!optional) return;
    let status = Development.getProductionStatus(state, data);
    if (status.order?.canClaim) { const result = engine.claimProduction(state, { orderId: status.order.id }, data); assertOK(result); add(ledger.productionOutput, result.reward); productionCount++; status = Development.getProductionStatus(state, data); }
    if (!status.order) {
      const preferred = state.era === 0 ? 'harvest' : 'tools';
      const recipe = status.recipes.find(item => item.id === preferred && item.canStart) || status.recipes.find(item => item.canStart);
      if (recipe) { const result = engine.startProduction(state, { recipeId: recipe.id, buildingUid: recipe.buildings[0].uid }, data); assertOK(result); add(ledger.productionInput, result.cost); }
    }
  };
  for (let era = 0; era < data.eras.length; era++) {
    simulatedDay = era;
    const questions = data.questions.filter(question => question.era === era), startResources = clone(state.resources);
    for (const question of questions) {
      if (optional && !state.buildings.some(item => item.id === 'bronze')) buildCandidate(data.buildings.find(item => item.id === 'bronze'));
      productionActions();
      const result = engine.answerQuestion(state, { questionId: question.id, choice: question.answer }, data);
      assertOK(result); assert.equal(result.rewardType, 'first'); add(ledger.quiz, result.reward);
      requiredBuildings(); claimGoals(); landActions();
    }
    if (optional && state.production?.order?.status === 'ready') { const result = engine.claimProduction(state, { orderId: state.production.order.id }, data); assertOK(result); add(ledger.productionOutput, result.reward); productionCount++; }
    collect(); requiredBuildings(); claimGoals(); landActions(); cityActions(); missionActions(); claimGoals();
    const progress = engine.getProgress(state, data);
    assert.equal(progress.eraCorrect, 24);
    assert.equal(progress.eraBuildingCount >= progress.requiredBuildings, true, `시대 ${era}의 건설 완료`);
    assert.equal(progress.eraTreasureCount >= progress.requiredTreasures, true, `시대 ${era}의 보물 완료`);
    assert.equal(engine.validateNation(state, data).ok, true);
    eraRows.push({ era, name: data.eras[era].name, startResources, endResources: clone(state.resources), landLevel: state.landLevel, buildings: state.buildings.length, mastered: state.mastered.length, score: engine.getScore(state, data), development: optional ? Development.getDevelopmentStatus(state, data).totalLevels : 0, completedProduction: productionCount });
    if (progress.nextEra) {
      const confirmation = engine.getEraDepartureInfo ? engine.getEraDepartureInfo(state, data).confirmation : undefined;
      const result = engine.advanceEra(state, data, { confirmation }); assertOK(result); add(ledger.advancement, result.reward);
    } else assert.equal(progress.completed, true);
  }
  if (state.production?.order) { const result = engine.cancelProduction(state, { orderId: state.production.order.id }, data); assertOK(result); add(ledger.productionOutput, result.refund); }
  const mainRun = { optional, pursueHiddenSets: sets, firstAnswers: state.mastered.length, finalEra: state.era, finalCompleted: engine.getProgress(state, data).completed, finalResources: clone(state.resources), materialCount: materialKeys.reduce((sum, key) => sum + state.resources[key], 0), landLevel: state.landLevel, buildings: state.buildings.length, characters: state.characters.length, treasures: state.treasures.length, development: optional ? Development.getDevelopmentStatus(state, data) : null, productionCount, hiddenMissionsClaimed: state.hiddenMissions?.claimed.length || 0, ledger: clone(ledger), eras: eraRows, note: '매 시대 하루씩 총8일,192문항 첫정답만. 오답/복습 없이 실제 가격/퀴즈/수령 API 사용. 수입·가격을 직접 덮어쓰지 않음. 선택도시투자는 목재160 예비분을 남길 때만 수행. 모든 수집 완료나 전설 획득을 가정하지 않음.' };
  let followUpDays = 0, reviews = 0;
  while (state.landLevel < engine.MAX_LAND_LEVEL && followUpDays < 7) {
    simulatedDay = 8 + followUpDays++;
    for (const question of data.questions.filter(item => item.era === 0).slice(0, 6)) {
      const result = engine.answerQuestion(state, { questionId: question.id, choice: question.answer }, data);
      assertOK(result); assert.equal(result.rewardType, 'review'); assert.equal(result.reward.xp || 0, 0); reviews++;
    }
    claimGoals(); landActions();
  }
  mainRun.followUpMaxLand = { days: followUpDays, rewardedReviews: reviews, landLevel: state.landLevel, finalResources: clone(state.resources), completed: state.landLevel === engine.MAX_LAND_LEVEL, xpUnchanged: state.xp === 192 * 20, note: '본편192문항 완주 후 하루6개 기존문항 복습과 기존 일일의뢰·상인만 사용한 확장 계속하기. 첫정답/경험치/과거수령이력은 추가되지 않음.' };
  assert.equal(mainRun.followUpMaxLand.completed, true, '기본 복습·상인 교역으로 마지막 땅 확장이 가능해야 합니다.');
  return mainRun;
}

try {
  assert.deepEqual(DATA.questions.map(item => item.id), baselineData.questions.map(item => item.id));
  const report = {
    generatedAt: new Date().toISOString(), method: 'offline real shared-engine runs; synthetic maximum-loadout enumeration uses at most 3 exhibits', baselineRoot,
    catalog: { eras: DATA.eras.length, questions: FULL_DATA.questions.length, standardQuestions:DATA.questions.length, explorationQuestions:FULL_DATA.questions.length-DATA.questions.length, characters: DATA.characters.length, treasures: DATA.treasures.length, buildings: DATA.buildings.length },
    priceAudit: {
      allBuildingBaseCost: DATA.buildings.reduce((bag, item) => { add(bag, item.cost); return bag; }, {}),
      allBuildingBaseMaterialCount: DATA.buildings.reduce((value, item) => value + sum(item.cost), 0),
      allBuildingThreeLevelMaterialCountBeforeDiscount: DATA.buildings.reduce((value, item) => value + Object.values(item.cost).reduce((subtotal, price) => subtotal + price + Math.ceil(price * 1.5) + Math.ceil(price * 2), 0), 0),
      expansionCost: E.LAND_EXPANSIONS.reduce((bag, item) => { add(bag, item.cost); return bag; }, {}),
      cityInvestmentCost: ['agriculture','technology','culture'].reduce((bag, trackId) => {
        const state=fresh(E,DATA,7);for(const resource of Object.keys(state.resources))state.resources[resource]=100000;
        for(let level=0;level<3;level++){const result=E.investDevelopment(state,{trackId},DATA);assertOK(result);add(bag,result.cost);}return bag;
      },{}),
      note: '가격 합산 벤치마크: 모든 건물을 한 채씩 새로 지어 3단계까지 올리는 가상 목록이며 필수 지출이 아님. starter무료 건물·보유 건물·능력 충족·인물/보물 할인·복제 발견 조건은 해당 벤치마크에 적용하지 않음. 실제 정상 경로는 아래 ledger의 실제 할인·수령 금액 사용.'
    },
    baselineIncome: incomeTable(baselineEngine, baselineData, baselineTreasures, false), v9Income: incomeTable(E, DATA, Treasures, true),
    baselineRun: run(baselineEngine, baselineData, false), v9DefaultRun: run(E, DATA, false), v9DevelopmentRun: run(E, DATA, true), v9MissionDevelopmentRun: run(E, DATA, true, true),
    hiddenMissionOneTimeCeiling: { count: HIDDEN_MISSIONS.length, reward: HIDDEN_MISSIONS.reduce((bag, item) => { add(bag, item.reward); return bag; }, {}), materialCount: HIDDEN_MISSIONS.reduce((value, item) => value + sum(item.materialGift), 0), note: '시대별8개 모두를 발견하고 각1회 받은 합계. 재료850개+두루마리48+탐사도장24이며 반복수입에 포함하지 않음. 건물 철거환급과 합하면 일부세트는실제지출보다많은지원금이되나재건/재수령으로반복불가.' },
    productionConservation: { rawMaterials: 12, deferredWoodPerAnswer: 4, questions: 3, output: 24, extraMaterialCount: 24 - 12 - 4 * 3, oneActiveOrder: true, note: '재료 개수합은 보존. 서로 다른 자원의 효용/희소성이 같다는 뜻은 아니며, 학습이 필요한 자원 전환으로 기본 상인보다 유리하게 설계.' },
    limits: ['실제 학생 정보나 DB를 사용하지 않은 결정론적 정상 플레이 시뮬레이션이다.', '최대 수입표는 소유 가능한 모든 인물/보물을 보유한 합성 상한이며 평균 수입 예측이 아니다.', '192문항 외 추가 복습은 자유이며 기존 한국시간 하루 한 번 보상은 유지된다.', '도시투자/생산은 시대 진급 조건에 포함되지 않는다.', '성공한 플레이 경로 한 가지의 검증이며 모든 선택/무작위 결과의 완주 보장은 아니다.']
  };
  if (args.out) { const target = path.resolve(args.out); await mkdir(path.dirname(target), { recursive: true }); await writeFile(target, JSON.stringify(report, null, 2) + '\n', 'utf8'); }
  console.log(JSON.stringify({ catalog: report.catalog, baseline: { completed: report.baselineRun.finalCompleted, era: report.baselineRun.finalEra, materialCount: report.baselineRun.materialCount, landLevel: report.baselineRun.landLevel, maxLandFollowUpDays: report.baselineRun.followUpMaxLand.days }, v9Default: { completed: report.v9DefaultRun.finalCompleted, era: report.v9DefaultRun.finalEra, materialCount: report.v9DefaultRun.materialCount, landLevel: report.v9DefaultRun.landLevel, maxLandFollowUpDays: report.v9DefaultRun.followUpMaxLand.days }, v9Development: { completed: report.v9DevelopmentRun.finalCompleted, era: report.v9DevelopmentRun.finalEra, materialCount: report.v9DevelopmentRun.materialCount, landLevel: report.v9DevelopmentRun.landLevel, cityLevels: report.v9DevelopmentRun.development.totalLevels, productionCount: report.v9DevelopmentRun.productionCount, maxLandFollowUpDays: report.v9DevelopmentRun.followUpMaxLand.days }, v9MissionDevelopment: { completed: report.v9MissionDevelopmentRun.finalCompleted, claimed: report.v9MissionDevelopmentRun.hiddenMissionsClaimed, materialCount: report.v9MissionDevelopmentRun.materialCount, maxLandFollowUpDays: report.v9MissionDevelopmentRun.followUpMaxLand.days }, productionExtraSupply: report.productionConservation.extraMaterialCount, output: args.out || null }, null, 2));
} finally { Date.now = oldNow; }
