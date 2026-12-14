/**
 * Treasure abilities are game rules inspired by the existing artifact catalog.
 * Historical descriptions, ownership, equipment slots and rarity are unchanged.
 * Derived bonuses are never written into a saved nation.
 */
export const TREASURE_EFFECT_NOTE = '보물의 능력과 희귀도는 유물의 특징에서 착안한 게임 설정이에요. 실제 유물의 가치나 능력을 뜻하지 않아요.';

export const TREASURE_EFFECT_CAPS = Object.freeze({
  skill: 10,
  buildDiscountPercent: 12,
  cultureDiscountPercent: 12,
  grainBonus: 7,
  currencyBonus: 7,
  merchantBonus: 5,
  totalDiscountPercent: 35
});

const RARITY_POWER = Object.freeze({common: 1, rare: 2, epic: 3, legendary: 4});
const SKILLS = ['build', 'farm', 'trade', 'culture', 'research'];
const DISPLAY_FIELDS = Object.freeze({
  construction: 'buildDiscountPercent',
  culture: 'cultureDiscountPercent',
  harvest: 'grainBonus',
  learning: 'currencyBonus',
  trade: 'merchantBonus'
});
const record = (displayKind, connection, equipSkill = null) => Object.freeze({displayKind, connection, equipSkill});

