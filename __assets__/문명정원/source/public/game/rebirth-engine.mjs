import {REBIRTH_VERSION, REBIRTH_CONFIG as CONFIG, REBIRTH_TRADITIONS} from './rebirth-config.mjs';
import {clonePhotoFace} from './photo-face.mjs';

const clone = value => JSON.parse(JSON.stringify(value));
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const amount = value => Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000_000;
const stamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const round = value => Math.round(value * 1e8) / 1e8;
const rarities = Object.keys(CONFIG.baseCharacterWeights);
const traditionExists = id => REBIRTH_TRADITIONS.some(item => item.id === id);
const fail = message => ({ok: false, message});

/** Absent metadata is an untouched pre-v11 nation, never an automatic rebirth. */
export function validateRebirthState(state) {
  if (state?.rebirth === undefined) return {ok: true, errors: []};
  const value = state?.rebirth, errors = [];
  const check = (test, message) => { if (!test) errors.push(message); };
  if (!record(value)) return {ok: false, errors: ['문명 계승 기록이 올바르지 않습니다.']};
  check(value.version === REBIRTH_VERSION, '문명 계승 저장 버전이 올바르지 않습니다.');
  check(Number.isSafeInteger(value.cycle) && value.cycle >= 1 && value.cycle <= CONFIG.maximumCycle, '문명 계승 횟수가 올바르지 않습니다.');
  check(traditionExists(value.tradition), '선택한 계승 전통이 올바르지 않습니다.');
  check(amount(value.lifetimeMastered) && amount(value.lifetimeAnswered) && value.lifetimeAnswered >= value.lifetimeMastered, '지난 문명의 학습 통계가 올바르지 않습니다.');
  check(stamp(value.lastRebornAt), '문명 계승 시간이 올바르지 않습니다.');
  if (value.lastRequestId !== undefined) check(typeof value.lastRequestId === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(value.lastRequestId), '문명 계승 요청 기록이 올바르지 않습니다.');
  return {ok: errors.length === 0, errors};
}

export function getRebirthBonuses(state) {
  const cycle = Number.isSafeInteger(state?.rebirth?.cycle) && state.rebirth.cycle > 0 ? Math.min(state.rebirth.cycle, CONFIG.maximumCycle) : 0;
  const appliedCycles = Math.min(CONFIG.bonusCycleCap, cycle), tradition = cycle ? state.rebirth.tradition : null;
  const characterRarityPercent = Object.fromEntries(rarities.map(rarity => [rarity, round(CONFIG.baseCharacterWeights[rarity] + appliedCycles * CONFIG.rarityPerCycle[rarity] + (tradition === 'collector' ? CONFIG.collectorRarityBonus[rarity] : 0))]));
  const starterResources = cycle ? {...CONFIG.starterBase, wood: CONFIG.starterBase.wood + appliedCycles * CONFIG.starterPerCycle.wood, grain: CONFIG.starterBase.grain + appliedCycles * CONFIG.starterPerCycle.grain} : {};
  return {cycle, appliedCycles, cycleCap: CONFIG.bonusCycleCap, tradition, characterRarityPercent, starterResources,
    buildDiscountPercent: tradition === 'architect' ? CONFIG.architectDiscountPercent : 0,
    productionDiscountPercent: tradition === 'producer' ? CONFIG.producerDiscountPercent : 0,
    merchantExtraTrades: tradition === 'merchant' ? CONFIG.merchantExtraTrades : 0};
}

function learningSummary(state, DATA) {
  const questions = (DATA?.questions || []).filter(question => question.learningTrack !== 'playful');
  const ids = new Set(questions.map(question => question.id));
  const mastered = new Set((state?.mastered || []).filter(id => ids.has(id) && state.attempts?.[id]?.correct > 0));
  const attempts = Object.entries(state?.attempts || {}).filter(([id]) => ids.has(id));
  return {masteredCount: mastered.size, answeredCount: attempts.reduce((sum, [, attempt]) => sum + (attempt.count || 0), 0), correctCount: attempts.reduce((sum, [, attempt]) => sum + (attempt.correct || 0), 0),
    finalEraBasicCount: questions.filter(question => question.era === CONFIG.requiredEra && (question.learningTrack || 'basic') === 'basic' && mastered.has(question.id)).length};
}

