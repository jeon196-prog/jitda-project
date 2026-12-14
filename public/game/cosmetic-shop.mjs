/** Permanent, optional appearance purchases. No item grants gameplay effects. */
const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
const clone = value => JSON.parse(JSON.stringify(value));
const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
const koreaDay = () => new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
const validDay = day => typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(`${day}T00:00:00Z`)) && new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) === day;
export const COSMETIC_VERSION = 1;
export const COSMETIC_SLOTS = freeze(['outfit', 'accessory', 'pet']);
export const COSMETIC_SLOT_LABELS = freeze({outfit:'의상', accessory:'장식', pet:'동행 동물'});
export const COSMETIC_REQUIREMENTS = freeze({accessory:{days:3,questions:12},outfit:{days:4,questions:18},pet:{days:6,questions:22}});
const currencies = ['wood','stone','metal','celadon','coin','paper','paper','energy'];
const names = [
  ['고조선 짜임 무늬옷','옥빛 목걸이','누렁이'],
  ['삼국의 나들이옷','청동빛 장식띠','하얀 강아지'],
  ['신라의 꽃무늬옷','금빛 귀장식','크림빛 강아지'],
  ['고려의 푸른 포','매듭 주머니','회색 고양이'],
  ['고려의 쪽빛 문양옷','청자빛 노리개','삼색 고양이'],
  ['조선의 단정한 도포','복주머니','하얀 고양이'],
  ['조선의 나들이 두루마기','대나무 부채','검은 강아지'],
  ['근대의 배움터 옷','회중시계 장식','갈색 강아지']
];
const styles = [
  ['bronze-weave','jade-pendant','tan-dog'],['ancient-rider','bronze-belt','white-dog'],
  ['silla-silk','gold-earrings','cream-dog'],['goryeo-coat','knot-pouch','gray-cat'],
  ['goryeo-blue','celadon-pendant','calico-cat'],['joseon-robe','lucky-pouch','white-cat'],
  ['joseon-overcoat','bamboo-fan','black-dog'],['modern-uniform','pocket-watch','brown-dog']
];
function price(era, slot) {
  const base = {accessory:[420,300,120],outfit:[720,420,240],pet:[1050,660,360]}[slot];
  if (era === 0) return {wood:base[0],grain:base[1]};
  return {wood:base[0] + era * 20,grain:base[1] + era * 12,[currencies[era]]:base[2] + (era - 1) * 10};
}
// Existing 24 identifiers and their prices remain permanent. New choices are
// appended; advancing opens a larger wardrobe without retiring earlier eras.
const originalItems = names.flatMap((row, era) => COSMETIC_SLOTS.map((slot,index) => ({
  id:`e${era}-${slot}`, era, slot, name:row[index], style:styles[era][index],
  description:slot === 'pet' ? '마을 산책에 함께하는 작은 친구예요. 능력이나 생산 보너스는 없어요.' : '그 시대의 색과 모양에서 착안한 게임용 꾸미기예요. 능력이나 생산 보너스는 없어요.',
  cost:price(era,slot), requirements:COSMETIC_REQUIREMENTS[slot], effects:{},
})));
const moreOutfits = [
  [['bronze-wrap','고조선의 짧은 덧옷']],
  [['kingdom-jacket','삼국의 활동 저고리'],['kingdom-skirt','삼국의 긴 치마옷']],
  [['silla-round-robe','신라의 둥근깃 포'],['silla-layered-skirt','신라의 겹치마옷'],['silla-vest','신라의 비단 덧옷']],
  [['goryeo-cross-jacket','고려의 맞깃 저고리'],['goryeo-wide-baji','고려의 넉넉한 바지옷'],['goryeo-long-skirt','고려의 긴 치마옷'],['goryeo-travel-coat','고려의 나그네 포']],
  [['goryeo-short-jacket','고려의 짧은 저고리'],['goryeo-pleated-skirt','고려의 주름 치마옷'],['goryeo-belted-coat','고려의 띠 두른 포'],['goryeo-travel-vest','고려의 길벗 덧옷'],['goryeo-round-robe','고려의 둥근깃 관복']],
  [['joseon-baeja','조선의 따뜻한 배자'],['joseon-saekdong','조선의 색동저고리'],['joseon-chima','조선의 풍성한 치마옷'],['joseon-dallyeong','조선의 둥근깃 단령'],['joseon-cheollik','조선의 주름 철릭'],['joseon-travel-jacket','조선의 길나들이 바지옷']],
  [['joseon-nubi','조선의 도톰한 누비옷'],['joseon-durumagi','조선의 긴 두루마기'],['joseon-dangui','조선의 고운 당의'],['joseon-changui','조선의 넓은소매 창의'],['joseon-hakchangui','조선의 흰 학창의'],['joseon-short-chima','조선의 짧은저고리 치마옷'],['joseon-working-baji','조선의 일하는 바지옷']],
  [['modern-waistcoat','근대의 단정한 조끼옷'],['modern-school-jacket','근대의 배움터 재킷'],['modern-sailor','근대의 넓은깃 교복'],['modern-work-overall','근대의 일꾼 멜빵옷'],['modern-long-coat','근대의 긴 코트'],['modern-school-dress','근대의 배움터 원피스'],['modern-pocket-jacket','근대의 주머니 겉옷'],['modern-knit-vest','근대의 포근한 조끼']],
];
const moreAccessories = [
  ['woven-sash','고조선의 짜임 어깨띠'],['shell-pendant','삼국의 조개구슬 목걸이'],
  ['silk-ribbon','신라의 비단 매듭리본'],['cloud-knot','고려의 구름매듭'],
  ['lotus-brooch','고려의 연꽃빛 장식'],['saekdong-knot','조선의 색동매듭'],
  ['embroidered-sachet','조선의 자수 향주머니'],['student-badge','근대의 배움터 휘장'],
];
const morePets = [
  [['brown-rabbit','토실 갈색 토끼'],['chestnut-squirrel','도토리 다람쥐']],
  [['white-rabbit','솜사탕 흰 토끼'],['brown-sparrow','통통 갈색 참새']],
  [['mallard-duck','초록머리 오리'],['apricot-hedgehog','살구빛 고슴도치']],
  [['moss-turtle','이끼빛 거북이'],['red-squirrel','볼빵빵 다람쥐']],
  [['gray-sparrow','포근한 회빛 참새'],['cream-rabbit','크림 귀접이 토끼']],
  [['white-duck','보송보송 흰 오리'],['gray-hedgehog','밤송이 고슴도치']],
  [['yellow-chick','삐약 노란 병아리'],['warm-turtle','햇살 등딱지 거북이']],
  [['golden-hamster','말랑 황금 햄스터'],['silver-rabbit','은빛 달토끼']],
];
function additionalItem(era,slot,[style,name],index) {
  const cost=Object.fromEntries(Object.entries(price(era,slot)).map(([key,value])=>[key,Math.ceil(value*(1+(index+1)*.08)/10)*10]));
  return {id:`e${era}-${slot}-${style}`,era,slot,name,style,
    description:slot==='pet'?'마을 산책을 함께하는 게임 속 동물 친구예요. 능력이나 생산 보너스는 없어요.':'그 시대의 옷차림과 장식에서 착안한 게임용 꾸미기예요. 능력이나 생산 보너스는 없어요.',
    cost,requirements:COSMETIC_REQUIREMENTS[slot],effects:{}};
}
export const COSMETIC_ITEMS = freeze([...originalItems,
  ...moreOutfits.flatMap((row,era)=>row.map((entry,index)=>additionalItem(era,'outfit',entry,index))),
  ...moreAccessories.map((entry,era)=>additionalItem(era,'accessory',entry,0)),
  ...morePets.flatMap((row,era)=>row.map((entry,index)=>additionalItem(era,'pet',entry,index))),
]);
const itemById = new Map(COSMETIC_ITEMS.map(item => [item.id,item]));
export function getCosmeticItem(id) { return typeof id === 'string' ? itemById.get(id) || null : null; }
export function getCosmetics(state) {
  const value = state?.cosmetics;
  return {owned:Array.isArray(value?.owned) ? [...value.owned] : [],equipped:Object.fromEntries(COSMETIC_SLOTS.map(slot => [slot,getCosmeticItem(value?.equipped?.[slot])?.slot === slot ? value.equipped[slot] : null]))};
}