// Each connection uses a feature already described in the item's own catalog
// text. A construction/harvest/trade bonus is a game interpretation, not a claim
// that the historical object supplied that ability or served that purpose.
const EFFECTS = Object.freeze({
  'treasure-bipa': record('construction', '따로 만든 칼몸과 손잡이를 맞추는 기술에서 착안한 게임 능력이에요.', 'build'),
  'treasure-misongri': record('harvest', '손잡이와 평평한 바닥을 갖춘 생활 그릇에서 착안한 게임 능력이에요.'),
  'treasure-stone-knife': record('harvest', '곡식의 이삭을 거두는 농사 도구에서 착안한 게임 능력이에요.'),
  'treasure-baekje-incense': record('culture', '산과 사람, 동물을 표현한 장인의 상상력에서 착안한 게임 능력이에요.'),
  'treasure-silla-crown': record('culture', '얇은 금판으로 만든 화려한 장식에서 착안한 게임 능력이에요.', 'culture'),
  'treasure-horse-vessel': record('trade', '말을 탄 사람을 표현한 그릇 모양에서 착안한 게임 능력이에요.'),
  'treasure-juryeonggu': record('culture', '여러 면의 글을 따라 즐긴 놀이 문화에서 착안한 게임 능력이에요.'),
  'treasure-balhae-tile': record('construction', '건물의 지붕을 꾸미던 기와에서 착안한 게임 능력이에요.'),
  'treasure-sacred-bell': record('construction', '크고 무거운 종을 완성한 주조 기술에서 착안한 게임 능력이에요.'),
  'treasure-melon-celadon': record('culture', '과일과 꽃을 그릇에 담은 모양에서 착안한 게임 능력이에요.'),
  'treasure-lion-celadon': record('culture', '향로 위에 동물을 빚어 올린 솜씨에서 착안한 게임 능력이에요.'),
  'treasure-silver-kundika': record('culture', '은선으로 물가 풍경을 표현한 장식 기술에서 착안한 게임 능력이에요.'),
  'treasure-jikji': record('learning', '금속활자를 조합해 글을 찍는 인쇄 기술에서 착안한 게임 능력이에요.', 'research'),
  'treasure-crane-maebyeong': record('culture', '다른 색 흙으로 구름과 학을 표현한 상감 무늬에서 착안한 게임 능력이에요.'),
  'treasure-najeon-box': record('learning', '소중한 경전을 보관하던 책 상자에서 착안한 게임 능력이에요.'),
  'treasure-hunminjeongeum': record('learning', '새 문자의 원리와 쓰는 방법을 설명한 책에서 착안한 게임 능력이에요.', 'research'),
  'treasure-star-chart': record('learning', '별의 위치와 관계를 기록한 천문도에서 착안한 게임 능력이에요.'),
  'treasure-fish-flask': record('harvest', '납작하게 빚어 물고기 무늬를 담은 생활 그릇에서 착안한 게임 능력이에요.'),
  'treasure-moon-jar': record('construction', '따로 빚은 위아래를 이어 붙이는 제작 기술에서 착안한 게임 능력이에요.'),
  'treasure-sundial': record('learning', '그림자로 시각과 계절을 읽는 지혜에서 착안한 게임 능력이에요.'),
  'treasure-daedong-map': record('trade', '산과 강, 길을 읽고 접어 가지고 다니는 지도에서 착안한 게임 능력이에요.', 'trade'),
  'treasure-imperial-seal': record('trade', '외국에 보낸 친서에 남긴 외교의 기록에서 착안한 게임 능력이에요.', 'trade'),
  'treasure-independence-paper': record('learning', '같은 글로 독립의 뜻을 널리 나눈 기록에서 착안한 게임 능력이에요.', 'culture'),
  'treasure-hangul-typewriter': record('learning', '한글을 기계로 쓰려는 도전에서 착안한 게임 능력이에요.'),
  'treasure-slender-dagger': record('construction', '칼몸과 손잡이를 따로 이어 만든 청동 기술에서 착안한 게임 능력이에요.', 'research'),
  'treasure-fine-mirror': record('learning', '청동에 아주 가는 무늬를 넣은 금속 기술에서 착안한 게임 능력이에요.'),
  'treasure-baekje-ornament': record('culture', '얇은 금판에 꽃과 덩굴 무늬를 낸 솜씨에서 착안한 게임 능력이에요.', 'culture'),
  'treasure-yeonga-buddha': record('learning', '불상 뒷면에 남은 제작 기록에서 착안한 게임 능력이에요.'),
  'treasure-dharani-scroll': record('learning', '목판으로 글을 여러 번 찍는 인쇄 문화에서 착안한 게임 능력이에요.'),
  'treasure-balhae-lotus': record('construction', '지붕 끝을 꾸미던 연꽃무늬 기와에서 착안한 게임 능력이에요.'),
  'treasure-rabbit-incense': record('culture', '향로의 쓰임과 동물 장식을 어우른 솜씨에서 착안한 게임 능력이에요.'),
  'treasure-turtle-ewer': record('culture', '거북과 용을 한 그릇에 담은 상상력에서 착안한 게임 능력이에요.'),
  'treasure-gyeongcheonsa': record('construction', '돌에 이야기를 층층이 새긴 탑에서 착안한 게임 능력이에요.'),
  'treasure-water-moon': record('culture', '비단 위에 그린 섬세한 선과 장식에서 착안한 게임 능력이에요.'),
  'treasure-war-diary': record('learning', '날씨와 생활, 마음을 직접 적은 일기에서 착안한 게임 능력이에요.', 'research'),
  'treasure-water-clock': record('learning', '물의 움직임으로 시간을 헤아리는 기술에서 착안한 게임 능력이에요.'),
  'treasure-horse-pass': record('trade', '먼 길을 가는 관리가 역의 말을 이용하던 증표에서 착안한 게임 능력이에요.', 'trade'),
  'treasure-sangpyeong-coin': record('trade', '시장에서 물건을 교환할 때 쓰던 동전에서 착안한 게임 능력이에요.'),
  'treasure-provisional-charter': record('learning', '새 나라의 약속을 글로 남긴 기록에서 착안한 게임 능력이에요.', 'culture'),
  'treasure-kim-gu-seal': record('learning', '인물의 이름과 역사를 알려 주는 도장에서 착안한 게임 능력이에요.')
});

function neutralEffect(item) {
  return {
    id: typeof item?.id === 'string' ? item.id : '',
    power: 0, rarityPower: 0, eraPower: 0, connection: '', equip: null,
    display: {kind: 'culture', amount: 0, culture: 3}
  };
}

