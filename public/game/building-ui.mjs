import {gameIcon} from './game-icons.mjs';
import {avatarSVG,npcAvatarOptions} from './avatar-art.mjs';
import {avatarOptions} from './avatar-ui.mjs';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=value=>Math.max(0,Math.round(Number(value)||0)).toLocaleString('ko-KR');
// Presentation only: use the engine's quote without modifying costs or eligibility.
export function buildingPriceHTML(quote,nation,data){
  return '<div class="build-price-grid">'+Object.entries(quote?.cost||{}).filter(([,needed])=>needed>0).map(([key,needed])=>{
    const held=nation?.resources?.[key]||0,short=held<needed,name=data.resources[key]?.name||key;
    return '<div class="build-price-item'+(short?' is-short':'')+'">'+gameIcon(key,40)+'<div><small>'+esc(name)+'</small><strong>'+num(held)+' <span>/ '+num(needed)+'</span></strong><em>'+(short?num(needed-held)+'개 부족':'준비 완료')+'</em></div></div>';
  }).join('')+'</div>';
}
export function buildingDiscountHTML(quote){
  if(!(quote?.discountPercent>0))return '';
  const treasure=Number(quote.treasureDiscountPercent)||0,city=Number(quote.developmentDiscountPercent)||0,legacy=Number(quote.rebirthDiscountPercent)||0,total=Number(quote.discountPercent)||0;
  return '<div class="build-discount-note">'+gameIcon('treasure',28)+'<div><strong>재료 '+esc(total)+'% 절약 적용 중</strong><small>인물 '+esc(quote.characterDiscountPercent??Math.round((total-treasure-city-legacy)*10)/10)+'%'+(treasure?' + 전시 보물 '+esc(treasure)+'%':'')+(city?' + 도시 발전 '+esc(city)+'%':'')+(legacy?' + 건축 전통 '+esc(legacy)+'%':'')+' · 아래 필요량에 반영했어요.</small></div></div>';
}
export function buildingStaffHTML(nation,data){
  const character=data.characters.find(item=>item.id===nation.activeCharacterId),owned=nation.characters.find(item=>item.id===nation.activeCharacterId),isPlayer=nation.activeCharacterId==='avatar';
  const portrait=isPlayer?avatarSVG(avatarOptions(nation,data),80):character?avatarSVG(npcAvatarOptions(character,owned),80):gameIcon('build',64);
  return '<div class="build-staff-card"><div class="build-staff-portrait">'+portrait+'</div><div><small>함께 건설하는 인물</small><strong>'+esc(isPlayer?nation.nickname+' · 나의 탐험가':character?.name||'기본 건설단')+'</strong><p>'+(character?esc(character.title||'역사 속 인물'):isPlayer?'배움과 보물로 기른 능력을 사용해요.':'모든 능력이 3인 마을 건설단이에요.')+'</p></div></div>';
}
export function buildingSkillHTML(quote,building,data){
  if(!quote?.ok||!quote?.skills)return '<div class="build-skill-check"><span>발견한 건축물을 선택하면 건설 준비를 확인할 수 있어요.</span></div>';
  return '<div class="build-skill-check '+(quote.meetsRequirement?'is-ready':'is-short')+'"><strong>'+esc(data.skills[building.ability])+' 능력 '+esc(quote.skills[building.ability])+' / 필요 '+esc(quote.required)+'</strong><span>'+(quote.meetsRequirement?'✓ 능력 충족':'인물을 바꾸면 더 높은 능력을 쓸 수 있어요.')+'</span></div>';
}
