/** Optional city development. Change these switches/prices for future purchases;
 * never rewrite pupils' existing resources, buildings, or progression. */
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
};

export const DEVELOPMENT_VERSION = 1;
export const DEVELOPMENT_CONFIG = freeze({
  enabled: true,
  scorePerLevel: 10,
  visualThresholds: [1, 4, 7],
  visualNames: ['첫 마을', '자라는 마을', '활기찬 도시', '꽃피는 문명'],
  tracks: [
    { id: 'agriculture', name: '농업과 생활', icon: '🌾', description: '농사와 생활 공간을 돌보며 먹고사는 기반을 다져요.', discountAbility: 'farm', discountPerLevel: 2, stages: [
      { name: '함께 가꾸는 밭', requiredEra: 0, cost: { wood: 60, grain: 40 } },
      { name: '튼튼한 물길', requiredEra: 1, cost: { wood: 100, grain: 60, stone: 30 } },
      { name: '풍요로운 들녘', requiredEra: 2, cost: { wood: 160, grain: 100, metal: 50 } }
    ] },
    { id: 'technology', name: '기술과 건설', icon: '⚒️', description: '도구와 길을 연구해 마을의 건설 기술을 높여요.', discountAbility: 'build', discountPerLevel: 1, stages: [
      { name: '도구를 나누는 마을', requiredEra: 0, cost: { wood: 70, grain: 30 } },
      { name: '장인의 작업길', requiredEra: 2, cost: { wood: 120, stone: 40, metal: 40 } },
      { name: '지식이 이어지는 도시', requiredEra: 5, cost: { wood: 180, metal: 60, paper: 70 } }
    ] },
    { id: 'culture', name: '문화와 교류', icon: '🏮', description: '함께 모이는 장소와 전시 문화를 키워요. 친구의 마을도 구경해 보세요.', discountAbility: 'culture', discountPerLevel: 2, stages: [
      { name: '이야기 나눔터', requiredEra: 0, cost: { wood: 50, grain: 30 } },
      { name: '장인이 모이는 마당', requiredEra: 3, cost: { wood: 90, celadon: 40 } },
      { name: '기록과 축제의 도시', requiredEra: 5, cost: { wood: 150, paper: 90 } }
    ] }
  ]
});

export const PRODUCTION_CONFIG = freeze({
  enabled: true,
  currentPolicy: 1,
  receiptLimit: 20,
  note: '선택한 작업장 한 곳만 학습으로 움직여요. 학습 목재 일부를 생산에 쓰므로 직접 보상과 생산 보상이 겹쳐 늘어나지 않아요.'
});

/** Keep old policies when tuning: an already accepted order keeps its price,
 * target and reward until collected or cancelled. One output unit replaces one
 * committed material unit; this is conversion, not extra passive income. */
export const PRODUCTION_POLICIES = freeze({
  1: {
    required: 3,
    deferredWoodPerAnswer: 4,
    recipes: [
      { id: 'harvest', name: '생활 곡식 마련', description: '밭에 재료를 넣고 학습하며 곡식 꾸러미를 준비해요.', buildingIds: ['farm', 'cotton'], cost: { wood: 6, grain: 6 }, output: 'grain' },
      { id: 'tools', name: '생활 도구 제작', description: '청동기 공방의 작업을 도우며 현재 시대 건설 재료를 마련해요.', buildingIds: ['bronze'], cost: { wood: 8, grain: 4 }, output: 'eraCurrency' },
      { id: 'ceramics', name: '가마의 제작 의뢰', description: '장인의 작업을 도우며 현재 시대 건설 재료를 마련해요.', buildingIds: ['kiln'], cost: { wood: 8, grain: 4 }, output: 'eraCurrency' },
      { id: 'records', name: '기록 꾸러미 제작', description: '공방과 배움터에서 현재 시대 건설에 쓸 꾸러미를 준비해요.', buildingIds: ['printshop', 'seodang', 'modern-school', 'public-library'], cost: { wood: 8, grain: 4 }, output: 'eraCurrency' },
      { id: 'exchange', name: '교류 물품 준비', description: '교역소에서 현재 시대 건설 재료 꾸러미를 준비해요. 친구와의 실제 교역은 장터에서 해요.', buildingIds: ['market', 'harbor', 'jangteo'], cost: { wood: 4, grain: 8 }, output: 'eraCurrency' }
    ]
  }
});

export default DEVELOPMENT_CONFIG;
