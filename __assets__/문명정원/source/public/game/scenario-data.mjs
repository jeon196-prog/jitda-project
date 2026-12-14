/** Optional, fictional learning expeditions built from the existing history catalog. */
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
};

export const SCENARIO_VERSION = 1;
export const SCENARIO_NOTE = '역사 자료를 살펴보며 전시회를 준비하는 가상 원정이에요. 원정 이야기와 보상 깃발은 게임 설정이며, 유물 설명은 기존 역사 자료를 사용해요.';

/** One id awards a title and its matching decorative exhibition flag. */
export const SCENARIO_REWARDS = freeze({
  'bronze-keeper': {
    id: 'bronze-keeper', scenarioId: 'bronze-secrets', title: '청동 이야기 지킴이',
    flagName: '청동빛 전시 깃발', pattern: 'bronze-wave', color: '#869878', accent: '#e5bf70', kind: 'bronze-dagger'
  },
  'three-lights': {
    id: 'three-lights', scenarioId: 'three-kingdoms', title: '세 나라의 문화 길잡이',
    flagName: '세 꽃잎 전시 깃발', pattern: 'three-petals', color: '#967c9d', accent: '#f0cf92', kind: 'gold-crown'
  },
  'celadon-artisan': {
    id: 'celadon-artisan', scenarioId: 'goryeo-artisans', title: '비취빛 전시 장인',
    flagName: '청자 구름 전시 깃발', pattern: 'celadon-cloud', color: '#579288', accent: '#dbe7b2', kind: 'melon-vase'
  }
});
export const SCENARIO_REWARD_IDS = freeze(Object.keys(SCENARIO_REWARDS));

export const SCENARIOS = freeze([
  {
    id: 'bronze-secrets', chapter: 1, name: '청동의 비밀', subtitle: '첫 번째 전시회를 열어요', era: 0, theme: 'bronze',
    story: '작은 전시마당에 첫 손님을 초대하려고 해요. 고조선 문제를 풀고, 발견한 보물의 생김새를 살펴 전시를 준비해 보세요.',
    artifactId: 'treasure-bipa', clue: { kind: 'treasure', id: 'treasure-bipa' }, rewardId: 'bronze-keeper',
    unlock: [
      { kind: 'era', era: 0, label: '고조선 시대 열기' },
      { kind: 'quiz', era: 0, target: 6, label: '고조선 문제 6개 익히기' }
    ],
    objectives: [
      { kind: 'quiz', era: 0, target: 12, label: '고조선 문제 12개 익히기', hint: '서로 다른 문제의 정답 기록을 모아요.' },
      { kind: 'treasure', era: 0, target: 2, label: '고조선 보물 2종 발견하기', hint: '같은 보물을 여러 번 찾아도 한 종류로 세어요.' },
      { kind: 'exhibit', era: 0, target: 1, label: '고조선 보물 1종 전시하기', hint: '보물함에서 전시대를 골라 마을에 올려요.' }
    ]
  },
  {
    id: 'three-kingdoms', chapter: 2, name: '삼국 문화의 빛', subtitle: '세 나라의 이야기를 한 마당에', era: 1, theme: 'violet',
    story: '이번 전시회의 주제는 삼국이에요. 삼국 문제와 보물 이야기를 살펴보고, 마을에 삼국의 건물과 꾸미기 요소를 모아 보세요.',
    artifactId: 'treasure-baekje-incense', clue: { kind: 'treasure', id: 'treasure-baekje-incense' }, rewardId: 'three-lights',
    unlock: [
      { kind: 'prerequisite', scenarioId: 'bronze-secrets', label: '「청동의 비밀」 완료 보상 받기' },
      { kind: 'era', era: 1, label: '삼국 시대 열기' },
      { kind: 'quiz', era: 1, target: 6, label: '삼국 문제 6개 익히기' }
    ],
    objectives: [
      { kind: 'quiz', era: 1, target: 12, label: '삼국 문제 12개 익히기', hint: '이전에 익힌 삼국 문제도 모두 인정해요.' },
      { kind: 'building', era: 1, target: 3, label: '삼국 건물·꾸미기 3종 갖추기', hint: '삼국에서 열린 서로 다른 종류를 세어요.' },
      { kind: 'exhibit', era: 1, target: 2, label: '삼국 보물 2종 함께 전시하기', hint: '전시대 두 칸에 서로 다른 삼국 보물을 놓아요.' }
    ]
  },
  {
    id: 'goryeo-artisans', chapter: 3, name: '고려 장인의 뜰', subtitle: '나만의 비취빛 전시회', era: 3, theme: 'jade',
    story: '장인의 작업과 전시를 함께 볼 수 있는 뜰을 꾸며요. 고려 전기 문제를 익히고, 보물을 모아 청자 가마 곁에 작은 진열대를 놓아 보세요.',
    artifactId: 'treasure-melon-celadon', clue: { kind: 'building', id: 'kiln' }, rewardId: 'celadon-artisan',
    unlock: [
      { kind: 'prerequisite', scenarioId: 'three-kingdoms', label: '「삼국 문화의 빛」 완료 보상 받기' },
      { kind: 'era', era: 3, label: '고려 전기 시대 열기' },
      { kind: 'quiz', era: 3, target: 8, label: '고려 전기 문제 8개 익히기' }
    ],
    objectives: [
      { kind: 'quiz', era: 3, target: 16, label: '고려 전기 문제 16개 익히기', hint: '옛 기록과 새로 익힌 정답을 함께 모아요.' },
      { kind: 'treasure', era: 3, target: 3, label: '고려 전기 보물 3종 발견하기', hint: '각 보물의 모양과 설명도 함께 살펴보세요.' },
      { kind: 'building', era: 3, ids: ['kiln', 'artisan-shelf'], target: 2, label: '청자 가마와 장인의 작은 진열대 갖추기', hint: '청자 가마 1채와 장인의 작은 진열대 1개가 필요해요.' }
    ]
  }
]);

export default SCENARIOS;
