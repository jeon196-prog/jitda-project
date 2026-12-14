import { SCENARIOS, SCENARIO_REWARDS, SCENARIO_REWARD_IDS, SCENARIO_VERSION } from './scenario-data.mjs';

const clone = value => JSON.parse(JSON.stringify(value));
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = value => Number.isSafeInteger(value);
const own = (object, key) => Object.hasOwn(object || {}, key);
const failure = message => ({ ok: false, message });
const scenarioById = id => typeof id === 'string' ? SCENARIOS.find(scenario => scenario.id === id) : undefined;
const timestamp = () => new Date().toISOString();
const validTime = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;

export const SCENARIO_ACCESS_VERSION = 1;
export const CURRENT_SCENARIO_POLICY = 2;
const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
/** The v1 definitions are immutable historical contracts. Only still-locked
 * expeditions use these v2 requirements; no production, luck or old-era draw
 * is necessary. All counters come from existing saved learning/building data. */
export const SCENARIO_POLICY_2 = freeze({
  'bronze-secrets': {unlockQuestions: 10, story: '첫 손님을 맞을 전시마당을 준비해요. 고조선 사람들의 생활을 배우고, 마을에 고조선 건물과 여러 장식을 함께 놓아 나만의 역사 이야기를 보여 주세요.', objectives: [
    {kind: 'quiz', era: 0, target: 12, label: '고조선 문제 12개 익히기', hint: '서로 다른 문제의 정답 기록을 모아요. 이전 기록도 인정해요.'},
    {kind: 'building', era: 0, target: 2, label: '고조선 건물·꾸미기 2종 갖추기', hint: '지금 마을에 있는 서로 다른 고조선 건물과 장식을 세어요.'},
    {kind: 'building', scope: 'village', target: 4, label: '마을 건물·꾸미기 4종 함께 갖추기', hint: '시대와 관계없이 지금 마을에 있는 서로 다른 종류를 세어요.'}
  ]},
  'three-kingdoms': {unlockQuestions: 12, story: '세 나라의 생활과 대표 활동을 알아보는 전시회를 열어요. 삼국의 건물·장식에 여러 시대의 풍경을 더해, 친구에게 들려주고 싶은 이야기가 있는 마당을 꾸며 보세요.', objectives: [
    {kind: 'quiz', era: 1, target: 16, label: '삼국 문제 16개 익히기', hint: '이전에 익힌 삼국 문제도 모두 인정해요.'},
    {kind: 'building', era: 1, target: 3, label: '삼국 건물·꾸미기 3종 갖추기', hint: '지금 마을에 있는 서로 다른 삼국 건물과 장식을 세어요.'},
    {kind: 'building', scope: 'village', target: 6, label: '마을 건물·꾸미기 6종 함께 갖추기', hint: '여러 시대의 건물과 장식을 함께 놓아 전시회를 준비해요.'}
  ]},
  'goryeo-artisans': {unlockQuestions: 14, story: '배움과 제작을 함께 살펴보는 장인의 뜰을 준비해요. 고려 전기 이야기를 익히고 청자 가마와 작은 진열대를 세운 뒤, 여러 시대의 풍경으로 전시 마당을 완성해 보세요.', objectives: [
    {kind: 'quiz', era: 3, target: 18, label: '고려 전기 문제 18개 익히기', hint: '옛 기록과 새로 익힌 정답을 함께 모아요. 심화 문제는 필수가 아니에요.'},
    {kind: 'building', era: 3, ids: ['kiln', 'artisan-shelf'], target: 2, label: '청자 가마와 장인의 작은 진열대 갖추기', hint: '청자 가마 1채와 장인의 작은 진열대 1개를 지금 마을에 놓아요.'},
    {kind: 'building', scope: 'village', target: 7, label: '마을 건물·꾸미기 7종 함께 갖추기', hint: '여러 시대의 풍경을 모아 장인의 뜰을 꾸며요.'}
  ]}
});
const ACCESS_ORIGINS = ['legacy-open', 'legacy-started', 'legacy-claimed', 'earned'];
export const createScenarioAccess = () => ({version: SCENARIO_ACCESS_VERSION, currentPolicy: CURRENT_SCENARIO_POLICY, entries: {}});
const knownPolicy = value => value === 1 || value === CURRENT_SCENARIO_POLICY;
function policyScenario(scenario, policyVersion) {
  if (policyVersion === 1) return {...scenario, policyVersion: 1};
  const policy = SCENARIO_POLICY_2[scenario.id];
  return {...scenario, policyVersion: CURRENT_SCENARIO_POLICY, story: policy.story,
    unlock: scenario.unlock.map(item => item.kind === 'quiz' ? {...item, target: policy.unlockQuestions, label: item.label.replace(/\d+개/, `${policy.unlockQuestions}개`)} : item),
    objectives: policy.objectives};
}
const satisfiedUnlock = (scenario, nation, DATA, observed) => contentAvailable(scenario, DATA) && scenario.unlock.every(item => criterionProgress(item, nation, DATA, observed).complete);

