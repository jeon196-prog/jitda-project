/** 문명 정원: server/browser shared, JSON-only learning and town simulation. */
import {normalizeScenarioState,validateScenarioState,startScenario as beginScenario,claimScenario as finishScenario,createScenarioAccess,recordScenarioAccess} from './scenario-engine.mjs';
import {getTreasureBonuses,getTreasureEffectCaps,TREASURE_EFFECT_CAPS} from './treasure-effects.mjs';
import {getCharacterEffect,getCharacterBuildingBonus} from './character-effects.mjs';
export {getCharacterEffect} from './character-effects.mjs';
import {normalizeDevelopmentState,validateDevelopmentState,getDevelopmentBonuses,getDevelopmentStatus,getProductionStatus,applyProductionLearning,hasActiveProductionAt,investDevelopment as investCity,startProduction as beginProduction,claimProduction as receiveProduction,cancelProduction as stopProduction} from './development-engine.mjs';
export {getDevelopmentStatus,getProductionStatus} from './development-engine.mjs';
import {normalizeHiddenMissionState,validateHiddenMissionState,discoverHiddenMissions,getHiddenMissionStatus,claimHiddenMission as receiveHiddenMission} from './hidden-missions.mjs';
export {discoverHiddenMissions,getHiddenMissionStatus} from './hidden-missions.mjs';
import {getVillageIdentity,getVillageThemes,validateVillageTheme,selectVillageTheme} from './village-identity.mjs';
export {getVillageIdentity,getVillageThemes} from './village-identity.mjs';
import {emptyScenarioResearch,normalizeLegacyScenarioResearch,validateLegacyScenarioResearch,getLegacyScenarioRecovery,applyScenarioResearchLearning,claimScenarioResearch as receiveScenarioResearch} from './legacy-scenario-research.mjs';
export {getLegacyScenarioRecovery} from './legacy-scenario-research.mjs';
import {normalizeCosmeticState,validateCosmeticState,getCosmetics,getCosmeticItem,getCosmeticStudyProgress,shopItemStatus,recordCosmeticLearning,COSMETIC_SLOTS} from './cosmetic-shop.mjs';
export {getCosmetics,getCosmeticStudyProgress,shopItemStatus} from './cosmetic-shop.mjs';
import {validatePhotoFace,clonePhotoFace} from './photo-face.mjs';
import {validateRebirthState,getRebirthBonuses,getRebirthStatus,getCharacterDrawOdds,getTreasureDrawOdds,getTreasureItemWeight,createRebirthResult} from './rebirth-engine.mjs';
export {getRebirthBonuses,getRebirthStatus,getCharacterDrawOdds,getTreasureDrawOdds} from './rebirth-engine.mjs';
import {getRebirthChallenges,validateRebirthChallengeState,claimRebirthChallenge as receiveRebirthChallenge} from './rebirth-challenges.mjs';
export {getRebirthChallenges} from './rebirth-challenges.mjs';

