/**
 * Original game illustrations, with their visual references kept separate from
 * the game's historical biographies. No photograph is redistributed here.
 * Crops use a normalised 1000 × 1500 canvas and affect presentation only.
 */
import {CHARACTER_ILLUSTRATIONS} from './character-illustrations.mjs';
const freeze=value=>{
  if(value&&typeof value==='object'){
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export const HISTORICAL_PORTRAITS=freeze({
  ...CHARACTER_ILLUSTRATIONS,
  kimgu:{
    asset:'/game/assets/characters/kimgu-likeness-v1.png',
    referenceType:'photograph',
    referenceLabel:'남아 있는 사진 참고',
    illustrationNote:'김구의 남아 있는 사진을 참고해 새로 그린 게임 인물화예요. 원본 사진이나 실제 얼굴을 그대로 재현한 그림은 아니에요.',
    sources:[{title:'백범김구기념관 · 백범의 생애',url:'https://www.kimkoomuseum.org/_jpn/sub/sub02_01.asp'}],
    portraitCrop:{x:325,y:10,width:350,height:420},
    bodyBox:{x:-32,y:-96,width:64,height:96},
  },
  sejong:{
    asset:'/game/assets/characters/sejong-likeness-v1.png',
    referenceType:'later-portrait',
    referenceYear:1973,
    referenceLabel:'후대 표준영정 참고 · 1973년',
    illustrationNote:'세종은 1973년에 제작된 후대 표준영정을 참고해 새로 그린 게임 인물화예요. 생전에 남긴 사진이나 초상으로 확인된 얼굴은 아니에요.',
    sources:[
      {title:'한국공예·디자인문화진흥원 전통문화포털 · 세종대왕 표준영정',url:'https://www.kculture.or.kr/brd/board/275/L/menu/474?bbIdx=8496&brdType=R'},
      {title:'한국학중앙연구원 · 세종대왕 표준영정',url:'https://dh.aks.ac.kr/Encyves/wiki/index.php/세종대왕_표준영정'},
    ],
    portraitCrop:{x:325,y:10,width:350,height:420},
    bodyBox:{x:-32,y:-96,width:64,height:96},
  },
});

/** An allowlist keeps image URLs out of character/save payloads. */
export function historicalPortraitInfo(character){
  return Object.hasOwn(HISTORICAL_PORTRAITS,character?.id)?HISTORICAL_PORTRAITS[character.id]:null;
}

export function historicalIllustrationNote(character){
  return historicalPortraitInfo(character)?.illustrationNote||'시대의 생활과 역사적 특징을 참고한 창작 그림이에요.';
}

/** Same transparent full-body asset; the nested SVG magnifies its face and chest. */
export function historicalPortraitCrop(character){
  const info=historicalPortraitInfo(character);
  if(!info)return '';
  const {x,y,width,height}=info.portraitCrop;
  return `<g class="historical-character-portrait" data-character-id="${esc(character.id)}" data-reference-type="${info.referenceType}"><svg x="-38" y="-90" width="76" height="91.2" style="width:76px;height:91.2px;overflow:hidden" viewBox="${x} ${y} ${width} ${height}" preserveAspectRatio="xMidYMid slice" overflow="hidden" aria-hidden="true"><image href="${info.asset}" x="0" y="0" width="1000" height="1500" preserveAspectRatio="xMidYMid meet"/></svg></g>`;
}

/** The base of the image stays at the pre-existing village feet anchor (0,0). */
export function historicalBodyGlyph(character){
  const info=historicalPortraitInfo(character);
  if(!info)return '';
  const {x,y,width,height}=info.bodyBox;
  return `<g class="historical-character-body" data-character-id="${esc(character.id)}" data-reference-type="${info.referenceType}"><image href="${info.asset}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"/></g>`;
}
