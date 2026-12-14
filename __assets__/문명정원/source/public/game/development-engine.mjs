import { DEVELOPMENT_VERSION, DEVELOPMENT_CONFIG, PRODUCTION_CONFIG, PRODUCTION_POLICIES } from './development-config.mjs';
import {getRebirthBonuses} from './rebirth-engine.mjs';
import {REBIRTH_PRODUCTION_POLICIES,REBIRTH_PRODUCTION_CURRENT_POLICY} from './rebirth-config.mjs';

const clone = value => JSON.parse(JSON.stringify(value));
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const amount = value => Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000_000;
const materialKeys = ['wood', 'grain', 'stone', 'metal', 'celadon', 'coin', 'paper', 'energy'];
const koreaDay = () => new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
const validDay = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const total = bag => Object.values(bag || {}).reduce((sum, value) => sum + value, 0);
const sameBag = (a, b) => record(a) && record(b) && Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([key, value]) => b[key] === value);
const validBag = bag => record(bag) && Object.entries(bag).every(([key, value]) => materialKeys.includes(key) && amount(value));
const failure = message => ({ ok: false, message });
const recipeAt = (policy, id) => PRODUCTION_POLICIES[policy]?.recipes.find(recipe => recipe.id === id);
const buildingData = (DATA, id) => DATA?.buildings?.find(item => item.id === id);
const freshDevelopment = () => ({ version: DEVELOPMENT_VERSION, levels: Object.fromEntries(DEVELOPMENT_CONFIG.tracks.map(track => [track.id, 0])) });
const freshProduction = () => ({ version: 1, nextId: 1, order: null, completedCount: 0, receipts: [], learningDay: { day: koreaDay(), questionIds: [] } });

// A bounded civilization perk funds part of one accepted recipe. Keep that
// support separate from the paid deposit so cancellation cannot mint resources.
function productionQuote(nation, recipe, policyVersion=REBIRTH_PRODUCTION_CURRENT_POLICY) {
  const percent=getRebirthBonuses(nation).productionDiscountPercent>0?(REBIRTH_PRODUCTION_POLICIES[policyVersion]?.discountPercent||0):0;
  const support=Math.floor(total(recipe.cost)*percent/100),cost=clone(recipe.cost);
  let remaining=support;
  for(const key of Object.keys(cost).sort((a,b)=>cost[b]-cost[a]||a.localeCompare(b))){
    const use=Math.min(remaining,Math.max(0,cost[key]-1));cost[key]-=use;remaining-=use;
  }
  return {cost,support:support-remaining,percent};
}
const productionBudget = order => total(order.cost)+(order.rebirthSupport||0)+order.deferredWood;

/** Add only absent optional books. Malformed/partially deleted books are never
 * healed into a second claim. Unknown existing save fields remain untouched. */
export function normalizeDevelopmentState(nation) {
  if (!record(nation)) return nation;
  const draft = clone(nation);
  if (draft.development === undefined) draft.development = freshDevelopment();
  if (draft.production === undefined) draft.production = freshProduction();
  return draft;
}