export function getRebirthStatus(state, DATA) {
  const cycle = state?.rebirth?.cycle || 0, learning = learningSummary(state, DATA);
  const requirements = [
    {id: 'era', label: '마지막 시대 도달', current: state?.era ?? 0, target: CONFIG.requiredEra},
    {id: 'mastered', label: '이번 나라에서 서로 다른 역사 문제 정답', current: learning.masteredCount, target: CONFIG.requiredMastered},
    {id: 'final-era-basic', label: '마지막 시대의 기본 역사 문제 정답', current: learning.finalEraBasicCount, target: CONFIG.requiredFinalEraBasic}
  ].map(requirement => ({...requirement, met: requirement.current >= requirement.target}));
  const eligible = validateRebirthState(state).ok && cycle < CONFIG.maximumCycle && requirements.every(requirement => requirement.met);
  return {version: REBIRTH_VERSION, cycle, count: cycle, eligible, canRebirth: eligible, requirements, traditions: clone(REBIRTH_TRADITIONS), bonuses: getRebirthBonuses(state), nextBonuses: getRebirthBonuses({rebirth: {cycle: cycle + 1, tradition: null}})};
}

function minimumRankFor(state) {
  if ((state?.pityLegendary || 0) + 1 >= 60) return 3;
  if ((state?.pityEpic || 0) + 1 >= 30) return 2;
  if ((state?.pityRare || 0) + 1 >= 10) return 1;
  return -1;
}

/** Exact next-draw grade probabilities, including pity and authored pool fallback. */
export function getCharacterDrawOdds(state, DATA) {
  const weights = getRebirthBonuses(state).characterRarityPercent;
  const pool = (DATA?.characters || []).filter(character => character.era === state?.era);
  const existing = rarities.filter(rarity => pool.some(character => character.rarity === rarity));
  const minimumRank = minimumRankFor(state), effective = Object.fromEntries(rarities.map(rarity => [rarity, 0]));
  if (existing.length) {
    if (minimumRank >= 0) {
      const eligible = existing.filter(rarity => rarities.indexOf(rarity) >= minimumRank);
      if (eligible.length) {
        const total = eligible.reduce((sum, rarity) => sum + weights[rarity], 0);
        for (const rarity of eligible) effective[rarity] = weights[rarity] / total * 100;
      } else effective[existing[existing.length - 1]] = 100;
    } else {
      for (const rarity of rarities) effective[existing.includes(rarity) ? rarity : existing[existing.length - 1]] += weights[rarity];
    }
  }
  return {era: state?.era, available: pool.length > 0, rarities: rarities.map(rarity => ({rarity, percent: round(effective[rarity]), basePercent: CONFIG.baseCharacterWeights[rarity], boostedPercent: weights[rarity]})), pity: {rare: 10, epic: 30, legendary: 60}, minimumRarity: minimumRank < 0 ? null : rarities[minimumRank]};
}

/** The old first play-through remains exactly uniform without replacement. */
export function getTreasureItemWeight(state, treasure) {
  const bonuses = getRebirthBonuses(state);
  if (!bonuses.cycle) return 1;
  const rarity = rarities.includes(treasure?.rarity) ? treasure.rarity : 'common';
  return bonuses.characterRarityPercent[rarity] / CONFIG.baseCharacterWeights[rarity];
}

export function getTreasureDrawOdds(state, DATA, {era = state?.era} = {}) {
  const owned = new Set((state?.treasures || []).map(treasure => treasure.id));
  const remaining = (DATA?.treasures || []).filter(treasure => treasure.era === era && !owned.has(treasure.id));
  const total = remaining.reduce((sum, treasure) => sum + getTreasureItemWeight(state, treasure), 0);
  return {era, available: era === state?.era && remaining.length > 0, remaining: remaining.length, withoutReplacement: true,
    rarities: rarities.map(rarity => { const candidates = remaining.filter(treasure => (rarities.includes(treasure.rarity) ? treasure.rarity : 'common') === rarity); return {rarity, remaining: candidates.length, percent: total ? round(candidates.reduce((sum, treasure) => sum + getTreasureItemWeight(state, treasure), 0) / total * 100) : 0}; })};
}

