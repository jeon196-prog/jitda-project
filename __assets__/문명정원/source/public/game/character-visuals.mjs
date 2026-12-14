/** Original illustration directions, not historical portrait reconstructions.
 * Only render these after the caller has established that a person is owned.
 * Colours and symbols describe historical roles; they do not grant abilities.
 */
const directions = {
  jun:['#768955','#dab471','grain'], wiman:['#96694a','#e8c381','route'],
  ugeo:['#677b88','#c8ac6b','fortress'], dangun:['#eee3bd','#b78539','sun'],
  seong:['#5e917c','#dfbf69','lotus'], seondeok:['#9a6e9c','#f3cd79','stars'],
  jinheung:['#8a5b48','#e2be64','mountain'], gwanggaeto:['#446b78','#e9b750','wings'],
  choichiwon:['#8e9b76','#dfcc9a','writing'], jangbogo:['#477e91','#edbf76','anchor'],
  daejoyeong:['#687e5c','#d0b87a','mountain'], munmu:['#598f8d','#e5c566','wave'],
  seohee:['#9b795f','#e5cc9d','accord'], gwangjong:['#836597','#e0be6a','scales'],
  ganggamchan:['#5e6d82','#e3c073','shield'], wanggeon:['#8e5160','#ecc66d','accord'],
  ilyeon:['#b98c64','#ead8a8','writing'], munikjeom:['#728e77','#eee2be','cotton'],
  choimuseon:['#6d7787','#e7b366','flame'], gongmin:['#58858b','#e2bd71','brush'],
  saimdang:['#b87888','#eddc9a','flower'], jangyeongsil:['#6d899b','#e5c16a','orbit'],
  yisunshin:['#3d697e','#e1ac55','anchor'], sejong:['#b75c52','#f0ce73','letters'],
  kimhongdo:['#b49365','#ebe0b6','brush'], jeongyakyong:['#64897d','#e5d4a1','compass'],
  heojun:['#799c83','#e6dca7','leaf'], jeongjo:['#a35368','#edca77','fortress'],
  ahnchangho:['#697c6c','#dfbc6d','seed'], yundongju:['#5a718b','#ded3ac','moon'],
  yugwansun:['#f0e8cd','#425f74','flag'], kimgu:['#5e6474','#edca71','peace'],
  'cit-garam':['#87995a','#dfbd6f','grain'], 'cit-heukson':['#b38365','#e4c194','vessel'],
  'cit-soldol':['#6c8b68','#e9b96c','tree'], 'cit-bau':['#8d9690','#d8c39e','stone'],
  'cit-mulgyeol':['#5e9b9f','#e7d2a0','fish'], 'cit-deulsaem':['#a58b62','#e7d391','route'],
  'cit-silbi':['#ad7e9a','#eed2a5','thread'], 'cit-deundol':['#9b7658','#e5c085','basket'],
  'cit-buldol':['#9c6654','#f1bf6d','flame'], 'cit-goun':['#b89c57','#f3df9a','seed'],
  'cit-neoreun':['#798caa','#ebcc87','scales'], 'cit-maru':['#9a7f58','#e9cf96','house'],
  'cit-yeonhwa':['#a47f70','#d9bc84','roof'], 'cit-neoul':['#588d9a','#edce8c','wave'],
  'cit-bichwi':['#68a08e','#e0d9a3','vessel'], 'cit-hangil':['#8d91a0','#e9d3a2','compass'],
};
export const CHARACTER_VISUALS = Object.freeze(Object.fromEntries(Object.entries(directions).map(([id,[cloth,trim,symbol]])=>[id,Object.freeze({cloth,trim,symbol})])));
export const CHARACTER_RARITY_VISUALS = Object.freeze({
  common:Object.freeze({label:'일반',scale:.55,ink:'#4b6256',paper:'#fffdf0',edge:'#d7ddbf'}),
  rare:Object.freeze({label:'희귀',scale:.59,ink:'#245f7b',paper:'#e8f7fa',edge:'#75a7ba'}),
  epic:Object.freeze({label:'영웅',scale:.64,ink:'#62437b',paper:'#f1e8fb',edge:'#a586bd'}),
  legendary:Object.freeze({label:'전설',scale:.76,ink:'#593810',paper:'#fff0b7',edge:'#ad792e'}),
});
export function characterVisual(character) {
  return Object.hasOwn(CHARACTER_VISUALS,character?.id)?CHARACTER_VISUALS[character.id]:null;
}
export function characterRarityVisual(character) {
  const rarity=Object.hasOwn(CHARACTER_RARITY_VISUALS,character?.rarity)?character.rarity:'common';
  return {rarity,...CHARACTER_RARITY_VISUALS[rarity]};
}