export function validateDevelopmentState(nation, DATA) {
  const errors = [];
  const check = (condition, message) => { if (!condition) errors.push(message); };
  if (!record(nation)) return { ok: false, errors: ['도시 발전 저장 정보가 없습니다.'] };
  const state = normalizeDevelopmentState(nation);
  const development = state.development, production = state.production;
  check(record(development) && development.version === DEVELOPMENT_VERSION && record(development.levels), '도시 발전 저장 버전이 올바르지 않습니다.');
  if (record(development?.levels)) for (const track of DEVELOPMENT_CONFIG.tracks) check(Number.isSafeInteger(development.levels[track.id]) && development.levels[track.id] >= 0 && development.levels[track.id] <= track.stages.length, '도시 발전 단계가 올바르지 않습니다.');
  check(record(production) && production.version === 1, '생산 저장 버전이 올바르지 않습니다.');
  if (!record(production)) return { ok: false, errors };
  check(Number.isSafeInteger(production.nextId) && production.nextId >= 1, '생산 의뢰 일련번호가 올바르지 않습니다.');
  check(amount(production.completedCount) && production.completedCount < production.nextId, '생산 완료 횟수가 올바르지 않습니다.');
  check(Array.isArray(production.receipts) && production.receipts.length <= PRODUCTION_CONFIG.receiptLimit && production.receipts.length <= production.completedCount && new Set(production.receipts).size === production.receipts.length && production.receipts.every(id => typeof id === 'string' && /^p[1-9]\d*$/.test(id) && Number(id.slice(1)) < production.nextId), '생산 수령 기록이 올바르지 않습니다.');
  const ledger = production.learningDay;
  check(record(ledger) && validDay(ledger.day) && Array.isArray(ledger.questionIds) && new Set(ledger.questionIds).size === ledger.questionIds.length && ledger.questionIds.every(id => typeof id === 'string' && (!DATA || DATA.questions?.some(question => question.id === id))), '생산 학습 기록이 올바르지 않습니다.');
  check(production.order === null || record(production.order), '생산 의뢰 정보가 올바르지 않습니다.');
  if (record(production.order)) {
    const order = production.order, policy = PRODUCTION_POLICIES[order.policyVersion], recipe = recipeAt(order.policyVersion, order.recipeId);
    check(!!policy && !!recipe, '생산 의뢰 규칙을 찾을 수 없습니다.');
    check(typeof order.id === 'string' && /^p[1-9]\d*$/.test(order.id) && Number(order.id.slice(1)) === production.nextId - 1 && !(Array.isArray(production.receipts) && production.receipts.includes(order.id)), '생산 의뢰 번호가 올바르지 않습니다.');
    check(Number.isSafeInteger(order.era) && order.era >= 0 && order.era <= state.era, '생산 시작 시대가 올바르지 않습니다.');
    const building = (Array.isArray(state.buildings) ? state.buildings : []).find(item => item.uid === order.buildingUid);
    check(!!building && !!recipe?.buildingIds.includes(building.id), '생산 중인 작업장을 찾을 수 없습니다.');
    const supported=order.rebirthSupport!==undefined||order.rebirthCostVersion!==undefined;
    const quote=recipe?productionQuote(state,recipe,order.rebirthCostVersion):null;
    check(validBag(order.cost) && !!recipe && (supported
      ? Number.isSafeInteger(order.rebirthCostVersion)&&!!REBIRTH_PRODUCTION_POLICIES[order.rebirthCostVersion]&&quote.support>0&&order.rebirthSupport===quote.support&&sameBag(order.cost,quote.cost)
      : sameBag(order.cost,recipe.cost)), '생산 투입 재료가 올바르지 않습니다.');
    check(order.required === policy?.required && Number.isSafeInteger(order.progress) && order.progress >= 0 && order.progress <= order.required, '생산 진행도가 올바르지 않습니다.');
    check(['working', 'ready'].includes(order.status) && (order.status === 'ready') === (order.progress === order.required), '생산 완료 상태가 올바르지 않습니다.');
    check(Array.isArray(order.learning) && order.learning.length === order.progress, '생산 학습 증명이 올바르지 않습니다.');
    if (Array.isArray(order.learning)) {
      const keys = new Set();
      for (const entry of order.learning) {
        const key = entry?.questionId;
        check(record(entry) && validDay(entry.day) && typeof entry.questionId === 'string' && state.mastered?.includes(entry.questionId) && state.attempts?.[entry.questionId]?.correct > 0 && (!DATA || DATA.questions?.some(question => question.id === entry.questionId)) && !keys.has(key) && amount(entry.deferredWood) && entry.deferredWood > 0 && entry.deferredWood <= policy?.deferredWoodPerAnswer, '생산에 쓴 학습 기록이 올바르지 않습니다.');
        keys.add(key);
      }
      check(order.deferredWood === order.learning.reduce((sum, entry) => sum + (entry?.deferredWood || 0), 0), '생산에 맡긴 목재 기록이 올바르지 않습니다.');
    }
    const outputResource = recipe?.output === 'grain' ? 'grain' : DATA?.eras?.find(era => era.id === order.era)?.currency;
    check(validBag(order.output) && Object.keys(order.output).length === 1 && (DATA ? Object.keys(order.output)[0] === outputResource : true) && total(order.output) === productionBudget(order), '생산 산출 예산이 올바르지 않습니다.');
  }
  return { ok: errors.length === 0, errors };
}

function transact(nation, DATA, work) {
  const draft = normalizeDevelopmentState(nation);
  const before = validateDevelopmentState(draft, DATA);
  if (!before.ok) return failure(before.errors[0]);
  const result = work(draft);
  if (!result?.ok) return result || failure('도시 작업을 진행할 수 없습니다.');
  const after = validateDevelopmentState(draft, DATA);
  if (!after.ok) return failure(after.errors[0]);
  if (!Object.values(draft.resources || {}).every(amount)) return failure('자원 한도를 확인해 주세요.');
  for (const key of Object.keys(nation)) delete nation[key];
  Object.assign(nation, draft);
  return result;
}