/** Old saves contain only the latest rewarded day for each question. Credit
 * only days that those records prove; never invent an attendance history. */
function existingStudy(state, DATA) {
  const byDay = new Map(), questionIds = new Set(DATA?.questions?.map(q=>q.id) || Object.keys(state?.attempts || {}));
  const mastered = new Set(Array.isArray(state?.mastered) ? state.mastered : []);
  for (const [id,attempt] of Object.entries(state?.attempts || {})) {
    if (!questionIds.has(id) || !mastered.has(id) || !(attempt?.correct > 0) || !validDay(attempt.lastRewardDay)) continue;
    const ids = byDay.get(attempt.lastRewardDay) || []; ids.push(id); byDay.set(attempt.lastRewardDay,ids);
  }
  const today = koreaDay();
  return {version:1,days:[...byDay].filter(([,ids])=>ids.length >= 3).map(([day])=>day).sort(),today:{day:today,questionIds:byDay.get(today) || []}};
}
export function normalizeCosmeticState(state, DATA) {
  if (!record(state)) return state;
  const draft = clone(state);
  // A partially missing versioned book is invalid, not a free wardrobe reset.
  if (draft.cosmeticVersion === undefined && draft.cosmetics === undefined && draft.cosmeticStudy === undefined) {
    draft.cosmeticVersion = COSMETIC_VERSION;
    draft.cosmetics = {owned:[],equipped:{outfit:null,accessory:null,pet:null}};
    draft.cosmeticStudy = existingStudy(draft,DATA);
  }
  return draft;
}
export function getCosmeticStudyProgress(state, DATA) {
  const book = state?.cosmeticStudy || existingStudy(state || {}, DATA);
  const mastered = Array.isArray(state?.mastered) ? state.mastered : [];
  const known = new Set(DATA?.questions?.map(q=>q.id) || mastered);
  const questions = new Set(mastered.filter(id=>known.has(id) && state?.attempts?.[id]?.correct > 0)).size;
  const today = koreaDay(), todayQuestions = book.today?.day === today ? book.today.questionIds?.length || 0 : 0;
  return {days:Array.isArray(book.days) ? new Set(book.days).size : 0,questions,todayQuestions,questionsPerDay:3,day:today};
}
export function recordCosmeticLearning(state, {questionId,day,rewardType} = {}, DATA) {
  if (!['first','review','exploration-first','exploration-review'].includes(rewardType) || !validDay(day) || !state.mastered?.includes(questionId) || !DATA?.questions?.some(q=>q.id === questionId)) return;
  const book = state.cosmeticStudy;
  if (!record(book)) return;
  if (book.today.day !== day) book.today = {day,questionIds:[]};
  if (!book.today.questionIds.includes(questionId)) book.today.questionIds.push(questionId);
  if (book.today.questionIds.length >= 3 && !book.days.includes(day)) { book.days.push(day); book.days.sort(); }
}
export function shopItemStatus(state, itemOrId, DATA) {
  // Always resolve the immutable catalog; client supplied cost/effects are ignored.
  const item = getCosmeticItem(typeof itemOrId === 'string' ? itemOrId : itemOrId?.id);
  const wardrobe = getCosmetics(state), study = getCosmeticStudyProgress(state,DATA);
  if (!item) return {owned:false,equipped:false,eraUnlocked:false,canBuy:false,canEquip:false,missingResources:[],study,requirements:null,reason:'상점 물품을 다시 선택해 주세요.'};
  const owned = wardrobe.owned.includes(item.id), equipped = wardrobe.equipped[item.slot] === item.id, eraUnlocked = Number.isInteger(state?.era) && item.era <= state.era;
  const missingResources = Object.entries(item.cost).filter(([key,value])=>(state.resources?.[key] || 0) < value).map(([resource,required])=>({resource,required,current:state.resources?.[resource] || 0,missing:required-(state.resources?.[resource] || 0)}));
  const studyReady = study.days >= item.requirements.days && study.questions >= item.requirements.questions;
  const reason = owned ? '이미 가지고 있어요.' : !eraUnlocked ? '아직 도착하지 않은 시대의 물품이에요.' : !studyReady ? `하루 서로 다른 3문항 이상 학습한 날 ${item.requirements.days}일 · 서로 다른 ${item.requirements.questions}문항을 익히면 구입할 수 있어요.` : missingResources.length ? '꾸미기에 쓸 재료를 조금 더 모아 주세요.' : '';
  return {owned,equipped,eraUnlocked,canBuy:!owned && eraUnlocked && studyReady && !missingResources.length,canEquip:owned && eraUnlocked,missingResources,study,requirements:item.requirements,reason};
}
export function validateCosmeticState(state, DATA) {
  const errors = [], check = (condition,message)=>{if(!condition)errors.push(message);};
  check(state?.cosmeticVersion === COSMETIC_VERSION,'꾸미기 상점 저장 버전이 올바르지 않습니다.');
  const value = state?.cosmetics;
  const owned = Array.isArray(value?.owned) ? value.owned : [];
  const mastered = new Set(Array.isArray(state?.mastered) ? state.mastered : []);
  check(record(value) && Array.isArray(value.owned) && value.owned.length <= COSMETIC_ITEMS.length && new Set(value.owned).size === value.owned.length,'꾸미기 보관함이 올바르지 않습니다.');
  if (Array.isArray(value?.owned)) for (const id of value.owned) { const item = getCosmeticItem(id); check(!!item && item.era <= state.era,'열린 시대의 상점 물품만 보관할 수 있어요.'); }
  check(record(value?.equipped) && Object.keys(value.equipped).length === 3,'꾸미기 착용 기록이 올바르지 않습니다.');
  if (record(value?.equipped)) for (const slot of COSMETIC_SLOTS) { const id = value.equipped[slot]; check(id === null || (owned.includes(id) && getCosmeticItem(id)?.slot === slot),'구입한 물품을 알맞은 자리에 착용해 주세요.'); }
  const book = state?.cosmeticStudy;
  check(record(book) && book.version === 1 && Array.isArray(book.days) && new Set(book.days).size === book.days.length && book.days.every(validDay),'꾸준한 학습일 기록이 올바르지 않습니다.');
  const ledger = book?.today;
  check(record(ledger) && validDay(ledger.day) && Array.isArray(ledger.questionIds) && new Set(ledger.questionIds).size === ledger.questionIds.length && ledger.questionIds.every(id=>mastered.has(id) && state.attempts?.[id]?.correct > 0 && (!DATA || DATA.questions?.some(q=>q.id === id))),'오늘의 꾸미기 학습 기록이 올바르지 않습니다.');
  return {ok:!errors.length,errors};
}