export const VERSION = 1;
export const GRID_SIZE = 9;
export const RARITIES = ['common', 'rare', 'epic', 'legendary'];
export const SUMMON_COST = 3;
export const EXCAVATION_COST = 3;
export const EXHIBIT_SLOTS = 3;
export const EXHIBIT_CULTURE = 3;
export const MAX_LAND_LEVEL = 3;
export const MERCHANT_DAILY_LIMIT = 5;
export const LAND_EXPANSIONS = Object.freeze([
  { level: 1, size: 11, requiredEra: 0, requiredCorrect: 12, cost: { wood: 240, grain: 160 } },
  { level: 2, size: 13, requiredEra: 2, requiredCorrect: 54, cost: { wood: 450, stone: 240, metal: 160 } },
  { level: 3, size: 15, requiredEra: 4, requiredCorrect: 90, cost: { wood: 700, stone: 350, coin: 250 } }
]);
const DAILY_TASKS = [
  { id: 'quiz3', name: '세 가지 역사 발견', description: '오늘 서로 다른 문제 3개를 맞혀요.', kind: 'answered', target: 3, reward: { wood: 24, grain: 16, excavation: 1 } },
  { id: 'quiz6', name: '여섯 걸음의 역사 산책', description: '오늘 서로 다른 문제 6개를 맞혀요.', kind: 'answered', target: 6, reward: { wood: 30, grain: 20, summon: 1, excavation: 1 } },
  { id: 'build1', name: '마을을 돌보는 손길', description: '오늘 건물을 새로 짓거나 한 번 강화해요.', kind: 'built', target: 1, reward: { wood: 16, grain: 12, summon: 1 } }
];
const MILESTONES = [
  { id: 'quiz12', name: '역사의 첫 갈래', kind: 'quiz', target: 12, reward: { wood: 40, summon: 2 } },
  { id: 'quiz40', name: '이야기를 잇는 탐험가', kind: 'quiz', target: 40, reward: { wood: 60, summon: 3 } },
  { id: 'quiz80', name: '역사의 깊이를 찾아서', kind: 'quiz', target: 80, reward: { wood: 80, summon: 4 } },
  { id: 'quiz144', name: '여덟 시대의 발자취', kind: 'quiz', target: 144, reward: { grain: 100, summon: 5 } },
  { id: 'quiz192', name: '우리 역사의 큰 도감', kind: 'quiz', target: 192, reward: { summon: 6, excavation: 3 } },
  { id: 'buildings8', name: '북적이는 작은 마을', kind: 'buildings', target: 8, reward: { wood: 40, grain: 30 } },
  { id: 'buildings20', name: '함께 사는 큰 마을', kind: 'buildings', target: 20, reward: { wood: 70, summon: 3 } },
  { id: 'buildings40', name: '나만의 문명 풍경', kind: 'buildings', target: 40, reward: { wood: 100, summon: 5 } },
  { id: 'treasures5', name: '첫 번째 보물 진열장', kind: 'treasures', target: 5, reward: { summon: 2, excavation: 1 } },
  { id: 'treasures15', name: '이야기가 모인 박물관', kind: 'treasures', target: 15, reward: { summon: 3, excavation: 2 } },
  { id: 'treasures40', name: '유물 속 시간을 모으다', kind: 'treasures', target: 40, reward: { summon: 5, excavation: 3 } },
  { id: 'land3', name: '드넓어진 나의 나라', kind: 'land', target: 3, reward: { wood: 100, summon: 5, excavation: 3 } }
];
const MERCHANT_PAIRS = [['wood', 'grain'], ['wood', 'stone'], ['stone', 'metal'], ['metal', 'celadon'], ['celadon', 'coin'], ['coin', 'paper'], ['paper', 'energy']];
export const AVATAR_OPTIONS = Object.freeze({
  skin: ['ivory', 'sand', 'honey', 'cocoa'],
  hair: ['ink', 'chestnut', 'brown'],
  hairStyle: ['short', 'bob', 'tied'],
  outfitColor: ['jade', 'sky', 'coral', 'lilac', 'ochre', 'cream']
});
export const DEFAULT_AVATAR = Object.freeze({ skin: 'sand', hair: 'ink', hairStyle: 'short', outfitColor: 'jade', outfitEra: 'auto', equipment: { hand: null, head: null } });
const SKILLS = ['build', 'farm', 'trade', 'culture', 'research'];
const RESOURCE_KEYS = ['wood', 'grain', 'stone', 'metal', 'celadon', 'coin', 'paper', 'energy', 'summon', 'excavation'];
const clone = value => JSON.parse(JSON.stringify(value));
const integer = value => typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const failure = message => ({ ok: false, message });
const getEra = (DATA, id) => DATA.eras.find(era => era.id === id);
const getCharacter = (DATA, id) => DATA.characters.find(character => character.id === id);
const getBuilding = (DATA, id) => DATA.buildings.find(building => building.id === id);
const getQuestion = (DATA, id) => DATA.questions.find(question => question.id === id);
const getTreasure = (DATA, id) => (DATA.treasures || []).find(treasure => treasure.id === id);
const now = () => new Date().toISOString();
// The caller cannot supply this clock. Server-authoritative rewards reset at midnight in Korea.
const koreaDay = () => new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
const validRewardDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00.000Z`)) && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;
const validTile = (x, y, state) => integer(x) && integer(y) && x >= 0 && y >= 0 && x < getGridSize(state) && y < getGridSize(state);
const newDailyTasks = () => ({ day: koreaDay(), answered: [], built: [], claimed: [] });

function currentDailyTasks(state) {
  return state.dailyTasks?.day === koreaDay() ? state.dailyTasks : newDailyTasks();
}

function trackDaily(state, field, value) {
  if (state.dailyTasks.day !== koreaDay()) state.dailyTasks = newDailyTasks();
  if (!state.dailyTasks[field].includes(value)) state.dailyTasks[field].push(value);
}

function commit(target, draft) {
  for (const key of Object.keys(target)) delete target[key];
  Object.assign(target, draft);
}

/** Explicit, server-confirmed new play-through. Legacy saves are never reset by loading. */
export function rebirth(state, options = {}, DATA) {
  const result = createRebirthResult(state, options, DATA, {createNation, normalizeNation, validateNation, getScore, getAvatarProfile, getVillageIdentity, getDevelopmentStatus});
  if (!result.ok) return result;
  const {state: next, ...publicResult} = result;
  commit(state, next);
  return publicResult;
}

export function claimRebirthChallenge(state, options = {}, DATA) {
  return transaction(state, DATA, 'claimRebirthChallenge', draft => receiveRebirthChallenge(draft, options, DATA));
}

/** Return a new JSON state; never reset or mutate the supplied saved nation. */
export function normalizeNation(state, DATA) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return state;
  const normalized = clone(state);
  // Add the collection feature once. A versioned record with missing fields is
  // invalid rather than a way to claim the welcome stamps a second time.
  if (normalized.version === VERSION && normalized.collectionVersion === undefined) {
    normalized.collectionVersion = 1;
    if (normalized.resources && typeof normalized.resources === 'object' && !Array.isArray(normalized.resources) && normalized.resources.excavation === undefined) normalized.resources.excavation = EXCAVATION_COST;
    if (normalized.treasures === undefined) normalized.treasures = [];
    if (normalized.exhibits === undefined) normalized.exhibits = Array(EXHIBIT_SLOTS).fill(null);
    if (normalized.lastSummonedId === undefined) normalized.lastSummonedId = null;
  }
  if (normalized.version === VERSION && normalized.avatarVersion === undefined) {
    normalized.avatarVersion = 1;
    if (normalized.avatar === undefined) normalized.avatar = clone(DEFAULT_AVATAR);
  }
  if (normalized.version === VERSION && normalized.expansionVersion === undefined) {
    normalized.expansionVersion = 1;
    if (normalized.landLevel === undefined) normalized.landLevel = 0;
    if (normalized.dailyTasks === undefined) normalized.dailyTasks = newDailyTasks();
    if (normalized.milestonesClaimed === undefined) normalized.milestonesClaimed = [];
    if (normalized.merchantDaily === undefined) normalized.merchantDaily = { day: koreaDay(), count: 0 };
  }
  if (normalized.version === VERSION && normalized.villageCharactersVersion === undefined && normalized.villageCharacterIds === undefined) {
    normalized.villageCharactersVersion = 1;
    const owned = Array.isArray(normalized.characters) ? normalized.characters : [];
    const selected = owned.find(character => character.id === normalized.activeCharacterId) || owned[0];
    normalized.villageCharacterIds = selected && typeof selected.id === 'string' ? [selected.id] : [];
  }
  if (normalized.villageThemeId === undefined) normalized.villageThemeId = 'auto';
  return normalizeCosmeticState(normalizeLegacyScenarioResearch(normalizeHiddenMissionState(normalizeDevelopmentState(normalizeScenarioState(normalized, DATA))), DATA), DATA);
}

function transaction(state, DATA, action, work) {
  const draft = normalizeNation(state, DATA);
  const valid = validateNation(draft, DATA);
  if (!valid.ok) return failure(`나라 정보를 확인해 주세요: ${valid.errors[0]}`);
  const result = work(draft);
  if (!result || !result.ok) return result || failure('요청을 처리할 수 없습니다.');
  const access = recordScenarioAccess(draft, DATA);
  if (!access.ok) return failure(access.message);
  const discoveries = discoverHiddenMissions(draft, DATA);
  if (!discoveries.ok) return failure(discoveries.message);
  result.hiddenMissionDiscovered = discoveries.newlyDiscovered;
  draft.lastActive = now();
  draft.activity = draft.activity || [];
  draft.activity.unshift({ type: action, message: result.message, at: draft.lastActive });
  draft.activity = draft.activity.slice(0, 40);
  const after = validateNation(draft, DATA);
  if (!after.ok) return failure(`변경 내용을 반영할 수 없습니다: ${after.errors[0]}`);
  commit(state, draft);
  return result;
}

function credit(state, reward) {
  for (const [resource, amount] of Object.entries(reward)) {
    if (resource === 'xp') state.xp += amount;
    else state.resources[resource] = (state.resources[resource] || 0) + amount;
  }
}

function charge(state, cost) {
  for (const [resource, amount] of Object.entries(cost)) {
    if ((state.resources[resource] || 0) < amount) return false;
  }
  for (const [resource, amount] of Object.entries(cost)) state.resources[resource] -= amount;
  return true;
}

export function createNation(meta = {}, DATA) {
  if (!DATA || !Array.isArray(DATA.eras) || !Array.isArray(DATA.questions) || !Array.isArray(DATA.buildings) || !Array.isArray(DATA.characters)) throw new Error('게임 자료가 올바르지 않습니다.');
  const nickname = typeof meta.nickname === 'string' ? meta.nickname.trim() : '';
  const nationName = typeof meta.nationName === 'string' ? meta.nationName.trim() : '';
  if (!nickname || nickname.length > 20) throw new Error('별명은 1~20자로 입력해 주세요.');
  if (!nationName || nationName.length > 24) throw new Error('나라 이름은 1~24자로 입력해 주세요.');
  const era = meta.startEra === undefined ? 0 : meta.startEra;
  if (!integer(era) || !getEra(DATA, era)) throw new Error('시작 시대가 올바르지 않습니다.');
  const starter = DATA.characters.find(character => character.era === 0 && character.rarity === 'common');
  if (!starter) throw new Error('첫 시대의 기본 인물 자료가 없습니다.');
  if (!getBuilding(DATA, 'hut') || !getBuilding(DATA, 'farm')) throw new Error('시작 건물 자료가 없습니다.');
  const resources = Object.fromEntries([...new Set([...RESOURCE_KEYS, ...Object.keys(DATA.resources || {})])].map(key => [key, 0]));
  resources.wood = 100; resources.grain = 70; resources.summon = 6; resources.excavation = EXCAVATION_COST;
  // Every pupil uses the classroom's teacher-selected starting era.
  if (era > 0) {
    for (const unlocked of DATA.eras.filter(item => item.id > 0 && item.id <= era)) resources[unlocked.currency] = Math.max(resources[unlocked.currency] || 0, 20);
  }
  const timestamp = now();
  const state = normalizeCosmeticState(normalizeHiddenMissionState(normalizeDevelopmentState({
    version: VERSION, collectionVersion: 1, avatarVersion: 1, expansionVersion: 1, villageCharactersVersion: 1, villageCharacterIds: [starter.id], villageThemeId: 'auto', scenarioVersion: 1, scenarioProgress: {}, scenarioRewards: [], scenarioAccess: createScenarioAccess(), legacyScenarioResearch: emptyScenarioResearch(), nickname, nationName, era, resources,
    landLevel: 0, dailyTasks: newDailyTasks(), milestonesClaimed: [], merchantDaily: { day: koreaDay(), count: 0 },
    avatar: clone(DEFAULT_AVATAR),
    treasures: [], exhibits: Array(EXHIBIT_SLOTS).fill(null), lastSummonedId: null,
    mastered: [], attempts: {}, xp: 0,
    buildings: [
      { uid: 'b1', id: 'hut', x: 4, y: 4, level: 1, paidCost: {}, starter: true },
      { uid: 'b2', id: 'farm', x: 5, y: 4, level: 1, paidCost: {}, starter: true }
    ],
    nextBuildingId: 3,
    characters: [{ id: starter.id, level: 1, copies: 1 }], activeCharacterId: starter.id,
    drawCount: 0, pityRare: 0, pityEpic: 0, pityLegendary: 0,
    createdAt: timestamp, lastActive: timestamp,
    activity: [{ type: 'create', message: `${nationName}에 첫 두 채의 건물이 세워졌습니다.`, at: timestamp }]
  })), DATA);
  const valid = validateNation(state, DATA);
  if (!valid.ok) throw new Error(`나라를 만들 수 없습니다: ${valid.errors[0]}`);
  return state;
}

export function getAvailableQuestions(state, DATA, options = {}) {
  if (integer(options)) options = { era: options };
  return DATA.questions.filter(question =>
    question.era <= state.era &&
    (options.era === undefined || question.era === options.era) &&
    (options.learningTrack === undefined || (question.learningTrack || 'basic') === options.learningTrack) &&
    (!options.unmasteredOnly || !state.mastered.includes(question.id))
  );
}

export function answerQuestion(state, { questionId, choice } = {}, DATA) {
  return transaction(state, DATA, 'quiz', draft => {
    const question = getQuestion(DATA, questionId);
    if (!question || question.era > draft.era) return failure('현재 시대와 이전 시대의 문제를 선택해 주세요.');
    if (!integer(choice) || choice < 0 || choice >= question.choices.length) return failure('보기 중 하나를 선택해 주세요.');
    if(question.learningTrack==='playful'){
      // Wordplay is entertainment, never historical mastery or an income path.
      // Keep all existing learning ledgers untouched, including incorrect answers.
      return {ok:true,correct:choice===question.answer,firstCorrect:false,rewardType:'none',learningTrack:'playful',reward:{},treasureReward:{},characterReward:{},productionProgress:{progressed:false},scenarioResearchProgress:{progressed:false},explanation:question.explanation,source:null,answer:question.answer,message:'잠깐 웃는 말놀이를 했어요. 역사 정답 수와 재료·점수는 그대로예요.'};
    }
    const attempt = draft.attempts[question.id] || { count: 0, wrong: 0, correct: 0 };
    const correct = choice === question.answer;
    const firstCorrect = correct && !draft.mastered.includes(question.id);
    attempt.count += 1;
    if (correct) attempt.correct += 1;
    else attempt.wrong += 1;
    draft.attempts[question.id] = attempt;
    const reward = {}, treasureReward = {}, characterReward = {};
    const today = koreaDay();
    const currency = getEra(DATA, question.era).currency;
    const exploration = question.rewardProfile === 'exploration';
    let rewardType = 'none';
    let productionProgress = {progressed: false, deferredWood: 0};
    let scenarioResearchProgress = {progressed: false};
    if (firstCorrect) {
      draft.mastered.push(question.id);
      if(exploration){Object.assign(reward,{xp:6});rewardType='exploration-first';}
      else{
        Object.assign(reward, { wood: 14, grain: 12, summon: 1, excavation: 1, xp: 20 });
        reward[currency] = (reward[currency] || 0) + 8;
        rewardType = 'first';
      }
    } else if (correct && attempt.lastRewardDay !== today) {
      if(exploration){Object.assign(reward,{xp:2});rewardType='exploration-review';}
      else{
        Object.assign(reward, { wood: 8, grain: 6, summon: 1, excavation: 1, xp: 0 });
        reward[currency] = (reward[currency] || 0) + 4;
        rewardType = 'review';
      }
    }
    if (rewardType !== 'none') {
      if(!exploration){
      const bonuses = getTreasureBonuses(draft, DATA);
      if (bonuses.grainBonus > 0) treasureReward.grain = bonuses.grainBonus;
      if (bonuses.currencyBonus > 0 && RESOURCE_KEYS.includes(currency) && !['summon', 'excavation'].includes(currency)) {
        treasureReward[currency] = (treasureReward[currency] || 0) + bonuses.currencyBonus;
      }
      // Harvest and learning displays may reward the same material. Merge first,
      // then cap the actual increase so changing exhibits cannot bypass the cap.
      for (const resource of Object.keys(treasureReward)) {
        const caps = getTreasureEffectCaps(draft);
        treasureReward[resource] = Math.min(resource === 'grain' ? caps.grainBonus : caps.currencyBonus, treasureReward[resource]);
        reward[resource] = (reward[resource] || 0) + treasureReward[resource];
      }
      const specialist = getCharacterEffect(draft, draft.activeCharacterId, DATA);
      if (specialist.grainBonus) characterReward.grain = specialist.grainBonus;
      if (specialist.currencyBonus && RESOURCE_KEYS.includes(currency) && !['summon', 'excavation'].includes(currency)) characterReward[currency] = (characterReward[currency] || 0) + specialist.currencyBonus;
      for (const resource of Object.keys(characterReward)) {
        // Even custom data that uses grain as era currency receives at most two
        // units from the one selected character, once per eligible question/day.
        characterReward[resource] = Math.min(2, characterReward[resource]);
        reward[resource] = (reward[resource] || 0) + characterReward[resource];
      }
      productionProgress = applyProductionLearning(draft, {questionId, rewardType, day: today, reward}, DATA);
      scenarioResearchProgress = applyScenarioResearchLearning(draft, {questionId, rewardType, day: today}, DATA);
      }
      credit(draft, reward);
      attempt.lastRewardDay = today;
      trackDaily(draft, 'answered', question.id);
      recordCosmeticLearning(draft, {questionId:question.id,day:today,rewardType}, DATA);
    }
    const message = exploration
      ? !correct ? '힌트를 읽고 다시 생각해 봐요. 재산은 줄어들지 않아요.' : rewardType==='exploration-first' ? '새로운 탐구를 기록했어요! 경험치6을 얻었어요. 탐구는 재료와 뽑기권을 지급하지 않아요.' : rewardType==='exploration-review' ? '다음 날 다시 기억했어요! 탐구 복습 경험치2를 얻었어요.' : '오늘의 탐구 보상은 이미 받았어요. 기록은 남고 재료와 경험치는 중복 지급되지 않아요.'
      : firstCorrect
      ? '새로운 역사 지식을 익혔어요! 자원과 인재 두루마리, 탐사 도장을 얻었습니다.'
      : rewardType === 'review' ? '하루 지나 다시 기억해 냈어요! 복습 자원과 인재 두루마리, 탐사 도장을 얻었습니다. 복습으로 경험치와 역사 성장 점수는 늘지 않습니다.'
        : correct ? '잘 기억하고 있어요! 오늘 보상을 받은 문제여서 추가 자원과 경험치는 없습니다. 한국 시간으로 내일 다시 복습하면 자원을 얻을 수 있어요.'
        : '괜찮아요. 해설을 읽고 다시 도전하세요. 자원이나 점수는 줄어들지 않습니다.';
    return { ok: true, correct, firstCorrect, rewardType, learningTrack:exploration?'exploration':'basic', reward, treasureReward, characterReward, productionProgress, scenarioResearchProgress, explanation: question.explanation, source: question.source || null, answer: question.answer, message };
  });
}

export function getProgress(state, DATA) {
  const era = getEra(DATA, state.era);
  const eraCorrect = state.mastered.filter(id => getQuestion(DATA, id)?.era === state.era).length;
  const questionCount = DATA.questions.filter(question => question.era === state.era&&question.learningTrack!=='playful').length;
  const required = Math.min(era.requiredCorrect || 18, Math.max(1, questionCount));
  const eraBuildingIds = new Set(DATA.buildings.filter(building => building.era === state.era).map(building => building.id));
  const eraBuildingCount = new Set(state.buildings.filter(building => eraBuildingIds.has(building.id)).map(building => building.id)).size;
  const requiredBuildings = Math.min(3, eraBuildingIds.size);
  const eraTreasureIds = new Set((DATA.treasures || []).filter(treasure => treasure.era === state.era).map(treasure => treasure.id));
  const eraTreasureCount = new Set((state.treasures || []).filter(treasure => eraTreasureIds.has(treasure.id)).map(treasure => treasure.id)).size;
  const requiredTreasures = Math.min(2, eraTreasureIds.size);
  const hasEraBuilding = eraBuildingCount > 0;
  const ready = eraCorrect >= required && eraBuildingCount >= requiredBuildings && eraTreasureCount >= requiredTreasures;
  const nextEra = getEra(DATA, state.era + 1) || null;
  return {
    eraCorrect, required, eraBuildingCount, requiredBuildings, eraTreasureCount, requiredTreasures, canAdvance: !!nextEra && ready,
    eraProgress: Math.round(clamp(eraCorrect / required, 0, 1) * 100), nextEra,
    hasEraBuilding, isFinalEra: !nextEra, completed: !nextEra && ready
  };
}

/** Only aggregate undiscovered counts are exposed, never hidden identities. */
export function getEraDepartureInfo(state, DATA) {
  const count = (catalog, owned) => {
    const pool = (catalog || []).filter(item => item.era === state.era);
    const ids = new Set((owned || []).map(item => item.id));
    const found = pool.filter(item => ids.has(item.id)).length;
    return {total: pool.length, owned: found, remaining: pool.length - found};
  };
  const characters = count(DATA.characters, state.characters);
  const treasures = count(DATA.treasures, state.treasures);
  const nextEra = getEra(DATA, state.era + 1) || null;
  const requiresConfirmation = !!nextEra && characters.remaining + treasures.remaining > 0;
  return {era: state.era, nextEra, characters, treasures, requiresConfirmation,
    confirmation: {era: state.era, missingCharacters: characters.remaining, missingTreasures: treasures.remaining},
    message: requiresConfirmation ? `아직 ${characters.remaining}명의 인물과 ${treasures.remaining}개의 보물을 발견하지 못했습니다. 다음 시대로 넘어가면 이 시대의 인물과 보물을 뽑을 수 없습니다. 그래도 넘어가겠습니까?` : '이 시대의 인물과 보물을 모두 발견했습니다. 다음 시대로 나아갈 수 있어요.'};
}

export function advanceEra(state, DATA, options = {}) {
  return transaction(state, DATA, 'advance', draft => {
    const progress = getProgress(draft, DATA);
    if (!progress.nextEra) return failure('가장 마지막 시대에 도착했어요. 도시를 더 꾸미며 역사 지식을 넓혀 보세요.');
    if (progress.eraCorrect < progress.required) return failure(`현재 시대의 서로 다른 문제 ${progress.required}개를 맞혀 주세요. 지금은 ${progress.eraCorrect}개를 익혔습니다.`);
    if (progress.eraBuildingCount < progress.requiredBuildings) return failure(`현재 시대의 서로 다른 건물 ${progress.requiredBuildings}종을 갖추어 주세요. 지금은 ${progress.eraBuildingCount}종이에요. 같은 건물을 여러 채 지어도 한 종류로 셉니다.`);
    if (progress.eraTreasureCount < progress.requiredTreasures) return failure(`현재 시대의 보물을 ${progress.requiredTreasures}종 찾아 주세요. 지금은 ${progress.eraTreasureCount}종을 모았어요.`);
    const departureInfo = getEraDepartureInfo(draft, DATA);
    const confirmation = options?.confirmation;
    if (departureInfo.requiresConfirmation && (!confirmation || Object.entries(departureInfo.confirmation).some(([key, value]) => confirmation[key] !== value))) {
      return {...failure(departureInfo.message), code: 'ERA_DEPARTURE_CONFIRMATION_REQUIRED', departureInfo};
    }
    draft.era = progress.nextEra.id;
    const reward = { summon: 2, [progress.nextEra.currency]: 20 };
    credit(draft, reward);
    return { ok: true, era: draft.era, eraData: progress.nextEra, reward, message: `${progress.nextEra.name}에 도착했습니다! 새로운 건물과 인물이 열렸어요.` };
  });
}

export function getCharacterSkills(state, characterId, DATA) {
  const baseCrew = Object.fromEntries(SKILLS.map(skill => [skill, 3]));
  if (!characterId || characterId === 'crew') return baseCrew;
  if (characterId === 'avatar') return getAvatarProfile(state, DATA).skills;
  const owned = state.characters.find(character => character.id === characterId);
  const data = getCharacter(DATA, characterId);
  if (!owned || !data) return null;
  return Object.fromEntries(SKILLS.map(skill => [skill, clamp((data.skills[skill] || 0) + owned.level - 1, 0, 10)]));
}

export function getBuildingCost(state, buildingId, DATA, characterOrOptions) {
  const options = typeof characterOrOptions === 'string' ? { characterId: characterOrOptions } : characterOrOptions || {};
  const building = getBuilding(DATA, buildingId);
  if (!building) return { ok: false, cost: {}, message: '건물 자료가 없습니다.' };
  if (building.requiredTreasureId && !(state.treasures || []).some(treasure => treasure.id === building.requiredTreasureId)) return {ok: false, cost: {}, lockedByTreasure: true, message: '이 건축물은 관련 보물을 직접 발견한 뒤 세울 수 있어요.'};
  const skills = getCharacterSkills(state, options.characterId, DATA);
  if (!skills) return { ok: false, cost: {}, message: '보유한 인물을 선택해 주세요.' };
  const level = options.level || 1;
  if (!integer(level) || level < 1 || level > 3) return { ok: false, cost: {}, message: '건물 단계가 올바르지 않습니다.' };
  const ability = building.ability || 'build';
  const required = Math.min(10, (building.requirement || 1) + level - 1);
  const characterBaseDiscount = Math.min(0.25, skills[ability] * 0.025);
  const specialtyDiscountPercent = getCharacterBuildingBonus(state, options.characterId, building, DATA);
  const characterDiscount = characterBaseDiscount + specialtyDiscountPercent / 100;
  const bonuses = getTreasureBonuses(state, DATA);
  const treasureRequestedDiscountPercent = ability === 'build' ? bonuses.buildDiscountPercent : ability === 'culture' ? bonuses.cultureDiscountPercent : 0;
  const development = getDevelopmentBonuses(state);
  const developmentRequestedDiscountPercent = ability === 'build' ? development.buildDiscountPercent : ability === 'farm' ? development.farmDiscountPercent : ability === 'culture' ? development.cultureDiscountPercent : 0;
  const treasureDiscount = Math.min(treasureRequestedDiscountPercent / 100, TREASURE_EFFECT_CAPS.totalDiscountPercent / 100 - characterDiscount);
  const developmentDiscount = Math.min(developmentRequestedDiscountPercent / 100, TREASURE_EFFECT_CAPS.totalDiscountPercent / 100 - characterDiscount - treasureDiscount);
  const rebirthRequestedDiscountPercent = getRebirthBonuses(state).buildDiscountPercent;
  const rebirthDiscount = Math.max(0, Math.min(rebirthRequestedDiscountPercent / 100, TREASURE_EFFECT_CAPS.totalDiscountPercent / 100 - characterDiscount - treasureDiscount - developmentDiscount));
  const discount = characterDiscount + treasureDiscount + developmentDiscount + rebirthDiscount;
  const percent = value => Math.round(value * 1000) / 10;
  const multiplier = level === 1 ? 1 : 1 + (level - 1) * 0.5;
  const cost = Object.fromEntries(Object.entries(building.cost || {}).map(([resource, amount]) => [resource, Math.ceil(amount * multiplier * (1 - discount))]));
  return { ok: true, cost, discount, discountPercent: percent(discount), characterDiscountPercent: percent(characterDiscount), characterBaseDiscountPercent: percent(characterBaseDiscount), specialtyDiscountPercent, treasureDiscountPercent: percent(treasureDiscount), treasureRequestedDiscountPercent, developmentDiscountPercent: percent(developmentDiscount), developmentRequestedDiscountPercent, rebirthDiscountPercent: percent(rebirthDiscount), rebirthRequestedDiscountPercent, skills, meetsRequirement: skills[ability] >= required, required, ability, level };
}

export function build(state, { buildingId, x, y, characterId } = {}, DATA) {
  return transaction(state, DATA, 'build', draft => {
    const buildingData = getBuilding(DATA, buildingId);
    if (!buildingData || buildingData.era > draft.era) return failure('아직 열리지 않은 건물입니다.');
    if (!validTile(x, y, draft)) return failure(`${getGridSize(draft)}×${getGridSize(draft)} 지도 안의 칸을 선택해 주세요.`);
    if (draft.buildings.some(building => building.x === x && building.y === y)) return failure('이미 건물이 있는 칸입니다. 빈 칸을 선택해 주세요.');
    if (buildingData.unique && draft.buildings.some(building => building.id === buildingId)) return failure('이 특별 건물은 한 채만 세울 수 있습니다.');
    const quote = getBuildingCost(draft, buildingId, DATA, characterId);
    if (!quote.ok) return failure(quote.message);
    if (!quote.meetsRequirement) return failure(`이 건물에는 ${quote.ability} 능력 ${quote.required} 이상이 필요합니다. 인물을 바꾸거나 성장시켜 주세요.`);
    if (!charge(draft, quote.cost)) return failure('건설 자원이 부족합니다. 역사 문제를 풀어 자원을 모아 보세요.');
    const building = { uid: `b${draft.nextBuildingId++}`, id: buildingId, x, y, level: 1, paidCost: clone(quote.cost) };
    draft.buildings.push(building);
    trackDaily(draft, 'built', building.uid);
    return { ok: true, building: clone(building), cost: quote.cost, discount: quote.discount, message: `${buildingData.name}을(를) 지었습니다. 나라의 풍경이 한층 풍성해졌어요.` };
  });
}

export function moveBuilding(state, { uid, x, y } = {}, DATA) {
  return transaction(state, DATA, 'move', draft => {
    const building = draft.buildings.find(item => item.uid === uid);
    if (!building) return failure('이동할 건물을 선택해 주세요.');
    if (!validTile(x, y, draft)) return failure(`${getGridSize(draft)}×${getGridSize(draft)} 지도 안의 칸을 선택해 주세요.`);
    if (building.x === x && building.y === y) return failure('현재 자리와 다른 칸을 선택해 주세요.');
    if (draft.buildings.some(item => item.uid !== uid && item.x === x && item.y === y)) return failure('다른 건물이 있는 칸으로는 이동할 수 없습니다.');
    building.x = x; building.y = y;
    return { ok: true, building: clone(building), message: '건물을 새 자리로 옮겼습니다. 이동 비용은 없습니다.' };
  });
}

export function removeBuilding(state, { uid } = {}, DATA) {
  return transaction(state, DATA, 'remove', draft => {
    const index = draft.buildings.findIndex(item => item.uid === uid);
    if (index < 0) return failure('철거할 건물을 선택해 주세요.');
    const building = draft.buildings[index];
    if (hasActiveProductionAt(draft, uid)) return failure('제작 중이거나 받을 제작물이 남아 있어요. 먼저 제작물을 받거나 의뢰를 취소해 주세요.');
    const refund = Object.fromEntries(Object.entries(building.paidCost || {}).map(([resource, amount]) => [resource, Math.floor(amount * 0.75)]));
    credit(draft, refund);
    draft.buildings.splice(index, 1);
    const totalRefund = Object.values(refund).reduce((sum, value) => sum + value, 0);
    return { ok: true, refund, removedUid: uid, message: totalRefund ? '건물을 철거하고 실제 지불한 자원의 75%를 돌려받았습니다(소수점 버림).' : '건물을 철거했습니다. 무료로 받은 시작 건물은 환급 자원이 없습니다.' };
  });
}

export function upgradeBuilding(state, { uid, characterId } = {}, DATA) {
  return transaction(state, DATA, 'upgrade', draft => {
    const building = draft.buildings.find(item => item.uid === uid);
    if (!building) return failure('성장시킬 건물을 선택해 주세요.');
    if (building.level >= 3) return failure('이미 최고 단계인 3단계 건물입니다.');
    const quote = getBuildingCost(draft, building.id, DATA, { characterId, level: building.level + 1 });
    if (!quote.ok) return failure(quote.message);
    if (!quote.meetsRequirement) return failure(`다음 단계에는 ${quote.ability} 능력 ${quote.required} 이상이 필요합니다.`);
    if (!charge(draft, quote.cost)) return failure('건물을 성장시킬 자원이 부족합니다.');
    building.level += 1;
    building.paidCost = building.paidCost || {};
    for (const [resource, amount] of Object.entries(quote.cost)) building.paidCost[resource] = (building.paidCost[resource] || 0) + amount;
    trackDaily(draft, 'built', building.uid);
    return { ok: true, building: clone(building), cost: quote.cost, message: `${getBuilding(DATA, building.id).name}이(가) ${building.level}단계로 성장했습니다. 문화 점수가 높아졌어요.` };
  });
}

export function setActiveCharacter(state, { characterId } = {}, DATA) {
  return transaction(state, DATA, 'character', draft => {
    if (characterId !== null && characterId !== 'crew' && characterId !== 'avatar' && !draft.characters.some(character => character.id === characterId)) return failure('보유한 인물을 선택해 주세요.');
    draft.activeCharacterId = !characterId || characterId === 'crew' ? null : characterId;
    return { ok: true, activeCharacterId: draft.activeCharacterId, message: draft.activeCharacterId === 'avatar' ? '나의 캐릭터를 건설 담당으로 선택했습니다. 역사 공부로 능력을 키워 보세요!' : draft.activeCharacterId ? `${getCharacter(DATA, characterId).name}을(를) 선택했습니다.` : '기본건설단을 선택했습니다.' };
  });
}

/** The visible walking party is separate from the selected working specialist. */
export function setVillageCharacters(state, {characterIds} = {}, DATA) {
  return transaction(state, DATA, 'villageCharacters', draft => {
    if (!Array.isArray(characterIds) || characterIds.length > 6 || new Set(characterIds).size !== characterIds.length || characterIds.some(id => typeof id !== 'string' || !draft.characters.some(owned => owned.id === id) || !getCharacter(DATA, id))) return failure('직접 만난 인물 중 마을에 나올 인물을 6명까지 골라 주세요.');
    draft.villageCharacterIds = [...characterIds];
    return {ok: true, villageCharacterIds: [...draft.villageCharacterIds], message: characterIds.length ? `선택한 인물 ${characterIds.length}명이 마을을 산책해요. 담당 인물의 능력은 그대로 유지됩니다.` : '마을의 인물들을 잠시 쉬게 했어요. 담당 인물의 능력은 그대로 유지됩니다.'};
  });
}

export function setVillageTheme(state, options = {}, DATA) {
  return transaction(state, DATA, 'villageTheme', draft => selectVillageTheme(draft, {themeId: options.themeId}, DATA));
}

export function getAvatarProfile(state, DATA) {
  const avatar = state.avatar || DEFAULT_AVATAR;
  const level = Math.min(17, Array.isArray(state.mastered) ? 1 + Math.floor(state.mastered.length / 4) : state.avatarProfile?.level || 1);
  const ability = Math.min(7, 3 + Math.floor((level - 1) / 4));
  const era = avatar.outfitEra === 'auto' || avatar.outfitEra === undefined ? state.era : avatar.outfitEra;
  const baseSkills = Object.fromEntries(SKILLS.map(skill => [skill, ability]));
  const equipmentSkills = getTreasureBonuses(state, DATA).equipmentSkills;
  const skills = Object.fromEntries(SKILLS.map(skill => [skill, Math.min(TREASURE_EFFECT_CAPS.skill, baseSkills[skill] + equipmentSkills[skill])]));
  const effectiveEquipmentSkills = Object.fromEntries(SKILLS.map(skill => [skill, skills[skill] - baseSkills[skill]]));
  return { ...clone(avatar), cosmetics:getCosmetics(state).equipped, name: state.nickname, level, era, baseSkills, equipmentSkills, effectiveEquipmentSkills, skills };
}

export function buyCosmetic(state, {itemId} = {}, DATA) {
  return transaction(state, DATA, 'buyCosmetic', draft => {
    const item = getCosmeticItem(itemId), status = shopItemStatus(draft,itemId,DATA);
    if (!item || !status.canBuy) return failure(status.reason);
    if (!charge(draft,item.cost)) return failure('꾸미기에 쓸 재료가 부족해요.');
    draft.cosmetics.owned.push(item.id);
    return {ok:true,itemId:item.id,cost:clone(item.cost),cosmetics:getCosmetics(draft),message:`「${item.name}」을 구입했어요! 보관함에서 착용할 수 있어요. 능력에는 영향을 주지 않아요.`};
  });
}

export function equipCosmetic(state, {itemId,slot} = {}, DATA) {
  return transaction(state, DATA, 'equipCosmetic', draft => {
    if (!COSMETIC_SLOTS.includes(slot)) return failure('의상, 장식, 동행 동물 중에서 선택해 주세요.');
    if (itemId !== null) {
      const item = getCosmeticItem(itemId), status = shopItemStatus(draft,itemId,DATA);
      if (!item || item.slot !== slot || !status.canEquip) return failure('구입한 물품을 알맞은 자리에 착용해 주세요.');
    }
    if (draft.cosmetics.equipped[slot] === itemId) return failure(itemId === null ? '이미 기본 모습이에요.' : '이미 착용하고 있어요.');
    draft.cosmetics.equipped[slot] = itemId;
    return {ok:true,itemId,slot,cosmetics:getCosmetics(draft),avatarProfile:getAvatarProfile(draft,DATA),message:itemId === null ? '꾸미기를 보관하고 기본 모습으로 돌아왔어요.' : `「${getCosmeticItem(itemId).name}」${slot === 'pet' ? '와 함께 산책해요.' : '을(를) 착용했어요.'}`};
  });
}

export function customizeAvatar(state, patch = {}, DATA) {
  return transaction(state, DATA, 'avatar', draft => {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return failure('바꿀 캐릭터 모습을 선택해 주세요.');
    const keys = Object.keys(patch);
    if (!keys.length || keys.some(key => !Object.hasOwn(AVATAR_OPTIONS, key) && key !== 'outfitEra')) return failure('정해진 머리와 옷 모양 중에서 골라 주세요.');
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'outfitEra') {
        if (value !== 'auto' && (!integer(value) || value < 0 || value > draft.era || !getEra(DATA, value))) return failure('이미 열린 시대의 옷을 선택해 주세요.');
      } else if (!AVATAR_OPTIONS[key].includes(value)) return failure('캐릭터의 색과 모양을 다시 선택해 주세요.');
    }
    Object.assign(draft.avatar, patch);
    return { ok: true, avatar: clone(draft.avatar), avatarProfile: getAvatarProfile(draft, DATA), message: '나의 캐릭터 모습을 바꿨어요. 나라를 거닐며 친구들과 함께해요!' };
  });
}

/** Store only the small, validated drawing. Original photos never enter nation JSON. */
export function setAvatarFace(state, {face} = {}, DATA) {
  if (face !== null && !validatePhotoFace(face)) return failure('사진에서 만든 얼굴 그림을 다시 확인해 주세요.');
  return transaction(state, DATA, 'avatarFace', draft => {
    if (face === null) delete draft.avatar.photoFace;
    else draft.avatar.photoFace = clonePhotoFace(face);
    return {ok:true,avatar:clone(draft.avatar),avatarProfile:getAvatarProfile(draft,DATA),message:face === null ? '기본 캐릭터 얼굴로 돌아왔어요.' : '사진에서 만든 얼굴 그림을 캐릭터에 적용했어요.'};
  });
}

export function equipTreasure(state, { treasureId, slot } = {}, DATA) {
  return transaction(state, DATA, 'equipment', draft => {
    if (!['hand', 'head'].includes(slot)) return failure('손에 들 보물이나 머리에 쓸 보물을 선택해 주세요.');
    if (treasureId !== null) {
      const treasure = getTreasure(DATA, treasureId);
      if (!treasure || !draft.treasures.some(owned => owned.id === treasureId)) return failure('직접 발견한 보물을 골라 주세요.');
      if (treasure.equipSlot !== slot) return failure('이 보물은 그 자리에 착용할 수 없어요. 전시대에 놓아 감상해 보세요.');
    }
    if (draft.avatar.equipment[slot] === treasureId) return failure(treasureId === null ? '이미 비어 있는 자리입니다.' : '이미 착용 중인 보물입니다.');
    draft.avatar.equipment[slot] = treasureId;
    return { ok: true, treasureId, slot, avatar: clone(draft.avatar), avatarProfile: getAvatarProfile(draft, DATA), message: treasureId === null ? '보물을 보관함에 넣고 착용 효과를 해제했어요. 다시 골라 착용할 수 있습니다.' : `${getTreasure(DATA, treasureId).name}을(를) 착용했어요. 내 캐릭터의 착용 능력이 바로 반영됩니다. 건설 담당을 내 캐릭터로 고르면 활용할 수 있어요.` };
  });
}

function chooseWeighted(items, weights, randomValue) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let threshold = randomValue * total;
  for (let index = 0; index < items.length; index++) {
    threshold -= weights[index];
    if (threshold < 0) return items[index];
  }
  return items[items.length - 1];
}

export function summon(state, DATA, { random = Math.random, era } = {}) {
  return transaction(state, DATA, 'summon', draft => {
    if (era !== undefined && era !== draft.era) return failure('인물은 현재 시대에서만 만날 수 있어요. 지나간 시대와 미래 시대는 선택할 수 없습니다.');
    if (draft.resources.summon < SUMMON_COST) return failure('인재 두루마리 3장이 필요합니다. 새로운 역사 문제를 맞히면 한 장씩 얻습니다.');
    const pool = DATA.characters.filter(character => character.era === draft.era);
    if (!pool.length) return failure('현재 시대에 만날 수 있는 인물 자료가 없습니다.');
    let rarityRoll, characterRoll;
    try { rarityRoll = random(); characterRoll = random(); }
    catch { return failure('인물을 정하는 과정에서 문제가 생겼습니다. 자원은 사용하지 않았습니다.'); }
    if (typeof rarityRoll !== 'number' || !Number.isFinite(rarityRoll) || rarityRoll < 0 || rarityRoll >= 1 || typeof characterRoll !== 'number' || !Number.isFinite(characterRoll) || characterRoll < 0 || characterRoll >= 1) return failure('뽑기 값이 올바르지 않습니다. 자원은 사용하지 않았습니다.');
    const weights = RARITIES.map(rarity => getRebirthBonuses(draft).characterRarityPercent[rarity]);
    let minimumRank = -1;
    if (draft.pityLegendary + 1 >= 60) minimumRank = 3;
    else if (draft.pityEpic + 1 >= 30) minimumRank = 2;
    else if (draft.pityRare + 1 >= 10) minimumRank = 1;
    let rarity;
    if (minimumRank >= 0) {
      const eligibleRanks = RARITIES.filter((name, rank) => rank >= minimumRank && pool.some(character => character.rarity === name));
      rarity = eligibleRanks.length
        ? chooseWeighted(eligibleRanks, eligibleRanks.map(name => weights[RARITIES.indexOf(name)]), rarityRoll)
        : RARITIES[Math.max(...pool.map(character => RARITIES.indexOf(character.rarity)))];
    } else {
      rarity = chooseWeighted(RARITIES, weights, rarityRoll);
      if (!pool.some(character => character.rarity === rarity)) {
        // Fallback uses only authored characters from the available data.
        rarity = RARITIES[Math.max(...pool.map(character => RARITIES.indexOf(character.rarity)))];
      }
    }
    const rarityPool = pool.filter(character => character.rarity === rarity);
    const unowned = rarityPool.filter(character => !draft.characters.some(owned => owned.id === character.id));
    // Rebirth boosts the grade weights while preserving pity. Within a grade, meet every
    // new person before collecting copies; afterwards avoid immediate repeats
    // when there is another person of that same grade.
    const alternatives = rarityPool.filter(character => character.id !== draft.lastSummonedId);
    const candidates = unowned.length ? unowned : alternatives.length ? alternatives : rarityPool;
    const data = candidates[Math.floor(characterRoll * candidates.length)];
    const owned = draft.characters.find(character => character.id === data.id);
    const isDuplicate = !!owned;
    const previousLevel = owned?.level || 0;
    let collection;
    if (owned) {
      owned.copies += 1;
      owned.level = Math.min(5, 1 + Math.floor(owned.copies / 3));
      collection = owned;
    } else {
      collection = { id: data.id, copies: 1, level: 1 };
      draft.characters.push(collection);
    }
    draft.resources.summon -= SUMMON_COST;
    draft.drawCount += 1;
    draft.lastSummonedId = data.id;
    const rank = RARITIES.indexOf(rarity);
    draft.pityRare = rank >= 1 || (minimumRank >= 1 && !pool.some(character => RARITIES.indexOf(character.rarity) >= 1)) ? 0 : draft.pityRare + 1;
    draft.pityEpic = rank >= 2 || (minimumRank >= 2 && !pool.some(character => RARITIES.indexOf(character.rarity) >= 2)) ? 0 : draft.pityEpic + 1;
    draft.pityLegendary = rank >= 3 || (minimumRank >= 3 && !pool.some(character => RARITIES.indexOf(character.rarity) >= 3)) ? 0 : draft.pityLegendary + 1;
    const levelUp = isDuplicate && collection.level > previousLevel;
    const message = isDuplicate
      ? `${data.name}을(를) 다시 만났습니다. 누적 ${collection.copies}장${levelUp ? ` · ${collection.level}레벨로 성장했어요!` : '입니다. 누적 3·6·9·12장에 레벨이 오릅니다.'}`
      : `${data.name}이(가) 우리 나라의 동료가 되었습니다!`;
    return {
      ok: true, character: { ...clone(data), ...clone(collection) }, characterId: data.id,
      rarity, isDuplicate, levelUp, newCharacterPriority: unowned.length > 0, pityApplied: minimumRank >= 0 ? RARITIES[minimumRank] : null,
      cost: { summon: SUMMON_COST }, drawCount: draft.drawCount, message
    };
  });
}

export function getTreasureProgress(state, DATA, { era = state.era } = {}) {
  const pool = (DATA.treasures || []).filter(treasure => treasure.era === era);
  const collected = new Set((state.treasures || []).map(treasure => treasure.id));
  const owned = pool.filter(treasure => collected.has(treasure.id)).length;
  const remaining = pool.length - owned;
  const stamps = state.resources?.excavation ?? (state.collectionVersion === undefined ? EXCAVATION_COST : 0);
  const unlocked = integer(era) && !!getEra(DATA, era) && era === state.era;
  return { era, total: pool.length, owned, remaining, complete: pool.length > 0 && remaining === 0, stamps, cost: EXCAVATION_COST, unlocked, canExcavate: unlocked && remaining > 0 && stamps >= EXCAVATION_COST };
}

export function excavate(state, { era } = {}, DATA, { random = Math.random } = {}) {
  return transaction(state, DATA, 'excavate', draft => {
    const selectedEra = era === undefined ? draft.era : era;
    if (!integer(selectedEra) || !getEra(DATA, selectedEra) || selectedEra !== draft.era) return failure('보물은 현재 시대에서만 찾을 수 있어요. 지나간 시대와 미래 시대는 탐사할 수 없습니다.');
    const pool = (DATA.treasures || []).filter(treasure => treasure.era === selectedEra);
    if (!pool.length) return failure('이 시대의 보물 자료가 아직 없습니다. 탐사 도장은 사용하지 않았습니다.');
    const remaining = pool.filter(treasure => !draft.treasures.some(owned => owned.id === treasure.id));
    if (!remaining.length) return failure('이 시대의 보물을 모두 모았어요! 다음 시대에 새 보물을 만나 보세요. 탐사 도장은 사용하지 않았습니다.');
    if (draft.resources.excavation < EXCAVATION_COST) return failure('탐사 도장 3개가 필요합니다. 새로운 문제나 다음 날 복습 문제를 맞혀 모아 보세요.');
    let roll;
    try { roll = random(); } catch { return failure('탐사를 준비하지 못했습니다. 탐사 도장은 사용하지 않았습니다.'); }
    if (typeof roll !== 'number' || !Number.isFinite(roll) || roll < 0 || roll >= 1) return failure('탐사 값이 올바르지 않습니다. 탐사 도장은 사용하지 않았습니다.');
    const treasure = chooseWeighted(remaining, remaining.map(item => getTreasureItemWeight(draft, item)), roll);
    const found = { id: treasure.id, foundAt: now() };
    draft.resources.excavation -= EXCAVATION_COST;
    draft.treasures.push(found);
    return {
      ok: true, treasure: { ...clone(treasure), ...found }, treasureId: treasure.id,
      cost: { excavation: EXCAVATION_COST }, era: selectedEra, eraComplete: remaining.length === 1, remaining: remaining.length - 1,
      message: `${treasure.name}을(를) 발견했어요! 유물 이야기를 읽고 나라의 전시대에 놓아 보세요.${remaining.length === 1 ? ' 이 시대의 보물을 모두 모았습니다!' : ''}`
    };
  });
}

export function exhibit(state, { treasureId, slot } = {}, DATA) {
  return transaction(state, DATA, 'exhibit', draft => {
    if (!integer(slot) || slot < 0 || slot >= EXHIBIT_SLOTS) return failure('세 개의 전시 자리 중 하나를 선택해 주세요.');
    if (treasureId !== null && !draft.treasures.some(treasure => treasure.id === treasureId)) return failure('직접 발견한 보물을 선택해 주세요.');
    if (draft.exhibits[slot] === treasureId) return failure(treasureId === null ? '이미 비어 있는 전시 자리입니다.' : '이미 이 자리에 전시한 보물입니다.');
    const previousSlot = treasureId === null ? -1 : draft.exhibits.indexOf(treasureId);
    if (previousSlot >= 0) draft.exhibits[previousSlot] = null;
    draft.exhibits[slot] = treasureId;
    return { ok: true, treasureId, slot, previousSlot: previousSlot >= 0 ? previousSlot : null, exhibits: [...draft.exhibits], message: treasureId === null ? '보물을 보관함으로 옮기고 전시 효과를 해제했어요. 보물은 그대로 간직합니다.' : `${getTreasure(DATA, treasureId).name}을(를) ${slot + 1}번 전시대에 놓았어요. 문화 점수와 마을 전시 효과가 반영됩니다. 친구들도 방문해서 볼 수 있어요.` };
  });
}

export function getGridSize(state) {
  return GRID_SIZE + (integer(state?.landLevel) ? clamp(state.landLevel, 0, MAX_LAND_LEVEL) : 0) * 2;
}

export function getLandProgress(state, DATA) {
  const level = state.landLevel || 0, next = LAND_EXPANSIONS.find(item => item.level === level + 1);
  const correct = state.mastered?.length || 0;
  if (!next) return { level, size: getGridSize(state), maxLevel: MAX_LAND_LEVEL, nextLevel: null, nextSize: null, requiredEra: null, requiredCorrect: null, correct, eraUnlocked: true, knowledgeReady: true, cost: {}, affordable: false, canExpand: false, maxed: true };
  const eraUnlocked = state.era >= next.requiredEra, knowledgeReady = correct >= next.requiredCorrect;
  const affordable = Object.entries(next.cost).every(([resource, amount]) => (state.resources[resource] || 0) >= amount);
  return { level, size: getGridSize(state), maxLevel: MAX_LAND_LEVEL, nextLevel: next.level, nextSize: next.size, requiredEra: next.requiredEra, requiredCorrect: next.requiredCorrect, correct, eraUnlocked, knowledgeReady, cost: clone(next.cost), affordable, canExpand: eraUnlocked && knowledgeReady && affordable, maxed: false };
}

export function expandLand(state, options = {}, DATA) {
  return transaction(state, DATA, 'expandLand', draft => {
    const progress = getLandProgress(draft, DATA);
    if (progress.maxed) return failure('나라의 땅을 가장 넓은 15×15칸까지 열었어요. 새 풍경으로 채워 보세요.');
    if (!progress.eraUnlocked) return failure(`${getEra(DATA, progress.requiredEra)?.name || '다음 시대'}에 도착하면 이 땅을 열 수 있어요.`);
    if (!progress.knowledgeReady) return failure(`서로 다른 역사 문제 ${progress.requiredCorrect}개를 익히면 땅을 넓힐 수 있어요. 지금은 ${progress.correct}개를 익혔어요.`);
    if (!charge(draft, progress.cost)) return failure('땅을 넓힐 재료가 조금 더 필요해요. 역사 탐험과 마을 교역으로 모아 보세요.');
    draft.landLevel = progress.nextLevel;
    return { ok: true, landLevel: draft.landLevel, level: draft.landLevel, size: getGridSize(draft), cost: progress.cost, message: `나라가 ${getGridSize(draft)}×${getGridSize(draft)}칸으로 넓어졌어요! 지금까지 놓은 건물은 그대로 있고 새 땅이 열렸습니다.` };
  });
}

export function getDailyTasks(state, DATA) {
  const daily = currentDailyTasks(state);
  return DAILY_TASKS.map(task => {
    const progress = Math.min(task.target, (daily[task.kind] || []).length);
    return { id: task.id, name: task.name, description: task.description, day: daily.day, progress, target: task.target, completed: progress >= task.target, claimed: (daily.claimed || []).includes(task.id), reward: clone(task.reward) };
  });
}

export function claimDailyTask(state, { taskId } = {}, DATA) {
  return transaction(state, DATA, 'dailyTask', draft => {
    const task = getDailyTasks(draft, DATA).find(item => item.id === taskId);
    if (!task) return failure('받을 일일 의뢰 보상을 다시 선택해 주세요.');
    if (task.claimed) return failure('오늘 이 의뢰의 보상을 이미 받았어요. 내일 다시 만나요.');
    if (!task.completed) return failure('이 의뢰를 마치면 보상을 받을 수 있어요. 조금씩 이어 가요.');
    if (draft.dailyTasks.day !== koreaDay()) draft.dailyTasks = newDailyTasks();
    draft.dailyTasks.claimed.push(task.id);
    credit(draft, task.reward);
    return { ok: true, taskId: task.id, reward: task.reward, message: `「${task.name}」을 마쳤어요! 오늘의 의뢰 보상을 받았습니다.` };
  });
}

export function getMilestones(state, DATA) {
  const counts = { quiz: state.mastered?.length || 0, buildings: state.buildings?.length || 0, treasures: state.treasures?.length || 0, land: state.landLevel || 0 };
  const descriptions = { quiz: target => `서로 다른 역사 문제 ${target}개를 익혀요.`, buildings: target => `나라에 건물과 꾸미기 요소 ${target}개를 놓아요.`, treasures: target => `서로 다른 보물 ${target}종을 발견해요.`, land: () => '땅을 세 번 넓혀 15×15칸의 나라를 만들어요.' };
  return MILESTONES.map(goal => {
    const progress = Math.min(goal.target, counts[goal.kind]);
    return { id: goal.id, name: goal.name, description: descriptions[goal.kind](goal.target), progress, target: goal.target, completed: progress >= goal.target, claimed: (state.milestonesClaimed || []).includes(goal.id), reward: clone(goal.reward) };
  });
}

export function claimMilestone(state, { milestoneId } = {}, DATA) {
  return transaction(state, DATA, 'milestone', draft => {
    const goal = getMilestones(draft, DATA).find(item => item.id === milestoneId);
    if (!goal) return failure('받을 장기 목표 보상을 다시 선택해 주세요.');
    if (goal.claimed) return failure('이 목표의 보상은 이미 받았어요. 다음 목표를 만나 보세요.');
    if (!goal.completed) return failure('이 목표에 도착하면 보상을 받을 수 있어요. 나의 속도로 나라를 가꾸어 보세요.');
    draft.milestonesClaimed.push(goal.id);
    credit(draft, goal.reward);
    return { ok: true, milestoneId: goal.id, reward: goal.reward, message: `「${goal.name}」을 이루었어요! 한 번뿐인 목표 보상을 받았습니다.` };
  });
}

export function getMerchantOffers(state, DATA) {
  const day = koreaDay(), used = state.merchantDaily?.day === day ? state.merchantDaily.count : 0;
  const limit = MERCHANT_DAILY_LIMIT + getRebirthBonuses(state).merchantExtraTrades;
  const remaining = Math.max(0, limit - used);
  const baseReceive = 12, treasureBonus = getTreasureBonuses(state, DATA).merchantBonus;
  const characterBonus = getCharacterEffect(state, state.activeCharacterId, DATA).merchantBonus;
  const unlocked = new Set(['wood', 'grain', ...DATA.eras.filter(era => era.id <= state.era).map(era => era.currency)]);
  const offers = MERCHANT_PAIRS.filter(pair => pair.every(resource => unlocked.has(resource))).flatMap(([first, second]) => [[first, second], [second, first]]).map(([from, to]) => ({
    id: `${from}-${to}`, name: `${DATA.resources?.[from]?.name || from} → ${DATA.resources?.[to]?.name || to}`,
    give: { [from]: 20 }, receive: { [to]: Math.min(19, baseReceive + treasureBonus + characterBonus) }, baseReceive, treasureBonus, characterBonus, available: remaining > 0 && (state.resources[from] || 0) >= 20
  }));
  return { day, used, limit, remaining, baseReceive, treasureBonus, characterBonus, offers };
}

export function tradeMerchant(state, { offerId } = {}, DATA) {
  return transaction(state, DATA, 'merchant', draft => {
    const merchant = getMerchantOffers(draft, DATA);
    if (merchant.remaining <= 0) return failure(`오늘 상인과 ${merchant.limit}번 교역했어요. 한국 시간으로 내일 다시 열려요.`);
    const offer = merchant.offers.find(item => item.id === offerId);
    if (!offer) return failure('현재 시대에 열린 상인의 교역 물품을 선택해 주세요.');
    if (!charge(draft, offer.give)) return failure('상인에게 건넬 재료 20개가 필요해요. 친구와의 선물·교역은 별도로 이용할 수 있어요.');
    credit(draft, offer.receive);
    if (draft.merchantDaily.day !== merchant.day) draft.merchantDaily = { day: merchant.day, count: 0 };
    draft.merchantDaily.count += 1;
    return { ok: true, offerId: offer.id, give: offer.give, receive: offer.receive, baseReceive: merchant.baseReceive, treasureBonus: merchant.treasureBonus, characterBonus: merchant.characterBonus, used: draft.merchantDaily.count, remaining: merchant.limit - draft.merchantDaily.count, message: `상인과 「${offer.name}」 교역을 마쳤어요. 오늘 ${merchant.limit - draft.merchantDaily.count}번 더 교역할 수 있어요.` };
  });
}

export function getScore(state, DATA) {
  const kinds = new Set();
  let culture = 0, levelBonus = 0;
  for (const building of state.buildings) {
    const data = getBuilding(DATA, building.id);
    if (!data) continue;
    kinds.add(data.kind);
    culture += (data.culture || 0) * building.level;
    levelBonus += Math.max(0, building.level - 1) * 2;
  }
  const bonuses = getTreasureBonuses(state, DATA);
  const exhibitCulture = bonuses.exhibitCulture;
  culture += exhibitCulture;
  const characterCulture = getCharacterEffect(state, state.activeCharacterId, DATA).cultureScore;
  const development = getDevelopmentBonuses(state), developmentCulture = development.cultureScore;
  culture += characterCulture + developmentCulture;
  const growth = state.era * 100 + state.mastered.length * 10;
  const design = kinds.size * 8 + culture + levelBonus;
  return { growth, design, culture, total: growth + design, buildingKinds: kinds.size, buildings: state.buildings.length, correct: state.mastered.length, era: state.era, treasures: (state.treasures || []).length, exhibited: bonuses.exhibited.length, exhibitCulture, characterCulture, developmentCulture, developmentLevel: development.cityStage };
}

export function investDevelopment(state, options = {}, DATA) {
  return transaction(state, DATA, 'investDevelopment', draft => investCity(draft, {trackId: options.trackId}, DATA));
}

export function startProduction(state, options = {}, DATA) {
  return transaction(state, DATA, 'startProduction', draft => beginProduction(draft, {recipeId: options.recipeId, buildingUid: options.buildingUid}, DATA));
}

export function claimProduction(state, options = {}, DATA) {
  return transaction(state, DATA, 'claimProduction', draft => receiveProduction(draft, {orderId: options.orderId}, DATA));
}

export function cancelProduction(state, options = {}, DATA) {
  return transaction(state, DATA, 'cancelProduction', draft => stopProduction(draft, {orderId: options.orderId}, DATA));
}

export function claimHiddenMission(state, options = {}, DATA) {
  return transaction(state, DATA, 'claimHiddenMission', draft => receiveHiddenMission(draft, {missionId: options.missionId}, DATA));
}

export function claimScenarioResearch(state, options = {}, DATA) {
  return transaction(state, DATA, 'claimScenarioResearch', draft => receiveScenarioResearch(draft, {scenarioId: options.scenarioId}, DATA));
}

export function startScenario(state, {scenarioId} = {}, DATA) {
  return transaction(state, DATA, 'startScenario', draft => beginScenario(draft, scenarioId, DATA));
}

export function claimScenario(state, {scenarioId} = {}, DATA) {
  return transaction(state, DATA, 'claimScenario', draft => finishScenario(draft, scenarioId, DATA));
}

export function validateNation(state, DATA) {
  const errors = [];
  const check = (condition, message) => { if (!condition) errors.push(message); };
  const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);
  const validAmount = value => integer(value) && value >= 0 && value <= 1_000_000_000;
  if (!isRecord(state)) return { ok: false, errors: ['나라 상태 객체가 필요합니다.'] };
  state = normalizeNation(state, DATA);
  const scenarios = validateScenarioState(state, DATA);
  for (const error of scenarios.errors || []) check(false, error);
  const development = validateDevelopmentState(state, DATA);
  for (const error of development.errors || []) check(false, error);
  const hiddenMissions = validateHiddenMissionState(state);
  for (const error of hiddenMissions.errors || []) check(false, error);
  const villageTheme = validateVillageTheme(state);
  for (const error of villageTheme.errors || []) check(false, error);
  const research = validateLegacyScenarioResearch(state, DATA);
  for (const error of research.errors || []) check(false, error);
  const cosmetics = validateCosmeticState(state, DATA);
  for (const error of cosmetics.errors || []) check(false, error);
  const rebirthRecord = validateRebirthState(state);
  for (const error of rebirthRecord.errors || []) check(false, error);
  const rebirthChallenges = validateRebirthChallengeState(state);
  for (const error of rebirthChallenges.errors || []) check(false, error);
  check(state.version === VERSION, '지원하지 않는 저장 버전입니다.');
  check(state.collectionVersion === 1, '보물 수집 저장 버전이 올바르지 않습니다.');
  check(state.avatarVersion === 1, '캐릭터 저장 버전이 올바르지 않습니다.');
  check(state.expansionVersion === 1, '나라 확장 저장 버전이 올바르지 않습니다.');
  check(state.villageCharactersVersion === 1, '산책 인물 저장 버전이 올바르지 않습니다.');
  check(integer(state.landLevel) && state.landLevel >= 0 && state.landLevel <= MAX_LAND_LEVEL, '땅 확장 단계가 올바르지 않습니다.');
  check(typeof state.nickname === 'string' && state.nickname.trim().length > 0 && state.nickname.length <= 20, '별명이 올바르지 않습니다.');
  check(typeof state.nationName === 'string' && state.nationName.trim().length > 0 && state.nationName.length <= 24, '나라 이름이 올바르지 않습니다.');
  check(integer(state.era) && state.era >= 0 && state.era <= 7, '시대 값이 올바르지 않습니다.');
  check(isRecord(state.resources), '자원 목록이 없습니다.');
  if (isRecord(state.resources)) {
    for (const key of RESOURCE_KEYS) check(validAmount(state.resources[key]), `${key} 자원 값이 올바르지 않습니다.`);
    for (const amount of Object.values(state.resources)) check(validAmount(amount), '자원은 0 이상의 정수여야 합니다.');
  }
  check(validAmount(state.xp), '경험치가 올바르지 않습니다.');
  for (const key of ['mastered', 'buildings', 'characters']) check(Array.isArray(state[key]), `${key} 목록이 없습니다.`);
  check(isRecord(state.attempts), '문제 풀이 기록이 없습니다.');
  for (const key of ['drawCount', 'pityRare', 'pityEpic', 'pityLegendary']) check(validAmount(state[key]), `${key} 횟수가 올바르지 않습니다.`);
  for (const key of ['pityRare', 'pityEpic', 'pityLegendary']) check(state[key] <= state.drawCount, '보장 횟수가 전체 뽑기 횟수보다 많습니다.');
  check(integer(state.nextBuildingId) && state.nextBuildingId >= 3, '건물 일련번호가 올바르지 않습니다.');
  check(typeof state.createdAt === 'string' && Number.isFinite(Date.parse(state.createdAt)), '생성 시간이 올바르지 않습니다.');
  check(typeof state.lastActive === 'string' && Number.isFinite(Date.parse(state.lastActive)), '활동 시간이 올바르지 않습니다.');
  if (!Array.isArray(state.mastered) || !Array.isArray(state.buildings) || !Array.isArray(state.characters) || !isRecord(state.attempts)) return { ok: false, errors };
  check(new Set(state.mastered).size === state.mastered.length, '같은 문제의 성취가 중복 기록되어 있습니다.');
  for (const [id, attempt] of Object.entries(state.attempts)) {
    check(isRecord(attempt) && validAmount(attempt.count) && validAmount(attempt.correct) && validAmount(attempt.wrong) && attempt.count === attempt.correct + attempt.wrong, `${id} 문제의 시도 기록이 올바르지 않습니다.`);
    if (isRecord(attempt) && attempt.lastRewardDay !== undefined) check(validRewardDay(attempt.lastRewardDay), `${id} 문제의 보상 날짜가 올바르지 않습니다.`);
  }
  for (const id of state.mastered) check(typeof id === 'string' && state.attempts[id]?.correct > 0, '성취한 문제의 정답 기록이 없습니다.');
  check(isRecord(state.dailyTasks), '일일 의뢰 기록이 없습니다.');
  if (isRecord(state.dailyTasks)) {
    check(validRewardDay(state.dailyTasks.day), '일일 의뢰 날짜가 올바르지 않습니다.');
    for (const key of ['answered', 'built', 'claimed']) {
      const values = state.dailyTasks[key];
      check(Array.isArray(values) && new Set(values).size === values.length, '일일 의뢰 기록은 중복 없는 목록이어야 합니다.');
      if (!Array.isArray(values)) continue;
      for (const value of values) {
        if (key === 'answered') check(typeof value === 'string' && state.mastered.includes(value), '일일 의뢰의 정답 기록이 올바르지 않습니다.');
        if (key === 'built') check(typeof value === 'string' && /^b\d+$/.test(value) && Number(value.slice(1)) < state.nextBuildingId, '일일 의뢰의 건설 기록이 올바르지 않습니다.');
        if (key === 'claimed') check(DAILY_TASKS.some(task => task.id === value), '일일 의뢰의 보상 기록이 올바르지 않습니다.');
      }
    }
  }
  check(Array.isArray(state.milestonesClaimed) && new Set(state.milestonesClaimed).size === state.milestonesClaimed.length, '장기 목표 보상 기록이 올바르지 않습니다.');
  for (const id of Array.isArray(state.milestonesClaimed) ? state.milestonesClaimed : []) check(MILESTONES.some(goal => goal.id === id), '알 수 없는 장기 목표 보상 기록입니다.');
  check(isRecord(state.merchantDaily), '상인 교역 기록이 없습니다.');
  if (isRecord(state.merchantDaily)) {
    check(validRewardDay(state.merchantDaily.day), '상인 교역 날짜가 올바르지 않습니다.');
    check(integer(state.merchantDaily.count) && state.merchantDaily.count >= 0 && state.merchantDaily.count <= MERCHANT_DAILY_LIMIT + getRebirthBonuses(state).merchantExtraTrades, '하루 상인 교역 횟수가 올바르지 않습니다.');
  }
  const locations = new Set(), buildingIds = new Set();
  for (const building of state.buildings) {
    if (!isRecord(building)) { errors.push('건물 항목이 올바르지 않습니다.'); continue; }
    check(typeof building.uid === 'string' && /^b\d+$/.test(building.uid) && !buildingIds.has(building.uid), '건물 일련번호가 중복되거나 올바르지 않습니다.');
    buildingIds.add(building.uid);
    if (/^b\d+$/.test(building.uid)) check(Number(building.uid.slice(1)) < state.nextBuildingId, '다음 건물 일련번호가 기존 건물보다 커야 합니다.');
    check(typeof building.id === 'string', '건물 종류가 올바르지 않습니다.');
    check(validTile(building.x, building.y, state), '건물이 지도 밖에 있습니다.');
    const tile = `${building.x}:${building.y}`;
    check(!locations.has(tile), '한 칸에 건물이 겹쳐 있습니다.'); locations.add(tile);
    check(integer(building.level) && building.level >= 1 && building.level <= 3, '건물 단계가 올바르지 않습니다.');
    check(isRecord(building.paidCost), '건물의 실제 지불 기록이 없습니다.');
    if (isRecord(building.paidCost)) for (const [resource, amount] of Object.entries(building.paidCost)) check(validAmount(amount) && Object.hasOwn(state.resources || {}, resource) && resource !== 'xp', '건물의 지불 자원 기록이 올바르지 않습니다.');
  }
  const ownedIds = new Set();
  for (const character of state.characters) {
    if (!isRecord(character)) { errors.push('인물 항목이 올바르지 않습니다.'); continue; }
    check(typeof character.id === 'string' && !ownedIds.has(character.id), '인물이 중복 기록되어 있습니다.'); ownedIds.add(character.id);
    check(integer(character.copies) && character.copies >= 1 && character.copies <= 1_000_000, '인물의 누적 횟수가 올바르지 않습니다.');
    check(integer(character.level) && character.level === Math.min(5, 1 + Math.floor(character.copies / 3)), '인물의 레벨과 누적 횟수가 일치하지 않습니다.');
  }
  check(state.activeCharacterId === null || state.activeCharacterId === 'avatar' || ownedIds.has(state.activeCharacterId), '선택한 인물을 보유하고 있지 않습니다.');
  check(Array.isArray(state.villageCharacterIds) && state.villageCharacterIds.length <= 6 && new Set(state.villageCharacterIds).size === state.villageCharacterIds.length && state.villageCharacterIds.every(id => typeof id === 'string' && ownedIds.has(id)), '산책 인물은 보유한 인물 중 6명까지 중복 없이 선택해 주세요.');
  check(state.lastSummonedId === null || ownedIds.has(state.lastSummonedId), '마지막으로 만난 인물의 기록이 올바르지 않습니다.');
  check(Array.isArray(state.treasures), '보물 목록이 없습니다.');
  check(Array.isArray(state.exhibits) && state.exhibits.length === EXHIBIT_SLOTS, '전시대는 세 자리여야 합니다.');
  const treasureIds = new Set();
  for (const treasure of Array.isArray(state.treasures) ? state.treasures : []) {
    if (!isRecord(treasure)) { errors.push('보물 기록이 올바르지 않습니다.'); continue; }
    check(typeof treasure.id === 'string' && !treasureIds.has(treasure.id), '같은 보물이 중복되어 있습니다.');
    treasureIds.add(treasure.id);
    check(typeof treasure.foundAt === 'string' && Number.isFinite(Date.parse(treasure.foundAt)), '보물 발견 시간이 올바르지 않습니다.');
    if (DATA) { const data = getTreasure(DATA, treasure.id); check(!!data && data.era <= state.era, '아직 열리지 않은 보물이나 없는 보물의 기록이 있습니다.'); }
  }
  const displayedIds = new Set();
  for (const id of Array.isArray(state.exhibits) ? state.exhibits : []) {
    check(id === null || (treasureIds.has(id) && !displayedIds.has(id)), '발견한 보물 하나를 한 자리에만 전시할 수 있습니다.');
    if (id !== null) displayedIds.add(id);
  }
  check(isRecord(state.avatar), '나의 캐릭터 모습 정보가 없습니다.');
  if (isRecord(state.avatar)) {
    check(state.avatar.photoFace === undefined || state.avatar.photoFace === null || validatePhotoFace(state.avatar.photoFace), '캐릭터의 얼굴 그림이 올바르지 않습니다.');
    for (const [key, options] of Object.entries(AVATAR_OPTIONS)) check(options.includes(state.avatar[key]), `캐릭터의 ${key} 값이 올바르지 않습니다.`);
    const outfitEra = state.avatar.outfitEra;
    check(outfitEra === 'auto' || (integer(outfitEra) && outfitEra >= 0 && outfitEra <= state.era && (!DATA || !!getEra(DATA, outfitEra))), '캐릭터 옷의 시대가 올바르지 않습니다.');
    check(isRecord(state.avatar.equipment), '캐릭터 장비 기록이 없습니다.');
    if (isRecord(state.avatar.equipment)) {
      for (const slot of ['hand', 'head']) {
        const id = state.avatar.equipment[slot];
        check(id === null || (treasureIds.has(id) && (!DATA || getTreasure(DATA, id)?.equipSlot === slot)), '발견한 착용 가능 보물만 캐릭터에게 줄 수 있습니다.');
      }
    }
  }
  if (DATA) {
    check(!!getEra(DATA, state.era), '해당 시대의 자료가 없습니다.');
    for (const id of new Set([...state.mastered, ...Object.keys(state.attempts)])) {
      const question = getQuestion(DATA, id);
      check(!!question && question.era <= state.era, '열리지 않은 문제나 없는 문제의 기록이 있습니다.');
    }
    const uniqueIds = new Set();
    for (const building of state.buildings) {
      const data = getBuilding(DATA, building?.id);
      check(!!data && data.era <= state.era, '아직 열리지 않은 건물이나 없는 건물이 있습니다.');
      if (data?.unique) { check(!uniqueIds.has(data.id), '한 채만 가능한 특별 건물이 중복되어 있습니다.'); uniqueIds.add(data.id); }
    }
    for (const character of state.characters) {
      const data = getCharacter(DATA, character?.id);
      check(!!data && data.era <= state.era, '아직 열리지 않은 인물이나 없는 인물이 있습니다.');
    }
  }
  return { ok: errors.length === 0, errors };
}

export default Object.freeze({
  VERSION, GRID_SIZE, RARITIES, SUMMON_COST, EXCAVATION_COST, EXHIBIT_SLOTS, EXHIBIT_CULTURE, AVATAR_OPTIONS, DEFAULT_AVATAR, normalizeNation, createNation, answerQuestion, getAvailableQuestions,
  rebirth, getRebirthStatus, getRebirthBonuses, getCharacterDrawOdds, getTreasureDrawOdds, getRebirthChallenges, claimRebirthChallenge,
  MAX_LAND_LEVEL, MERCHANT_DAILY_LIMIT, LAND_EXPANSIONS, getGridSize, getLandProgress, expandLand,
  getDailyTasks, claimDailyTask, getMilestones, claimMilestone, getMerchantOffers, tradeMerchant, startScenario, claimScenario,
  getDevelopmentStatus, getProductionStatus, investDevelopment, startProduction, claimProduction, cancelProduction,
  discoverHiddenMissions, getHiddenMissionStatus, claimHiddenMission,
  getVillageIdentity, getVillageThemes, setVillageTheme,
  getLegacyScenarioRecovery, claimScenarioResearch,
  getProgress, getEraDepartureInfo, advanceEra, getCharacterSkills, getCharacterEffect, getBuildingCost, build, moveBuilding,
  removeBuilding, upgradeBuilding, setActiveCharacter, setVillageCharacters, getAvatarProfile, customizeAvatar, setAvatarFace, equipTreasure, buyCosmetic, equipCosmetic, getCosmetics, getCosmeticStudyProgress, shopItemStatus, summon, getTreasureProgress, excavate, exhibit, getScore, validateNation
});