function canAfford(nation, cost) { return Object.entries(cost).every(([resource, value]) => (nation.resources?.[resource] || 0) >= value); }
function charge(nation, cost) { for (const [resource, value] of Object.entries(cost)) nation.resources[resource] -= value; }
function credit(nation, bag) { for (const [resource, value] of Object.entries(bag)) nation.resources[resource] = (nation.resources[resource] || 0) + value; }

export function getDevelopmentBonuses(nation) {
  const levels = normalizeDevelopmentState(nation)?.development?.levels || {};
  const level = id => Number.isSafeInteger(levels[id]) ? Math.max(0, Math.min(DEVELOPMENT_CONFIG.tracks.find(track => track.id === id)?.stages.length || 0, levels[id])) : 0;
  const totalLevels = DEVELOPMENT_CONFIG.tracks.reduce((sum, track) => sum + level(track.id), 0);
  const cityStage = DEVELOPMENT_CONFIG.visualThresholds.filter(threshold => totalLevels >= threshold).length;
  const discount = id => DEVELOPMENT_CONFIG.enabled ? level(id) * (DEVELOPMENT_CONFIG.tracks.find(track => track.id === id)?.discountPerLevel || 0) : 0;
  return { buildDiscountPercent: discount('technology'), farmDiscountPercent: discount('agriculture'), cultureDiscountPercent: discount('culture'), cultureScore: totalLevels * DEVELOPMENT_CONFIG.scorePerLevel, cityStage };
}

export function getDevelopmentStatus(nation, DATA) {
  const state = normalizeDevelopmentState(nation), levels = state?.development?.levels || {};
  const totalLevels = DEVELOPMENT_CONFIG.tracks.reduce((sum, track) => sum + (levels[track.id] || 0), 0);
  const bonuses = getDevelopmentBonuses(state), visualLevel = bonuses.cityStage;
  const tracks = DEVELOPMENT_CONFIG.tracks.map(track => {
    const level = levels[track.id] || 0, stage = track.stages[level];
    const benefit = `${track.discountAbility === 'build' ? '건축' : track.discountAbility === 'farm' ? '농업' : '문화'} 건물 재료 ${level * track.discountPerLevel}% 절약`;
    const reason = !DEVELOPMENT_CONFIG.enabled ? '도시 투자가 잠시 쉬고 있어요.' : !stage ? '모든 단계를 마쳤어요.' : state.era < stage.requiredEra ? `${DATA?.eras?.find(era => era.id === stage.requiredEra)?.name || '다음 시대'}부터 투자할 수 있어요.` : !canAfford(state, stage.cost) ? '재료를 더 모아 주세요. 투자는 나중에 해도 괜찮아요.' : '';
    return { id: track.id, name: track.name, icon: track.icon, description: track.description, level, maxLevel: track.stages.length, benefit, next: stage ? { ...clone(stage), level: level + 1, available: DEVELOPMENT_CONFIG.enabled && state.era >= stage.requiredEra, canInvest: !reason, reason, benefit: `${track.discountAbility === 'build' ? '건축' : track.discountAbility === 'farm' ? '농업' : '문화'} 건물 재료 ${(level + 1) * track.discountPerLevel}% 절약 · 도시 문화 +${DEVELOPMENT_CONFIG.scorePerLevel}` } : null };
  });
  const maxLevels = DEVELOPMENT_CONFIG.tracks.reduce((sum, track) => sum + track.stages.length, 0);
  return { enabled: DEVELOPMENT_CONFIG.enabled, version: DEVELOPMENT_VERSION, tracks, totalLevels, maxLevels, visualLevel, visualName: DEVELOPMENT_CONFIG.visualNames[visualLevel], progressPercent: Math.round(totalLevels / maxLevels * 100), bonuses };
}