/** Small, outline-only badges remain legible on cloth and the legendary aura. */
export function characterSymbol(symbol) {
  const marks={
    grain:'M0 7V-7m0 4-5-3m5 6 5-3m-5 6-5-3m5 6 5-3',
    route:'M-7 5q12 4 9-3T7-6M-7 5l1-4m-1 4 4-1',
    fortress:'M-7 6V-4h3v-3h3v3h3v-3h3v3h3V6ZM-1 6V1h3v5',
    sun:'M0-8v2m0 12v2M-8 0h2m12 0h2M-6-6l2 2m8 8 2 2M6-6 4-4m-8 8-2 2M-3-3h6v6h-6Z',
    lotus:'M0 6q-8-5-5-10l5 3 5-3q3 5-5 10Zm0 0Q-12 7-8 0m8 6Q12 7 8 0M0 6V-7',
    stars:'M0-8 2-3l5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1ZM8-8v4m-2-2h4',
    mountain:'M-8 6 0-7 8 6ZM-3-2 0 0l3-2',
    wings:'M0 7V-4M0 1Q-7 1-8-7l8 6 8-6q-1 8-8 8M-5 4 0 7 5 4',
    writing:'M-6-6h12V7H-6ZM-3-3h6m-6 3h6m-6 3h4',
    anchor:'M0-5V7m-7-5q0 6 7 5 7 1 7-5M-7 2l-1 3m1-3 3 1M7 2l1 3M7 2 4 3M-3-3h6M-1-7h2v2h-2Z',
    wave:'M-8-3q4-5 8 0t8 0M-8 3q4-5 8 0t8 0',
    accord:'M-8 0-3-4 0-2 3-4 8 0 3 6 0 4-3 6ZM-3 1 0-2 5 3',
    scales:'M0-7V7m-5 0h10M-7-4H7M-5-4-8 2h6ZM5-4 2 2h6Z',
    shield:'M0-7 7-4V1Q6 6 0 8-6 6-7 1v-5ZM-3 0l2 3 5-6',
    cotton:'M0 7V0m0 3 5-2M-4-5q-3-4 1-5 3-1 4 2 4-2 6 2 2 4-3 6-6 2-8-2-2-2 0-3Z',
    flame:'M0 8Q-10 5-5-3l3 3q-1-6 4-9-1 6 4 8 5 7-6 9Zm0 0q-4-3 0-7 5 4 0 7',
    brush:'M-5 7 3-5 6-3-2 9ZM3-5q-1-6 5-6l-2 8',
    flower:'M0-3q-7-8-8-1 0 4 5 4-8 5-2 8 4 1 5-4 3 8 7 2 1-4-4-5 8-3 2-7-4-1-5 3ZM-1-1h2v2h-2Z',
    orbit:'M-8 0H8M0-8V8M-6-6 6 6M-5 5 5-5M-7-3Q0-11 7-3 10 6 0 7-10 6-7-3Z',
    letters:'M-7-5h7v10M-7 1h7M4-7V7m0-8h4',
    compass:'M0-8 7 6 0 3-7 6ZM0-8V3M-5 7H5',
    leaf:'M-7 7 6-6M-5 4q-9-9 10-12Q10 7-5 4M-2 0l-3-2m5-1 2 3',
    seed:'M0 8V-2M0 2Q-10 1-7-5 0-5 0 2Zm0-4Q8-9 9-3 9 2 0 2',
    moon:'M5-8Q-4-7-3 1q0 6 8 7Q-8 11-8 0q0-9 13-8ZM7-4v4M5-2h4',
    flag:'M-6 8V-7H8L4-2l4 5H-6',
    peace:'M0 0q-9-8-9-2 0 5 9 10 9-5 9-10 0-6-9 2ZM-4-1l4 4 4-4',
    vessel:'M-3-7h6v5q6 3 5 8H-8q-1-5 5-8ZM-5 2H5',
    tree:'M0 8V1M0-8-5-1h2l-5 5H8L3-1h2Z',
    stone:'M-8 5-6-3 1-7 7-2 8 5 0 8ZM-6-3 0 1 7-2M0 1V8',
    fish:'M-8 0Q-1-9 5-2l4-3v10L5 2q-6 7-13-2ZM-4-1h.1',
    thread:'M-7-7H7m-14 14H7M-5-6H5V6H-5Zm0 3H5M-5 0H5m-10 3H5',
    basket:'M-7-3H7L5 7H-5ZM-4-3q0-9 8 0M-3-1V5m6-6V5',
    house:'M-8-1 0-8 8-1M-6-2v9H6V-2M-2 7V1H2v6',
    roof:'M-9 0-6-2h1l5-6 5 6h1l3 2ZM-7 4H7m-12-4v7m10-7v7',
  };
  return `<path d="${Object.hasOwn(marks,symbol)?marks[symbol]:marks.sun}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
}