/** Capture the cutover once, before applying stronger requirements. Merely
 * missing part of an existing book is never interpreted as an empty book. */
function captureAccess(draft, DATA) {
  if (!DATA) return;
  const observed = facts(draft, DATA), recordedAt = timestamp();
  if (!own(draft, 'scenarioAccess')) {
    const book = createScenarioAccess();
    for (const scenario of SCENARIOS) {
      const progress = draft.scenarioProgress?.[scenario.id];
      const origin = progress?.claimedAt ? 'legacy-claimed' : progress?.startedAt ? 'legacy-started' : satisfiedUnlock(scenario, draft, DATA, observed) ? 'legacy-open' : null;
      if (origin) book.entries[scenario.id] = {policyVersion: 1, origin, recordedAt};
    }
    draft.scenarioAccess = book;
  }
  const book = draft.scenarioAccess;
  if (!record(book) || book.version !== SCENARIO_ACCESS_VERSION || book.currentPolicy !== CURRENT_SCENARIO_POLICY || !record(book.entries)) return;
  for (const scenario of SCENARIOS) {
    // An active expedition without its existing access entry is a damaged
    // contract, not permission to replace its original goals with policy 2.
    const progress = draft.scenarioProgress?.[scenario.id];
    if (!own(book.entries, scenario.id) && !progress?.startedAt && !progress?.claimedAt && satisfiedUnlock(policyScenario(scenario, CURRENT_SCENARIO_POLICY), draft, DATA, observed)) {
      book.entries[scenario.id] = {policyVersion: CURRENT_SCENARIO_POLICY, origin: 'earned', recordedAt};
    }
  }
}

/** Add an empty optional expedition book once; never rewrite existing progress. */
export function normalizeScenarioState(nation, DATA) {
  if (!record(nation)) return nation;
  const draft = clone(nation);
  // A partially missing versioned book is invalid, not permission to re-award it.
  if (draft.scenarioVersion === undefined && draft.scenarioProgress === undefined && draft.scenarioRewards === undefined) {
    draft.scenarioVersion = SCENARIO_VERSION;
    draft.scenarioProgress = {};
    draft.scenarioRewards = [];
  }
  captureAccess(draft, DATA);
  return draft;
}

/** The base transaction calls this after a successful learning/building/claim
 * action, so earned access survives JSON reloads and future policy changes. */
export function recordScenarioAccess(nation, DATA) {
  if (!record(nation) || !DATA) return failure('원정 조건을 확인할 역사 자료가 필요합니다.');
  const draft = normalizeScenarioState(nation, DATA);
  const valid = validateScenarioState(draft);
  if (!valid.ok) return failure(valid.errors[0]);
  nation.scenarioAccess = draft.scenarioAccess;
  return {ok: true};
}

function facts(nation, DATA) {
  const questions = new Map((DATA?.questions || []).map(item => [item.id, item]));
  const treasures = new Map((DATA?.treasures || []).map(item => [item.id, item]));
  const buildings = new Map((DATA?.buildings || []).map(item => [item.id, item]));
  const era = integer(nation?.era) ? nation.era : -1;
  const learned = new Set((Array.isArray(nation?.mastered) ? nation.mastered : []).filter(id => {
    const question = questions.get(id);
    const correct = nation?.attempts?.[id]?.correct;
    return question && question.era <= era && integer(correct) && correct > 0;
  }));
  const collected = new Set((Array.isArray(nation?.treasures) ? nation.treasures : []).map(item => item?.id).filter(id => treasures.has(id) && treasures.get(id).era <= era));
  const exhibited = new Set((Array.isArray(nation?.exhibits) ? nation.exhibits : []).filter(id => collected.has(id)));
  const constructed = new Set((Array.isArray(nation?.buildings) ? nation.buildings : []).filter(item => {
    const building = buildings.get(item?.id);
    return building && building.era <= era && integer(item.level) && item.level >= 1 && item.level <= 3;
  }).map(item => item.id));
  return { era, questions, treasures, buildings, learned, collected, exhibited, constructed };
}

