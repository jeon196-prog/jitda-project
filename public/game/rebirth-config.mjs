/** v11 tuning lives here. Existing saves receive no reward until an explicit rebirth. */
const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
export const REBIRTH_VERSION = 1;
// Accepted production orders keep their original policy. Tune future orders by
// appending a policy and changing the pointer; never rewrite an old entry.
export const REBIRTH_PRODUCTION_POLICIES = freeze({1:{discountPercent:10}});
export const REBIRTH_PRODUCTION_CURRENT_POLICY = 1;
export const REBIRTH_CONFIG = freeze({
  requiredEra: 7, requiredMastered: 144, requiredFinalEraBasic: 18,
  bonusCycleCap: 5, maximumCycle: 1_000_000,
  baseCharacterWeights: {common: 55, rare: 30, epic: 12, legendary: 3},
  rarityPerCycle: {common: -2, rare: 1, epic: .6, legendary: .4},
  collectorRarityBonus: {common: -1.5, rare: 0, epic: 1, legendary: .5},
  starterBase: {wood: 80, grain: 60, summon: 3, excavation: 3},
  starterPerCycle: {wood: 20, grain: 15},
  architectDiscountPercent: 5, producerDiscountPercent: REBIRTH_PRODUCTION_POLICIES[REBIRTH_PRODUCTION_CURRENT_POLICY].discountPercent, merchantExtraTrades: 1
});
export const REBIRTH_TRADITIONS = freeze([
  {id: 'architect', name: '건축의 전통', icon: '🏛️', description: '건설·강화 재료를 5% 추가 절약해요. 전체 할인 상한은 그대로예요.'},
  {id: 'collector', name: '수집의 전통', icon: '✨', description: '인물의 영웅 확률 +1%p·전설 확률 +0.5%p. 보물도 높은 등급을 먼저 만날 가능성이 커져요.'},
  {id: 'producer', name: '생산의 전통', icon: '⚒️', description: '이번 나라의 새 생산 의뢰 투입 재료를 최대 10% 절약해요(절약량의 소수점은 버려요).'},
  {id: 'merchant', name: '교역의 전통', icon: '⛵', description: '하루 상인 교환을 한 번 더 할 수 있어요.'}
]);
