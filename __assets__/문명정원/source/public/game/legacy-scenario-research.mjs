import {getScenarios} from './scenario-engine.mjs';
import {SCENARIOS} from './scenario-data.mjs';

/** A cutover entitlement for already-open v8 expeditions. This is a fixed,
 * learning-backed investigation, never an old-era random draw or new reward. */
export const SCENARIO_RESEARCH_POLICY = Object.freeze({version: 1, requiredQuestions: 3, stampCost: 3});
const clone = value => JSON.parse(JSON.stringify(value));
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = value => Number.isSafeInteger(value) && value >= 0;
const fail = message => ({ok: false, message});
const validDay = day => typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(`${day}T00:00:00Z`)) && new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) === day;
const objective = scenario => {
  const goals = (scenario?.objectives || []).filter(goal => ['treasure', 'exhibit'].includes(goal.kind));
  if (!goals.length) return null;
  return {era: goals[0].era, target: Math.max(...goals.map(goal => goal.target))};
};
const collected = (nation, era, DATA) => {
  const owned = new Set((nation.treasures || []).map(item => item.id));
  return (DATA.treasures || []).filter(item => item.era === era && owned.has(item.id)).length;
};
export const emptyScenarioResearch = () => ({version: 1, entitlements: [], entries: {}});

/** DATA is required for the one-time unlock snapshot. A read without DATA does
 * not stamp an empty entitlement and accidentally erase an old pupil's right. */
export function normalizeLegacyScenarioResearch(nation, DATA) {
  if (!record(nation)) return nation;
  const draft = clone(nation);
  if (Object.hasOwn(draft, 'legacyScenarioResearch') || !DATA) return draft;
  const book = emptyScenarioResearch();
  for (const scenario of getScenarios(draft, DATA)) {
    const goal = objective(scenario);
    if (!goal || scenario.claimed || !(scenario.unlocked || scenario.started)) continue;
    book.entitlements.push(scenario.id);
    book.entries[scenario.id] = {...goal, grantLimit: Math.max(0, goal.target - collected(draft, goal.era, DATA)), learning: [], claims: []};
  }
  draft.legacyScenarioResearch = book;
  return draft;
}

export function validateLegacyScenarioResearch(nation, DATA) {
  const errors = [], check = (condition, message) => {if (!condition) errors.push(message);};
  if (!record(nation)) return {ok: false, errors: ['기존 원정 조사 기록을 확인해 주세요.']};
  if (!Object.hasOwn(nation, 'legacyScenarioResearch') && !DATA) return {ok: true, errors: []};
  const state = normalizeLegacyScenarioResearch(nation, DATA), book = state.legacyScenarioResearch;
  if (!record(book)) return {ok: false, errors: ['기존 원정 조사 기록이 올바르지 않습니다.']};
  check(book.version === 1 && Array.isArray(book.entitlements) && record(book.entries), '기존 원정 조사 저장 버전이 올바르지 않습니다.');
  if (!Array.isArray(book.entitlements) || !record(book.entries)) return {ok: false, errors};
  check(new Set(book.entitlements).size === book.entitlements.length && book.entitlements.length <= SCENARIOS.length, '기존 원정 조사 권리가 중복되었습니다.');
  check(Object.keys(book.entries).length === book.entitlements.length, '기존 원정 조사 권리와 기록이 다릅니다.');
  for (const id of book.entitlements) {
    const scenario = SCENARIOS.find(item => item.id === id), goal = objective(scenario), entry = book.entries[id];
    check(!!goal && record(entry), '알 수 없는 기존 원정 조사입니다.');
    if (!goal || !record(entry)) continue;
    check(entry.era === goal.era && entry.target === goal.target && integer(entry.grantLimit) && entry.grantLimit <= entry.target, '기존 원정 조사 목표가 올바르지 않습니다.');
    check(Array.isArray(entry.learning) && entry.learning.length <= 3 && Array.isArray(entry.claims) && entry.claims.length <= entry.grantLimit, '기존 원정 조사 진도나 수령 기록이 올바르지 않습니다.');
    if (!Array.isArray(entry.learning) || !Array.isArray(entry.claims)) continue;
    const proofKeys = new Set(), treasureIds = new Set();
    const checkLearning = proofs => {
      if (!Array.isArray(proofs)) {check(false, '기존 원정 조사 학습 증명이 없습니다.'); return;}
      const questionIds = new Set();
      for (const proof of proofs) {
        const q = DATA?.questions?.find(item => item.id === proof?.questionId), key = `${proof?.day}:${proof?.questionId}`;
        check(record(proof) && validDay(proof.day) && typeof proof.questionId === 'string' && !proofKeys.has(key) && !questionIds.has(proof.questionId) && (!DATA || q?.era === entry.era && state.attempts?.[q.id]?.correct > 0), '기존 원정 조사 학습 기록이 중복되거나 올바르지 않습니다.');
        proofKeys.add(key); questionIds.add(proof?.questionId);
      }
    };
    for (const claim of entry.claims) {
      const item = DATA?.treasures?.find(item => item.id === claim?.treasureId);
      check(record(claim) && typeof claim.treasureId === 'string' && !treasureIds.has(claim.treasureId) && typeof claim.claimedAt === 'string' && Number.isFinite(Date.parse(claim.claimedAt)) && (!DATA || item?.era === entry.era && state.treasures?.some(owned => owned.id === claim.treasureId)), '기존 원정 조사 수령 기록이 올바르지 않습니다.');
      check(claim?.learning?.length === 3, '기존 원정 조사 수령에 필요한 학습 증명이 부족합니다.');
      checkLearning(claim?.learning);
      treasureIds.add(claim?.treasureId);
    }
    checkLearning(entry.learning);
  }
  return {ok: errors.length === 0, errors};
}