function criterionProgress(criterion, nation, DATA, observed) {
  let current = 0, target = criterion.target || 1, action = null;
  let currentLabel = '', targetLabel = '';
  const eraName = id => DATA?.eras?.find(item => item.id === id)?.name || ['고조선', '삼국', '통일신라와 발해', '고려 전기', '고려 후기', '조선 전기', '조선 후기', '근현대'][id] || '시작 전';
  if (criterion.kind === 'era') {
    current = Math.max(0, observed.era + 1); target = criterion.era + 1;
    currentLabel = eraName(observed.era); targetLabel = eraName(criterion.era);
    action = { view: 'garden' };
  } else if (criterion.kind === 'prerequisite') {
    current = nation?.scenarioProgress?.[criterion.scenarioId]?.claimedAt ? 1 : 0;
    currentLabel = current ? '완료 보상 받음' : '아직 완료 전'; targetLabel = '완료 보상 받기';
  } else if (criterion.kind === 'quiz') {
    current = [...observed.learned].filter(id => observed.questions.get(id).era === criterion.era).length;
    action = { type: 'learn', era: criterion.era };
  } else if (criterion.kind === 'treasure' || criterion.kind === 'exhibit') {
    const ids = criterion.kind === 'treasure' ? observed.collected : observed.exhibited;
    current = [...ids].filter(id => observed.treasures.get(id).era === criterion.era).length;
    action = { view: 'treasures', era: criterion.era };
  } else if (criterion.kind === 'building') {
    current = [...observed.constructed].filter(id => criterion.ids ? criterion.ids.includes(id) : criterion.scope === 'village' || observed.buildings.get(id).era === criterion.era).length;
    action = { view: 'build', filter: 'all' };
  }
  const unit = criterion.kind === 'quiz' ? '개' : '종';
  return {
    ...criterion, current, target, complete: current >= target,
    progress: Math.max(0, Math.min(100, Math.round(current / target * 100))),
    currentLabel: currentLabel || `${current}${unit}`, targetLabel: targetLabel || `${target}${unit}`, action
  };
}

function contentAvailable(scenario, DATA) {
  if (!DATA?.eras?.some(era => era.id === scenario.era)) return false;
  return [...scenario.unlock, ...scenario.objectives].every(criterion => {
    if (criterion.kind === 'quiz') return (DATA.questions || []).filter(item => item.era === criterion.era).length >= criterion.target;
    if (criterion.kind === 'treasure' || criterion.kind === 'exhibit') return (DATA.treasures || []).filter(item => item.era === criterion.era).length >= criterion.target;
    if (criterion.kind === 'building') return (DATA.buildings || []).filter(item => criterion.ids ? criterion.ids.includes(item.id) : criterion.scope === 'village' || item.era === criterion.era).length >= criterion.target;
    return true;
  });
}

/** Every counter is derived from saved learning/ownership records, never a request. */
export function getScenarios(nation, DATA) {
  const state = normalizeScenarioState(nation, DATA), observed = facts(state, DATA);
  return SCENARIOS.map(definition => {
    const access = state?.scenarioAccess?.entries?.[definition.id];
    const policyVersion = knownPolicy(access?.policyVersion) ? access.policyVersion : CURRENT_SCENARIO_POLICY;
    const scenario = policyScenario(definition, policyVersion);
    const entry = record(state?.scenarioProgress?.[scenario.id]) ? state.scenarioProgress[scenario.id] : null;
    const unlock = scenario.unlock.map(item => criterionProgress(item, state, DATA, observed));
    const objectives = scenario.objectives.map(item => criterionProgress(item, state, DATA, observed));
    const available = contentAvailable(scenario, DATA);
    const accessGranted = !!access && knownPolicy(access.policyVersion);
    const unlocked = accessGranted || available && unlock.every(item => item.complete);
    const started = !!entry?.startedAt, claimed = !!entry?.claimedAt;
    const goalsMet = objectives.every(item => item.complete);
    const canStart = available && unlocked && !started && !claimed;
    const canClaim = available && unlocked && started && goalsMet && !claimed;
    const status = claimed ? 'claimed' : canClaim ? 'ready' : started ? 'active' : canStart ? 'available' : 'locked';
    return {
      ...scenario, unlock, objectives, available, unlocked, started, claimed, goalsMet, canStart, canClaim, status, accessGranted,
      completedObjectives: claimed ? objectives.length : objectives.filter(item => item.complete).length,
      progress: claimed ? 100 : Math.round(objectives.reduce((sum, item) => sum + item.progress, 0) / objectives.length),
      startedAt: entry?.startedAt || null, claimedAt: entry?.claimedAt || null,
      reward: SCENARIO_REWARDS[scenario.rewardId]
    };
  });
}

