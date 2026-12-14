/** Versioned, one-time surprises. Never show this catalogue before discovery.
 * This is a shipped game rule, not a secrecy or anti-cheat boundary: the server
 * must verify the current saved buildings again when a reward is requested.
 * Values are the v9 level-1 catalogue's raw prices, before discounts. Material
 * gifts are floor(raw total * .6), plus two recruitments and one excavation.
 * Keep earned IDs/rewards stable; change future rules with a new version.
 */
export const HIDDEN_MISSION_VERSION=1;
export const HIDDEN_MISSION_REFUND_RATE=.6;
const freeze=value=>{
  if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}
  return value;
};
export const HIDDEN_MISSIONS=freeze([
  {id:'hidden-v1-ancient-village',era:0,name:'농사와 청동으로 세운 마을',
    story:'집과 밭, 공동체의 기억과 청동 기술이 한 마을에 모였어요.',
    buildingIds:['hut','farm','dolmen','bronze'],
    baseCost:{wood:87,grain:64},materialGift:{wood:52,grain:38}},
  {id:'hidden-v1-star-city',era:1,name:'별을 읽고 함께 지키는 도시',
    story:'집과 우물로 생활을 돌보고, 별을 살피고 성문으로 마을을 지켜요.',
    buildingIds:['tile-house','well','observatory','fort'],
    baseCost:{wood:76,stone:82},materialGift:{wood:45,stone:49}},
  {id:'hidden-v1-sea-neighbours',era:2,name:'바닷길로 만난 이웃',
    story:'시장과 항구, 다리와 탑이 어우러져 사람과 문화가 오가는 곳이 되었어요.',
    buildingIds:['market','harbor','dabotap','bridge'],
    baseCost:{wood:79,metal:53,stone:34},materialGift:{wood:47,metal:31,stone:20}},
  {id:'hidden-v1-jade-city',era:3,name:'장인과 학자가 쉬는 비취 도시',
    story:'청자를 굽는 장인, 배우는 사람, 아름다움을 즐기는 이웃이 함께해요.',
    buildingIds:['kiln','celadon-garden','pavilion','academy'],
    baseCost:{wood:80,celadon:69,stone:12},materialGift:{wood:48,celadon:41,stone:7}},
  {id:'hidden-v1-goryeo-living',era:4,name:'지식과 생활을 지킨 고려',
    story:'책에 지식을 남기고 목화로 생활을 돌보며 어려운 시기를 함께 견뎌요.',
    buildingIds:['printshop','tripitaka','cotton','goryeo-gate'],
    baseCost:{wood:62,coin:66,metal:8,grain:18,stone:32},materialGift:{wood:37,coin:39,metal:4,grain:10,stone:19}},
  {id:'hidden-v1-letter-science',era:5,name:'백성을 위한 글과 과학',
    story:'배움과 글, 관측 기술과 나라의 운영이 사람들의 삶에 도움이 돼요.',
    buildingIds:['seodang','hangul','palace','rain-gauge'],
    baseCost:{wood:99,paper:82,stone:25,metal:20},materialGift:{wood:59,paper:49,stone:15,metal:12}},
  {id:'hidden-v1-practical-city',era:6,name:'생활을 바꾼 실학 도시',
    story:'시장과 그림, 책과 성곽에 사람들의 실제 생활을 바꾸려는 생각이 담겼어요.',
    buildingIds:['jangteo','hwaseong','art-studio','silhak'],
    baseCost:{wood:72,paper:90,stone:35},materialGift:{wood:43,paper:54,stone:21}},
  {id:'hidden-v1-shared-future',era:7,name:'기억을 품고 함께 여는 미래',
    story:'지난 노력을 기억하며 학교와 도서관, 깨끗한 에너지로 내일을 함께 준비해요.',
    buildingIds:['modern-school','independence','public-library','green-energy'],
    baseCost:{wood:52,energy:83,stone:30,metal:20},materialGift:{wood:31,energy:49,stone:18,metal:12}},
].map(mission=>({...mission,version:1,reward:{...mission.materialGift,summon:6,excavation:3}})));

export const HIDDEN_MISSION_IDS=Object.freeze(HIDDEN_MISSIONS.map(mission=>mission.id));
