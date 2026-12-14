/** Derived, bounded specialties. Catalog identities and saved ownership never change. */
export const CHARACTER_EFFECT_NOTE = '역사적 활동과 옛 생활에서 착안한 게임 능력이에요. 인물의 실제 능력을 수치로 평가한 것은 아니에요.';
export const CHARACTER_EFFECT_CAPS = Object.freeze({buildDiscountPercent: 6, grainBonus: 2, currencyBonus: 2, merchantBonus: 2, cultureScore: 8});
const SKILLS = ['build', 'farm', 'trade', 'culture', 'research'];
const LABELS = {build: '건설', farm: '농사', trade: '교역', culture: '문화', research: '연구'};
const profile = (title, focus, connection, buildingIds = [], buildingAbility = null) => Object.freeze({title, focus, connection, buildingIds: Object.freeze(buildingIds), buildingAbility});
// Connections summarize the existing, source-backed catalog biographies. These
// are game interpretations, including the explicitly fictional town residents.
const PROFILES = Object.freeze({
  jun: profile('마을 살림의 기틀', 'build', '고조선을 다스린 왕의 활동에서 마을의 기틀을 마련하는 능력을 떠올렸어요.', ['hut', 'village-sign', 'well']),
  wiman: profile('중계 무역', 'trade', '한과 주변 지역을 잇던 중계 무역에서 착안했어요.', ['market', 'trade-cart', 'merchant-cart']),
  ugeo: profile('왕검성의 방어', 'build', '한의 침공에 맞서 왕검성을 지킨 기록에서 착안했어요.', ['fort', 'goryeo-gate', 'flag']),
  dangun: profile('함께 세우는 공동체', 'culture', '고조선 건국 전승 속 공동체 이야기에서 착안했어요.', ['dolmen', 'flag', 'two-kingdom-garden']),
  seong: profile('사비의 새 도시', 'build', '백제의 수도를 사비로 옮기고 제도를 정비한 활동에서 착안했어요.', ['tile-house', 'bridge', 'pavilion']),
  seondeok: profile('별을 살피는 지혜', 'research', '선덕여왕 때의 첨성대와 신라의 천문 문화에서 착안했어요.', ['observatory', 'rain-gauge']),
  jinheung: profile('새 길과 이정표', 'build', '신라의 영역 확장과 순수비에 남은 기록에서 착안했어요.', ['fort', 'bridge', 'village-sign', 'letter-sign']),
  gwanggaeto: profile('든든한 나라의 성문', 'build', '고구려의 영토와 영향력을 넓힌 활동에서 착안했어요.', ['fort', 'goryeo-gate', 'hwaseong']),
  choichiwon: profile('글로 찾는 개혁', 'research', '학문과 문장, 개혁안을 남긴 활동에서 착안했어요.', ['academy', 'silhak', 'seodang']),
  jangbogo: profile('청해진의 바닷길', 'trade', '청해진을 설치하고 해상 교역을 이끈 활동에서 착안했어요.', ['harbor', 'sea-sign', 'trade-cart']),
  daejoyeong: profile('새 나라의 터전', 'build', '고구려 유민과 말갈인을 이끌어 발해를 세운 활동에서 착안했어요.', ['hut', 'tile-house', 'two-kingdom-garden']),
  munmu: profile('함께 지키는 터전', 'culture', '나당 전쟁을 거쳐 신라의 통일을 마무리한 활동에서 착안했어요.', ['promise-bell', 'two-kingdom-garden', 'dabotap']),
  seohee: profile('말로 여는 길', 'trade', '담판으로 고려의 입장을 설명한 외교 활동에서 착안했어요.', ['market', 'village-sign', 'merchant-cart']),
  gwangjong: profile('배움으로 뽑는 인재', 'research', '고려의 과거제 시행과 제도 정비에서 착안했어요.', ['academy', 'seodang', 'modern-school']),
  ganggamchan: profile('귀주의 든든한 방비', 'build', '거란의 침입에 맞서 귀주대첩을 이끈 활동에서 착안했어요.', ['fort', 'goryeo-gate', 'hwaseong']),
  wanggeon: profile('여러 고을을 잇는 마음', 'trade', '지방 세력을 포용하고 관계를 맺은 활동에서 착안했어요.', ['market', 'bridge', 'village-picnic']),
  ilyeon: profile('이야기를 모으는 서고', 'research', '여러 옛 기록과 이야기를 모은 『삼국유사』에서 착안했어요.', ['tripitaka', 'public-library', 'book-cart']),
  munikjeom: profile('목화씨의 변화', 'farm', '목화 재배 정착에 힘써 옷과 이불 마련에 도움을 준 활동에서 착안했어요.', ['cotton', 'cotton-baskets', 'farm']),
  choimuseon: profile('새로운 재료의 실험', 'research', '화약 제조법을 익히고 화포 기술을 발전시킨 활동에서 착안했어요.', ['bronze', 'printshop', 'green-energy']),
  gongmin: profile('자주적인 문화의 뜰', 'culture', '고려의 자주성을 되찾으려 한 개혁 활동에서 착안했어요.', ['palace', 'goryeo-gate', 'celadon-garden']),
  saimdang: profile('풀벌레를 담은 그림', 'culture', '포도와 풀벌레를 그렸다는 예술 활동의 기록에서 착안했어요.', ['art-studio', 'picture-shelf', 'flower']),
  jangyeongsil: profile('시간을 읽는 제작', 'research', '자격루 등 과학 기구 제작에 참여한 활동에서 착안했어요.', ['rain-gauge', 'observatory', 'bronze']),
  yisunshin: profile('바다를 지키는 준비', 'build', '수군을 이끌고 전쟁의 활동과 고민을 기록한 일에서 착안했어요.', ['harbor', 'fort', 'memory-bell']),
  sejong: profile('누구나 배우는 글', 'research', '백성의 문자 생활을 돕기 위해 훈민정음을 창제한 일에서 착안했어요.', ['hangul', 'seodang', 'public-library']),
  kimhongdo: profile('일상의 풍경', 'culture', '씨름과 서당 등 사람들의 생활을 그린 풍속화에서 착안했어요.', ['art-studio', 'picture-shelf', 'village-picnic']),
  jeongyakyong: profile('생활을 바꾸는 설계', 'build', '수원 화성 건설을 위한 거중기와 생활 기술 연구에서 착안했어요.', ['hwaseong', 'bridge', 'future-water-garden']),
  heojun: profile('건강을 기록하는 지혜', 'research', '의학 지식을 『동의보감』으로 정리한 활동에서 착안했어요.', ['silhak', 'public-library', 'sharing-shelf']),
  jeongjo: profile('책과 도시의 발전', 'build', '규장각의 인재 양성과 수원 화성 건설에서 착안했어요.', ['hwaseong', 'palace', 'public-library']),
  ahnchangho: profile('배움에서 실천으로', 'research', '교육과 인재 양성, 사람들의 협력을 이끈 활동에서 착안했어요.', ['modern-school', 'sharing-shelf', 'public-library']),
  yundongju: profile('우리말의 별빛', 'culture', '우리말 시로 자신과 시대를 돌아본 활동에서 착안했어요.', ['public-library', 'reading-picnic', 'picture-shelf']),
  yugwansun: profile('함께 외치는 약속', 'culture', '3·1 운동과 고향의 독립 만세 운동에 참여한 활동에서 착안했어요.', ['independence', 'flag', 'memory-bell']),
  kimgu: profile('함께 꿈꾸는 나라', 'culture', '임시 정부를 이끌고 통일된 자주 국가를 꿈꾼 활동에서 착안했어요.', ['independence', 'memory-bell', 'festival']),
  'cit-garam': profile('씨앗을 돌보는 손길', 'farm', '농사를 짓고 씨앗을 나누는 창작 주민의 생활에서 착안했어요.', ['farm', 'woven-baskets']),
  'cit-heukson': profile('곡식을 담는 그릇', 'build', '생활 그릇을 빚는 창작 주민의 솜씨에서 착안했어요.', ['pottery-corner', 'woven-baskets', 'kiln']),
  'cit-soldol': profile('튼튼한 나무 기둥', 'build', '집짓기에 쓸 나무를 마련하는 창작 주민의 일에서 착안했어요.', ['hut', 'resting-log', 'bridge']),
  'cit-bau': profile('쓸모 있는 돌 도구', 'build', '농사와 집짓기 도구를 다듬는 창작 주민의 솜씨에서 착안했어요.', ['dolmen', 'path', 'stone-table']),
  'cit-mulgyeol': profile('물가의 먹을거리', 'farm', '물고기를 잡아 마을에 가져오는 창작 주민의 생활에서 착안했어요.', ['pond', 'well', 'future-water-garden']),
  'cit-deulsaem': profile('이웃을 잇는 길', 'trade', '물건을 나르는 일행을 안내하는 창작 주민의 일에서 착안했어요.', ['path', 'village-sign', 'sea-sign']),
  'cit-silbi': profile('실에서 옷감으로', 'culture', '실을 잣고 옷감을 준비하는 창작 주민의 생활에서 착안했어요.', ['cotton', 'cotton-baskets', 'artisan-shelf']),
  'cit-deundol': profile('함께 옮기는 힘', 'build', '이웃과 무거운 짐을 나르는 창작 주민의 일에서 착안했어요.', ['resting-log', 'trade-cart', 'book-cart']),
  'cit-buldol': profile('거푸집의 비밀', 'research', '거푸집과 금속의 성질을 살피는 창작 청동장이에서 착안했어요.', ['bronze', 'printshop', 'promise-bell']),
  'cit-goun': profile('내일의 씨앗 창고', 'farm', '먹을 곡식과 심을 씨앗을 나누는 창작 주민의 일에서 착안했어요.', ['farm', 'woven-baskets', 'cotton-baskets']),
  'cit-neoreun': profile('먼 마을의 소식', 'trade', '필요한 물건을 살펴 교환하는 창작 주민의 일에서 착안했어요.', ['market', 'jangteo', 'merchant-cart']),
  'cit-maru': profile('비바람을 막는 집', 'build', '기둥과 지붕을 살피는 창작 주민의 집짓기에서 착안했어요.', ['hut', 'tile-house', 'pavilion']),
  'cit-yeonhwa': profile('지붕 끝의 꽃', 'build', '기와를 빚고 무늬를 넣는 창작 주민의 솜씨에서 착안했어요.', ['tile-house', 'palace', 'goryeo-gate']),
  'cit-neoul': profile('항구와 항구 사이', 'trade', '배와 짐을 살피는 창작 뱃사공의 일에서 착안했어요.', ['harbor', 'sea-sign', 'bridge']),
  'cit-bichwi': profile('가마 속 푸른빛', 'culture', '흙과 유약, 가마의 불을 살피는 창작 청자장이에서 착안했어요.', ['kiln', 'celadon-garden', 'jade-fountain']),
  'cit-hangil': profile('산과 물길의 기록', 'research', '자료를 살펴 지도를 그리는 창작 주민의 일에서 착안했어요.', ['village-sign', 'letter-sign', 'silhak'])
});