/** Pair every claimed expedition with exactly one known decorative reward. */
export function validateScenarioState(nation) {
  const errors = [];
  const check = (condition, message) => { if (!condition) errors.push(message); };
  if (!record(nation)) return { ok: false, errors: ['나라 상태 객체가 필요합니다.'] };
  const state = normalizeScenarioState(nation);
  check(state.scenarioVersion === SCENARIO_VERSION, '원정 저장 버전이 올바르지 않습니다.');
  check(record(state.scenarioProgress), '원정 진행 기록이 올바르지 않습니다.');
  check(Array.isArray(state.scenarioRewards), '원정 보상 목록이 올바르지 않습니다.');
  if (!record(state.scenarioProgress) || !Array.isArray(state.scenarioRewards)) return { ok: false, errors };
  if (own(state, 'scenarioAccess')) {
    const book = state.scenarioAccess;
    check(record(book) && book.version === SCENARIO_ACCESS_VERSION && book.currentPolicy === CURRENT_SCENARIO_POLICY && record(book.entries), '원정 개방 권리 장부가 올바르지 않습니다.');
    if (record(book?.entries)) for (const [id, entry] of Object.entries(book.entries)) {
      check(!!scenarioById(id) && record(entry) && knownPolicy(entry.policyVersion) && ACCESS_ORIGINS.includes(entry.origin) && validTime(entry.recordedAt), '원정 개방 권리 기록이 올바르지 않습니다.');
      if (record(entry)) {
        check(Object.keys(entry).every(key => ['policyVersion', 'origin', 'recordedAt'].includes(key)), '원정 개방 권리에 알 수 없는 값이 있습니다.');
        check(entry.policyVersion === 1 ? entry.origin?.startsWith('legacy-') : entry.origin === 'earned', '원정 개방 규칙과 권리의 출처가 다릅니다.');
      }
    }
    if (record(book?.entries)) for (const [id, progress] of Object.entries(state.scenarioProgress)) {
      if (progress?.startedAt || progress?.claimedAt) check(own(book.entries, id), '진행 중이거나 완료한 원정의 개방 권리 기록이 빠져 있습니다.');
    }
  }
  check(new Set(state.scenarioRewards).size === state.scenarioRewards.length, '같은 원정 보상이 중복되어 있습니다.');
  for (const id of state.scenarioRewards) check(typeof id === 'string' && SCENARIO_REWARD_IDS.includes(id), '알 수 없는 원정 보상입니다.');
  for (const [id, entry] of Object.entries(state.scenarioProgress)) {
    const scenario = scenarioById(id);
    check(!!scenario, '알 수 없는 원정 진행 기록입니다.');
    check(record(entry), '원정 시작 기록이 올바르지 않습니다.');
    if (!scenario || !record(entry)) continue;
    check(Object.keys(entry).every(key => ['startedAt', 'claimedAt'].includes(key)), '원정에 알 수 없는 진행 값이 있습니다.');
    check(validTime(entry.startedAt), '원정 시작 시간이 올바르지 않습니다.');
    check(own(entry, 'claimedAt') && (entry.claimedAt === null || validTime(entry.claimedAt)), '원정 보상 시간이 올바르지 않습니다.');
    if (entry.claimedAt !== null && validTime(entry.claimedAt) && validTime(entry.startedAt)) check(entry.claimedAt >= entry.startedAt, '원정 보상 시간이 시작 시간보다 빠릅니다.');
    // Eligibility belongs to start/claim, not save validation: later decorating
    // and building changes must never revoke an earned title or block the game.
    check(state.scenarioRewards.includes(scenario.rewardId) === !!entry.claimedAt, '원정 완료 기록과 받은 보상이 일치하지 않습니다.');
  }
  for (const rewardId of state.scenarioRewards) {
    const reward = SCENARIO_REWARDS[rewardId];
    if (reward) check(validTime(state.scenarioProgress[reward.scenarioId]?.claimedAt), '완료하지 않은 원정의 보상을 가질 수 없습니다.');
  }
  return { ok: errors.length === 0, errors };
}