export function investDevelopment(nation, { trackId } = {}, DATA) {
  return transact(nation, DATA, draft => {
    const status = getDevelopmentStatus(draft, DATA), track = status.tracks.find(item => item.id === trackId);
    if (!track?.next) return failure('투자할 도시 발전 단계를 골라 주세요.');
    if (!track.next.canInvest) return failure(track.next.reason);
    charge(draft, track.next.cost);
    draft.development.levels[track.id] += 1;
    return { ok: true, trackId, level: draft.development.levels[track.id], cost: track.next.cost, development: getDevelopmentStatus(draft, DATA), message: `「${track.next.name}」을 이루었어요! 도시의 모습과 재료 절약 능력이 자랐습니다.` };
  });
}

function expectedOutput(recipe, era, DATA, budget) {
  const resource = recipe.output === 'grain' ? 'grain' : DATA?.eras?.find(item => item.id === era)?.currency;
  return materialKeys.includes(resource) ? { [resource]: budget } : null;
}

export function getProductionStatus(nation, DATA) {
  const state = normalizeDevelopmentState(nation), production = state?.production || freshProduction();
  const policy = PRODUCTION_POLICIES[PRODUCTION_CONFIG.currentPolicy];
  const recipes = policy.recipes.map(recipe => {
    const quote=productionQuote(state,recipe);
    const buildings = (state.buildings || []).filter(item => recipe.buildingIds.includes(item.id)).map(item => ({ uid: item.uid, name: buildingData(DATA, item.id)?.name || item.id }));
    const output = expectedOutput(recipe, state.era, DATA, total(recipe.cost) + policy.required * policy.deferredWoodPerAnswer);
    const reason = !PRODUCTION_CONFIG.enabled ? '새 생산 의뢰를 잠시 쉬고 있어요.' : production.order ? '진행 중인 의뢰를 먼저 받거나 취소해 주세요.' : !buildings.length ? '이 의뢰를 맡을 작업장이 필요해요.' : !canAfford(state, quote.cost) ? '투입할 재료가 부족해요. 의뢰 없이 학습해도 보상을 받아요.' : !output ? '이 시대의 재료를 확인해 주세요.' : '';
    return { ...clone(recipe),cost:quote.cost,...(quote.support?{rebirthSupport:quote.support,rebirthDiscountPercent:quote.percent}:{}), buildings, required: policy.required, deferredWoodPerAnswer: policy.deferredWoodPerAnswer, output, available: PRODUCTION_CONFIG.enabled && buildings.length > 0, canStart: !reason, reason };
  });
  let order = null;
  if (production.order) {
    const entry = production.order, recipe = recipeAt(entry.policyVersion, entry.recipeId), building = state.buildings?.find(item => item.uid === entry.buildingUid);
    const entryPolicy = PRODUCTION_POLICIES[entry.policyVersion];
    order = { ...clone(entry), recipeName: recipe?.name || '생산 의뢰', buildingName: buildingData(DATA, building?.id)?.name || '작업장', percent: Math.round(entry.progress / entry.required * 100), canClaim: entry.status === 'ready', projectedOutput: recipe && entryPolicy ? expectedOutput(recipe, entry.era, DATA, total(entry.cost)+(entry.rebirthSupport||0) + entry.required * entryPolicy.deferredWoodPerAnswer) : entry.output };
  }
  return { enabled: PRODUCTION_CONFIG.enabled, order, recipes, completedCount: production.completedCount, message: PRODUCTION_CONFIG.note };
}

export function startProduction(nation, { recipeId, buildingUid } = {}, DATA) {
  return transact(nation, DATA, draft => {
    const status = getProductionStatus(draft, DATA), quote = status.recipes.find(item => item.id === recipeId);
    if (!quote) return failure('제작 의뢰를 골라 주세요.');
    if (!quote.canStart) return failure(quote.reason);
    if (!quote.buildings.some(item => item.uid === buildingUid)) return failure('의뢰를 맡을 작업장을 골라 주세요.');
    const recipe = recipeAt(PRODUCTION_CONFIG.currentPolicy, recipeId), book = draft.production;
    charge(draft, quote.cost);
    const id = `p${book.nextId++}`;
    book.order = { id, policyVersion: PRODUCTION_CONFIG.currentPolicy, recipeId, buildingUid, era: draft.era, status: 'working', progress: 0, required: quote.required, cost: clone(quote.cost),...(quote.rebirthSupport?{rebirthCostVersion:REBIRTH_PRODUCTION_CURRENT_POLICY,rebirthSupport:quote.rebirthSupport}:{}), output: expectedOutput(recipe, draft.era, DATA, total(quote.cost)+(quote.rebirthSupport||0)), deferredWood: 0, learning: [] };
    return { ok: true, orderId: id, cost: clone(quote.cost), production: getProductionStatus(draft, DATA), message: `「${quote.name}」에 재료를 넣었어요. 보상을 받는 서로 다른 문제 ${quote.required}개를 풀면 완성돼요.` };
  });
}