/** The historical identity stays fixed; stewardship grows with the owner's era. */
export function getTreasureEffect(item, nationOrEra) {
  const definition = item && Object.hasOwn(EFFECTS, item.id) ? EFFECTS[item.id] : null;
  if (!definition) return neutralEffect(item);
  const rarityPower = Object.hasOwn(RARITY_POWER, item.rarity) ? RARITY_POWER[item.rarity] : 1;
  const era = Number.isInteger(item.era) && item.era >= 0 && item.era <= 7 ? item.era : 0;
  const ownerEra = typeof nationOrEra === 'object' ? nationOrEra?.era : nationOrEra;
  const effectiveEra = Number.isInteger(ownerEra) && ownerEra >= era && ownerEra <= 7 ? ownerEra : era;
  const growthPower = Math.min(3, Math.floor((effectiveEra - era) / 2));
  const eraPower = Math.floor(era / 2), power = rarityPower + eraPower + growthPower;
  const kind = definition.displayKind;
  const amount = kind === 'construction' || kind === 'culture' ? power * 2 : kind === 'trade' ? Math.ceil(power / 2) : power;
  const wearable = item.equipSlot === 'hand' || item.equipSlot === 'head';
  return {
    id: item.id, power, rarityPower, eraPower, growthPower, ownerEra: effectiveEra,
    connection: definition.connection,
    equip: wearable && definition.equipSkill ? {skill: definition.equipSkill, amount: power} : null,
    display: {kind, amount, culture: 3 + 2 * power}
  };
}

/** The early game retains its old limits; later eras gain bounded useful output. */
export function getTreasureEffectCaps(nationOrEra) {
  const value = typeof nationOrEra === 'object' ? nationOrEra?.era : nationOrEra;
  const era = Number.isInteger(value) ? Math.max(0, Math.min(7, value)) : 0;
  return {...TREASURE_EFFECT_CAPS, grainBonus: 4 + Math.floor(era / 2), currencyBonus: 4 + Math.floor(era / 2), merchantBonus: 3 + Math.floor(era / 3)};
}

/**
 * Only occupied equipment slots and the first three exhibition stands count.
 * Keeping an item in storage, copying a display ID, or changing an avatar's
 * outfit does not create a bonus. A replica may be worn and displayed together.
 */
export function getTreasureBonuses(nation, DATA) {
  const result = {
    equipmentSkills: Object.fromEntries(SKILLS.map(skill => [skill, 0])),
    buildDiscountPercent: 0, cultureDiscountPercent: 0,
    grainBonus: 0, currencyBonus: 0, merchantBonus: 0, exhibitCulture: 0,
    equipped: [], exhibited: []
  };
  if (!nation || !Number.isInteger(nation.era) || nation.era < 0) return result;
  const owned = new Set((Array.isArray(nation.treasures) ? nation.treasures : []).filter(item => item && typeof item.id === 'string').map(item => item.id));
  const catalog = new Map((Array.isArray(DATA?.treasures) ? DATA.treasures : []).filter(item => item && typeof item.id === 'string').map(item => [item.id, item]));
  const available = id => {
    if (typeof id !== 'string' || !owned.has(id)) return null;
    const item = catalog.get(id);
    return item && Number.isInteger(item.era) && item.era >= 0 && item.era <= nation.era ? item : null;
  };
  const equippedIds = new Set();
  for (const slot of ['hand', 'head']) {
    const id = nation.avatar?.equipment?.[slot], item = available(id);
    if (!item || item.equipSlot !== slot || equippedIds.has(id)) continue;
    const effect = getTreasureEffect(item, nation);
    if (!effect.equip) continue;
    equippedIds.add(id);
    result.equipmentSkills[effect.equip.skill] += effect.equip.amount;
    result.equipped.push({treasure: item, effect, slot});
  }
  const displayedIds = new Set();
  const exhibits = Array.isArray(nation.exhibits) ? nation.exhibits.slice(0, 3) : [];
  for (const [slot, id] of exhibits.entries()) {
    const item = available(id);
    if (!item || displayedIds.has(id)) continue;
    displayedIds.add(id);
    const effect = getTreasureEffect(item, nation);
    result.exhibitCulture += effect.display.culture;
    result[DISPLAY_FIELDS[effect.display.kind]] += effect.display.amount;
    result.exhibited.push({treasure: item, effect, slot});
  }
  const caps = getTreasureEffectCaps(nation);
  for (const field of Object.values(DISPLAY_FIELDS)) result[field] = Math.min(result[field], caps[field]);
  return result;
}