function action(nation, scenarioId, DATA, work) {
  if (!record(nation) || !integer(nation.era) || !Array.isArray(nation.mastered) || !record(nation.attempts) || !Array.isArray(nation.treasures) || !Array.isArray(nation.exhibits) || !Array.isArray(nation.buildings)) return failure('나라 기록을 다시 불러온 뒤 원정을 시작해 주세요.');
  const scenario = scenarioById(scenarioId);
  if (!scenario) return failure('원정 수첩에서 시나리오를 다시 골라 주세요.');
  const draft = normalizeScenarioState(nation, DATA);
  const before = validateScenarioState(draft, DATA);
  if (!before.ok) return failure(`원정 기록을 확인해 주세요: ${before.errors[0]}`);
  const progress = getScenarios(draft, DATA).find(item => item.id === scenario.id);
  const result = work(draft, progress);
  if (!result.ok) return result;
  const after = validateScenarioState(draft, DATA);
  if (!after.ok) return failure(`원정 기록을 저장할 수 없습니다: ${after.errors[0]}`);
  // The base engine's transaction owns timestamps, activity and durable saving.
  // This module changes only the optional scenario book, even when called alone.
  nation.scenarioVersion = draft.scenarioVersion;
  nation.scenarioProgress = draft.scenarioProgress;
  nation.scenarioRewards = draft.scenarioRewards;
  nation.scenarioAccess = draft.scenarioAccess;
  return result;
}

/** The server passes only scenarioId, not unlock flags, counts, or rewards. */
export function startScenario(nation, scenarioId, DATA) {
  return action(nation, scenarioId, DATA, (draft, progress) => {
    if (progress.claimed) return failure('이미 완료 보상을 받은 원정이에요. 받은 깃발을 마을에서 자랑해 보세요.');
    if (progress.started) return failure('이미 진행 중인 원정이에요. 원정 수첩의 목표를 이어 가요.');
    if (!progress.available) return failure('이 원정은 교실의 전체 역사 자료에서 열려요.');
    if (!progress.unlocked) return failure(`원정을 열려면 ${progress.unlock.find(item => !item.complete)?.label || '앞선 조건을 완료하기'}가 필요해요.`);
    draft.scenarioProgress[progress.id] = { startedAt: timestamp(), claimedAt: null };
    return { ok: true, scenarioId: progress.id, status: progress.goalsMet ? 'ready' : 'active', message: `「${progress.name}」 원정을 시작했어요. 이전에 달성한 기록도 바로 인정해요.` };
  });
}

export function claimScenario(nation, scenarioId, DATA) {
  return action(nation, scenarioId, DATA, (draft, progress) => {
    if (progress.claimed || draft.scenarioRewards.includes(progress.rewardId)) return failure('이 원정의 칭호와 전시 깃발은 이미 받았어요.');
    if (!progress.started) return failure('먼저 원정 수첩에서 원정 시작을 눌러 주세요.');
    if (!progress.canClaim) return failure(`완료 보상을 받으려면 ${progress.objectives.find(item => !item.complete)?.label || '원정의 모든 조건'}를 마쳐 주세요.`);
    draft.scenarioProgress[progress.id].claimedAt = timestamp();
    draft.scenarioRewards.push(progress.rewardId);
    return { ok: true, scenarioId: progress.id, status: 'claimed', rewardId: progress.rewardId, reward: clone(progress.reward), message: `「${progress.reward.title}」 칭호와 ${progress.reward.flagName}을 받았어요! 마을 전시마당에 새로운 깃발이 생겨요.` };
  });
}

export function getScenarioRewards(nation) {
  return [...new Set(Array.isArray(nation?.scenarioRewards) ? nation.scenarioRewards : [])].filter(id => SCENARIO_REWARD_IDS.includes(id)).map(id => SCENARIO_REWARDS[id]);
}