/** No authored identity is returned for an undiscovered character. */
export function getCharacterEffect(nation, characterId, DATA) {
  const neutral = {id: null, owned: false, title: '마을의 기본 일손', connection: '', description: '', focus: null, skills: {}, buildingIds: [], buildingAbility: null, buildDiscountPercent: 0, grainBonus: 0, currencyBonus: 0, merchantBonus: 0, cultureScore: 0, productionFocus: null};
  const owned = (Array.isArray(nation?.characters) ? nation.characters : []).find(item => item.id === characterId);
  const item = (Array.isArray(DATA?.characters) ? DATA.characters : []).find(item => item.id === characterId);
  const definition = typeof characterId === 'string' && Object.hasOwn(PROFILES, characterId) ? PROFILES[characterId] : null;
  if (!owned || !item || !definition || !Number.isInteger(nation?.era) || item.era > nation.era) return neutral;
  const rank = {common: 1, rare: 2, epic: 3, legendary: 4}[item.rarity] || 1;
  const level = Math.max(1, Math.min(5, owned.level || 1));
  const strength = Math.min(6, 2 + rank + Math.floor((level - 1) / 2));
  const result = {...neutral, id: item.id, owned: true, ...definition, buildingIds: [...definition.buildingIds], skills: Object.fromEntries(SKILLS.map(skill => [skill, Math.min(10, (item.skills?.[skill] || 0) + level - 1)])), buildDiscountPercent: strength, productionFocus: {skill: definition.focus, amount: 0}};
  if (definition.focus === 'farm') result.grainBonus = Math.min(2, rank >= 2 || level >= 3 ? 2 : 1);
  if (definition.focus === 'research') result.currencyBonus = Math.min(2, rank >= 3 || level >= 3 ? 2 : 1);
  if (definition.focus === 'trade') result.merchantBonus = Math.min(2, rank >= 2 || level >= 3 ? 2 : 1);
  if (definition.focus === 'culture') result.cultureScore = Math.min(8, 2 + rank + Math.floor((level - 1) / 2));
  const buildingNames = definition.buildingIds.map(id => DATA?.buildings?.find(building => building.id === id)?.name).filter(Boolean);
  const parts = [`${buildingNames.join('·') || LABELS[definition.focus] + ' 건물'} 재료 ${strength}% 추가 절약`];
  if (result.grainBonus) parts.push(`보상 있는 정답의 곡식 +${result.grainBonus}`);
  if (result.currencyBonus) parts.push(`보상 있는 정답의 해당 시대 재료 +${result.currencyBonus}`);
  if (result.merchantBonus) parts.push(`상인 교역 수령 +${result.merchantBonus}`);
  if (result.cultureScore) parts.push(`담당 인물일 때 문화 +${result.cultureScore}`);
  result.description = parts.join(' · ');
  return result;
}

export function getCharacterBuildingBonus(nation, characterId, building, DATA) {
  const effect = getCharacterEffect(nation, characterId, DATA);
  return effect.buildingIds.includes(building?.id) || (effect.buildingAbility && effect.buildingAbility === building?.ability) ? effect.buildDiscountPercent : 0;
}