/** Internal trusted engine hook, before credit(). The reward eligibility and day
 * must come from answerQuestion, never from an HTTP request. It moves at most four
 * wood out of that answer's actual reward into exactly one accepted order. */
export function applyProductionLearning(draft, { questionId, rewardType, day, reward } = {}, DATA) {
  const book = draft?.production, order = book?.order;
  if (!order || order.status !== 'working' || !['first', 'review'].includes(rewardType) || !validDay(day) || !record(reward)) return { progressed: false, deferredWood: 0 };
  const question = DATA?.questions?.find(item => item.id === questionId);
  if (!question || question.era > draft.era || !draft.mastered?.includes(questionId) || !(draft.attempts?.[questionId]?.correct > 0)) return { progressed: false, deferredWood: 0 };
  if (book.learningDay?.day !== day) book.learningDay = { day, questionIds: [] };
  if (book.learningDay.questionIds.includes(questionId) || order.learning.some(entry => entry.questionId === questionId)) return { progressed: false, deferredWood: 0 };
  const policy = PRODUCTION_POLICIES[order.policyVersion], recipe = recipeAt(order.policyVersion, order.recipeId);
  if (!policy || !recipe) return { progressed: false, deferredWood: 0 };
  const deferredWood = Math.min(policy.deferredWoodPerAnswer, Number.isSafeInteger(reward.wood) ? Math.max(0, reward.wood) : 0);
  if (!deferredWood) return { progressed: false, deferredWood: 0 };
  reward.wood -= deferredWood;
  order.progress += 1;
  order.deferredWood += deferredWood;
  order.learning.push({ questionId, day, deferredWood });
  book.learningDay.questionIds.push(questionId);
  order.output = expectedOutput(recipe, order.era, DATA, productionBudget(order));
  order.status = order.progress === order.required ? 'ready' : 'working';
  return { progressed: true, orderId: order.id, progress: order.progress, required: order.required, ready: order.status === 'ready', deferredWood, message: order.status === 'ready' ? '제작 의뢰가 완성됐어요! 작업장에서 받아 주세요.' : `선택한 작업장 ${order.progress}/${order.required} 진행 · 학습 목재 ${deferredWood}개를 제작에 사용했어요.` };
}

export function hasActiveProductionAt(nation, buildingUid) {
  return !!nation?.production?.order && nation.production.order.buildingUid === buildingUid;
}

export function claimProduction(nation, { orderId } = {}, DATA) {
  return transact(nation, DATA, draft => {
    const book = draft.production, order = book.order;
    if (!order || order.id !== orderId || book.receipts.includes(orderId)) return failure('이미 받았거나 현재 의뢰가 아닌 제작물이에요.');
    if (order.status !== 'ready' || order.progress !== order.required) return failure('학습으로 제작을 먼저 마쳐 주세요.');
    const reward = clone(order.output);
    credit(draft, reward);
    book.completedCount += 1;
    book.receipts.push(orderId);
    book.receipts = book.receipts.slice(-PRODUCTION_CONFIG.receiptLimit);
    book.order = null;
    return { ok: true, orderId, reward, production: getProductionStatus(draft, DATA), message: '제작물을 한 번 받았어요! 투입 재료와 학습 목재가 새 재료로 바뀌었습니다.' };
  });
}

export function cancelProduction(nation, { orderId } = {}, DATA) {
  return transact(nation, DATA, draft => {
    const book = draft.production, order = book.order;
    if (!order || order.id !== orderId) return failure('취소할 현재 의뢰가 없습니다.');
    const refund = { ...clone(order.cost), wood: (order.cost.wood || 0) + order.deferredWood };
    credit(draft, refund);
    book.order = null;
    return { ok: true, orderId, refund, production: getProductionStatus(draft, DATA), message: '제작을 취소하고 투입 재료와 맡겨 둔 학습 목재를 모두 돌려받았어요.' };
  });
}

export default Object.freeze({ normalizeDevelopmentState, validateDevelopmentState, getDevelopmentBonuses, getDevelopmentStatus, investDevelopment, getProductionStatus, startProduction, applyProductionLearning, hasActiveProductionAt, claimProduction, cancelProduction });