function createArchive(state, DATA, adapters, timestamp) {
  const learning = learningSummary(state, DATA), identity = adapters.getVillageIdentity(state, DATA);
  const avatar = {};
  for (const key of ['skin', 'hair', 'hairStyle', 'outfitColor', 'outfitEra']) if (state.avatar?.[key] !== undefined) avatar[key] = clone(state.avatar[key]);
  avatar.equipment = {hand: state.avatar.equipment.hand, head: state.avatar.equipment.head};
  const snapshot = {era: state.era, landLevel: state.landLevel,
    buildings: state.buildings.map(({uid, id, x, y, level}) => ({uid, id, x, y, level})),
    treasures: state.treasures.map(({id}) => ({id})), exhibits: clone(state.exhibits),
    characters: state.characters.map(({id, level, copies}) => ({id, level, copies})), activeCharacterId: state.activeCharacterId, villageCharacterIds: clone(state.villageCharacterIds),
    avatar, avatarProfile: {level: adapters.getAvatarProfile(state, DATA).level}, cosmetics: {equipped: clone(state.cosmetics.equipped)}, villageThemeId: state.villageThemeId,
    rebirth: {cycle: state.rebirth?.cycle || 0, monuments: clone(state.rebirth?.monuments || [])},
    villageDevelopmentLevels: clone(identity.developmentLevels), developmentVisualLevel: adapters.getDevelopmentStatus(state, DATA).visualLevel};
  return {version: REBIRTH_VERSION, cycle: state.rebirth?.cycle || 0, nationName: state.nationName, era: state.era, createdAt: state.createdAt, completedAt: timestamp, tradition: state.rebirth?.tradition || null,
    summary: {...learning, buildingCount: state.buildings.length, treasureCount: state.treasures.length, characterCount: state.characters.length, landLevel: state.landLevel, landSize: 9 + state.landLevel * 2, score: adapters.getScore(state, DATA)}, snapshot};
}

/** Return a new state plus a detached public village archive. No DB or network access. */
export function createRebirthResult(state, {tradition, nationName, keepFace = false, expectedCycle} = {}, DATA, adapters) {
  const draft = adapters.normalizeNation(state, DATA), validation = adapters.validateNation(draft, DATA);
  if (!validation.ok) return fail(`나라 정보를 확인해 주세요: ${validation.errors[0]}`);
  const status = getRebirthStatus(draft, DATA);
  if (!Number.isSafeInteger(expectedCycle) || expectedCycle !== status.cycle) return fail('나라의 계승 회차가 달라졌어요. 새로고침 후 다시 확인해 주세요.');
  if (!status.eligible) return fail('마지막 시대와 이번 나라의 학습 조건을 채운 뒤 문명을 계승할 수 있어요.');
  if (!traditionExists(tradition)) return fail('이번 나라의 계승 전통을 하나 골라 주세요.');
  if (typeof keepFace !== 'boolean') return fail('얼굴 그림 유지 여부를 확인해 주세요.');
  const nextName = nationName === undefined ? draft.nationName : typeof nationName === 'string' ? nationName.trim() : '';
  if (!nextName || nextName.length > 24) return fail('새 나라 이름은 1~24자로 입력해 주세요.');
  const timestamp = new Date().toISOString(), archive = createArchive(draft, DATA, adapters, timestamp), learning = learningSummary(draft, DATA);
  const next = adapters.createNation({nickname: draft.nickname, nationName: nextName, startEra: 0}, DATA);
  next.rebirth = {version: REBIRTH_VERSION, cycle: status.cycle + 1, tradition,
    lifetimeMastered: (draft.rebirth?.lifetimeMastered || 0) + learning.masteredCount,
    lifetimeAnswered: (draft.rebirth?.lifetimeAnswered || 0) + learning.answeredCount, lastRebornAt: timestamp,
    challengesClaimed: [], monuments: clone(draft.rebirth?.monuments || [])};
  const bonuses = getRebirthBonuses(next);
  for (const [key, value] of Object.entries(bonuses.starterResources)) next.resources[key] += value;
  if (keepFace && draft.avatar?.photoFace) next.avatar.photoFace = clonePhotoFace(draft.avatar.photoFace);
  next.activity = [{type: 'rebirth', message: `${status.cycle + 1}번째 문명 계승! 새로운 ${nextName}의 역사를 시작했어요.`, at: timestamp}, ...next.activity].slice(0, 40);
  const after = adapters.validateNation(next, DATA);
  if (!after.ok) return fail(`새 나라를 확인해 주세요: ${after.errors[0]}`);
  return {ok: true, state: next, archive, cycle: next.rebirth.cycle, message: `${archive.nationName}의 역사를 보관하고 ${nextName}에서 새 문명을 시작했어요.`};
}