function eligible(nation, id, entry, DATA) {
  return entry && entry.era < nation.era && !nation.scenarioProgress?.[id]?.claimedAt && entry.claims.length < entry.grantLimit && collected(nation, entry.era, DATA) < entry.target;
}

/** Empty for new players and closed/completed expeditions. No artifact names,
 * IDs, images, random pool or extra unearned expedition rights are disclosed. */
export function getLegacyScenarioRecovery(nation, DATA) {
  if (!record(nation) || !DATA) return [];
  const state = normalizeLegacyScenarioResearch(nation, DATA);
  if (!validateLegacyScenarioResearch(state, DATA).ok) return [];
  const book = state.legacyScenarioResearch;
  return book.entitlements.filter(id => eligible(state, id, book.entries[id], DATA)).map(id => {
    const entry = book.entries[id], scenario = SCENARIOS.find(item => item.id === id), owned = collected(state, entry.era, DATA), stamps = state.resources?.excavation || 0;
    return {scenarioId: id, scenarioName: scenario.name, era: entry.era, target: entry.target, owned, remaining: entry.target - owned, progress: entry.learning.length, required: 3, cost: {excavation: 3}, canClaim: entry.learning.length === 3 && stamps >= 3, reason: entry.learning.length < 3 ? '이 시대의 서로 다른 문제 3개에서 정답 보상을 받아 주세요.' : stamps < 3 ? '탐사 도장 3개가 필요해요.' : '', message: '이전부터 열려 있던 원정을 이어 가는 확정 유물 조사예요. 일반 뽑기와 별개이며 원래 목표에 부족한 수량만 조사합니다.'};
  });
}

/** Trusted answer hook. The engine supplies its own eligibility and Korean day.
 * Learning is proof only: no additional resources or replicated production. */
export function applyScenarioResearchLearning(draft, {questionId, rewardType, day} = {}, DATA) {
  if (!['first', 'review'].includes(rewardType) || !validDay(day)) return {progressed: false};
  const q = DATA?.questions?.find(item => item.id === questionId), book = draft?.legacyScenarioResearch;
  if (!q || !book || !draft.mastered?.includes(questionId) || !(draft.attempts?.[questionId]?.correct > 0)) return {progressed: false};
  for (const id of book.entitlements) {
    const entry = book.entries[id];
    if (!eligible(draft, id, entry, DATA) || q.era !== entry.era || entry.learning.length >= 3 || entry.learning.some(proof => proof.questionId === questionId) || entry.claims.some(claim => claim.learning.some(proof => proof.questionId === questionId && proof.day === day))) continue;
    entry.learning.push({questionId, day});
    return {progressed: true, scenarioId: id, progress: entry.learning.length, required: 3, ready: entry.learning.length === 3, message: `기존 원정 유물 조사 ${entry.learning.length}/3 진행`};
  }
  return {progressed: false};
}

export function claimScenarioResearch(nation, {scenarioId} = {}, DATA) {
  const draft = normalizeLegacyScenarioResearch(nation, DATA), valid = validateLegacyScenarioResearch(draft, DATA);
  if (!valid.ok) return fail('기존 원정 조사 기록을 확인해 주세요.');
  const status = getLegacyScenarioRecovery(draft, DATA).find(item => item.scenarioId === scenarioId);
  if (!status?.canClaim) return fail(status?.reason || '이전부터 열려 있던 원정의 부족한 유물만 조사할 수 있어요.');
  const entry = draft.legacyScenarioResearch.entries[scenarioId];
  const item = DATA.treasures.find(item => item.era === entry.era && !draft.treasures.some(owned => owned.id === item.id));
  if (!item) return fail('기존 원정의 유물을 모두 발견했어요.');
  const timestamp = new Date().toISOString();
  draft.resources.excavation -= 3;
  draft.treasures.push({id: item.id, foundAt: timestamp});
  entry.claims.push({treasureId: item.id, claimedAt: timestamp, learning: clone(entry.learning)});
  entry.learning = [];
  if (!validateLegacyScenarioResearch(draft, DATA).ok) return fail('유물 조사 결과를 확인해 주세요.');
  nation.resources = draft.resources; nation.treasures = draft.treasures; nation.legacyScenarioResearch = draft.legacyScenarioResearch;
  return {ok: true, scenarioId, treasureId: item.id, treasure: {...clone(item), foundAt: timestamp}, cost: {excavation: 3}, message: '기존 원정의 유물 조사를 마쳤어요. 부족했던 유물 한 점을 확정 발견했습니다. 기존 원정의 목표와 보상은 그대로예요.'};
}
