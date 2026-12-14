import {getTreasureEffect, getTreasureBonuses, getTreasureEffectCaps, TREASURE_EFFECT_CAPS} from './treasure-effects.mjs';
import {getAvatarProfile} from './civ-engine.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const skillNames = {build:'건축', farm:'농업', trade:'상업', culture:'문화', research:'연구'};
const skillName = (data, skill) => data?.skills?.[skill] || skillNames[skill] || '건축';
const displayAmount = (effect,nation) => {const caps=getTreasureEffectCaps(nation??effect.ownerEra??0);const field={construction:'buildDiscountPercent',culture:'cultureDiscountPercent',harvest:'grainBonus',learning:'currencyBonus',trade:'merchantBonus'}[effect.display.kind];return Math.min(effect.display.amount,caps[field]??effect.display.amount);};

/** Child-readable labels describe the single item's usable effect after caps. */
export function treasureDisplayEffectText(item,nation) {
  const effect = getTreasureEffect(item,nation), amount = displayAmount(effect,nation);
  if (!amount) return `문화 점수 +${effect.display.culture}`;
  return ({
    construction: `건축 건물 비용 ${amount}% 절약`,
    culture: `문화 건물 비용 ${amount}% 절약`,
    harvest: `정답 보상에 곡식 +${amount}`,
    learning: `정답 보상에 시대 재료 +${amount}`,
    trade: `상인에게 받는 재료 +${amount}`
  })[effect.display.kind];
}

function activity(item, nation, data) {
  if (!nation) return {equipped:false, exhibited:false, available:false};
  const bonuses = getTreasureBonuses(nation, data);
  return {
    equipped: bonuses.equipped.some(entry => entry.treasure.id === item.id),
    exhibited: bonuses.exhibited.some(entry => entry.treasure.id === item.id),
    available: item.era <= nation.era && (nation.treasures || []).some(owned => owned.id === item.id)
  };
}

export function treasureEffectLinesHTML({data, item, nation, readOnly = false, displayOnly = false, equipmentOnly = false}) {
  if(!nation?.treasures?.some(owned=>owned.id===item?.id))return '';
  const effect = getTreasureEffect(item,nation);
  const active = activity(item, nation, data);
  const equipment = !displayOnly && effect.equip
    ? `<span class="treasure-effect-line effect-wear ${active.equipped ? 'is-active' : ''}"><span class="effect-label">착용</span><strong>${esc(skillName(data, effect.equip.skill))} +${effect.equip.amount}</strong>${active.equipped ? '<small>착용 중</small>' : ''}</span>` : '';
  const display = !equipmentOnly
    ? `<span class="treasure-effect-line effect-display ${active.exhibited ? 'is-active' : ''}"><span class="effect-label">전시</span><strong>${esc(treasureDisplayEffectText(item,nation))}</strong>${active.exhibited ? '<small>전시 중</small>' : ''}</span>${effect.display.amount ? `<span class="treasure-effect-culture">문화 점수 +${effect.display.culture}</span>` : ''}` : '';
  return `<span class="treasure-effect-lines" aria-label="${esc(item.name)}의 게임 능력">${equipment}${display}</span>`;
}

const displayExplanation = effect => ({
  construction: '건축 능력을 쓰는 건물을 짓거나 강화할 때 재료를 아껴요.',
  culture: '문화 능력을 쓰는 건물을 짓거나 강화할 때 재료를 아껴요.',
  harvest: '처음 맞힌 문제나 다음 날 복습으로 정답 보상을 받을 때 곡식을 더 받아요.',
  learning: '정답 보상을 받을 때 푼 문제의 시대에 해당하는 재료를 더 받아요.',
  trade: '마을 상인과 교환할 때 받는 재료가 늘어요. 친구와의 선물·교역에는 붙지 않아요.'
})[effect.display.kind] || '';

function ruleDetailsHTML({item, effect, nation} = {}) {
  const caps=getTreasureEffectCaps(nation??effect?.ownerEra??0);
  const exceeds = effect && effect.display.amount > displayAmount(effect,nation);
  return `<details class="treasure-power-rules"><summary>능력 수치와 함께 쓰는 방법</summary><div>
    ${item && effect ? `<p>이 보물의 강도는 <strong>희귀도 ${effect.rarityPower} + 유물 시대 ${effect.eraPower} + 나라 성장 ${effect.growthPower||0} = ${effect.power}</strong>예요. 희귀도는 일반 1·희귀 2·영웅 3·전설 4이며, 유물의 시대와 나라가 성장한 시대를 함께 반영해요. 예전 보물도 나라와 함께 강해져요.</p>` : '<p>희귀도와 보물이 속한 시대에 따라 기본 능력이 달라져요. 예전 시대의 보물도 계속 사용할 수 있어요.</p>'}
    ${exceeds ? `<p>이 보물의 전시 기본 수치는 ${effect.display.amount}${['construction','culture'].includes(effect.display.kind) ? '%' : '개'}예요. 화면에는 합산 한도에 맞춘 ${displayAmount(effect,nation)}${['construction','culture'].includes(effect.display.kind) ? '%' : '개'}를 표시해요.</p>` : ''}
    <p><strong>착용은 내 탐험가에게</strong> 적용돼요. 최종 능력은 각 ${TREASURE_EFFECT_CAPS.skill}까지이며, 내가 건설을 맡을 때 쓰여요. 역사 인물의 능력은 바뀌지 않아요.</p>
    <p><strong>전시 효과는 세 점을 합쳐</strong> 적용해요. 분야별 비용 절약은 최대 ${caps.buildDiscountPercent}%, 인물 할인까지 합친 총 할인은 ${TREASURE_EFFECT_CAPS.totalDiscountPercent}%예요. 정답 추가 재료는 종류마다 최대 ${caps.grainBonus}개, 상인 추가 재료는 최대 ${caps.merchantBonus}개예요.</p>
    <p>같은 보물을 착용하고 전시하면 두 역할을 함께 해요. 보관만 하는 보물에는 효과가 없고, 바꿔 끼우면 새 조합으로 계산해요.</p>
    <p>오답이나 오늘 이미 보상을 받은 문제에는 추가 보상이 없어요. 경험치·인재 두루마리·탐사 도장은 늘리지 않아요.</p>
  </div></details>`;
}

export function treasureEffectDetailHTML({data, item, nation, readOnly = false}) {
  if(!nation?.treasures?.some(owned=>owned.id===item?.id))return '';
  const effect = getTreasureEffect(item,nation), active = activity(item, nation, data);
  const dormant = !active.available ? (readOnly ? '능력 미리 보기' : '발견하면 사용할 수 있어요') : '사용하면 켜져요';
  const equipment = effect.equip ? `<article class="treasure-power-card power-wear ${active.equipped ? 'is-active' : ''}">
    <div class="power-card-heading"><span>착용 효과</span><small>${active.equipped ? '착용 중' : dormant}</small></div>
    <strong>${esc(skillName(data, effect.equip.skill))} <b>+${effect.equip.amount}</b></strong>
    <p>${readOnly ? '이 나라 탐험가' : '내 탐험가'}의 장비 능력이에요. 최종 능력은 최대 ${TREASURE_EFFECT_CAPS.skill}이며, 탐험가가 건설 담당일 때 사용해요.</p>
  </article>` : '';
  return `<section class="treasure-power-detail" aria-label="보물의 게임 능력">
    <div class="treasure-power-heading"><h3>이 보물은 이런 힘을 보태요</h3><span class="power-level">능력 강도 <b>${effect.power}</b></span></div>
    <div class="treasure-power-formula"><span>희귀도 <b>+${effect.rarityPower}</b></span><i>＋</i><span>시대 <b>+${effect.eraPower}</b></span><i>＋</i><span>나라 성장 <b>+${effect.growthPower||0}</b></span><i>→</i><strong>강도 ${effect.power}</strong></div>
    <div class="treasure-power-cards ${effect.equip ? '' : 'display-alone'}">${equipment}<article class="treasure-power-card power-display ${active.exhibited ? 'is-active' : ''}">
      <div class="power-card-heading"><span>전시 효과</span><small>${active.exhibited ? '전시 중' : dormant}</small></div>
      <strong>${esc(treasureDisplayEffectText(item,nation))}</strong>
      <p>${esc(displayExplanation(effect))}</p>
      <span class="power-culture">문화 점수 <b>+${effect.display.culture}</b> · 꾸미기 점수에 포함</span>
    </article></div>
    <p class="treasure-power-connection">${esc(effect.connection || '보물의 특징에서 착안한 게임 능력이에요.')} <span>능력과 희귀도는 게임 설정이에요.</span></p>
    ${ruleDetailsHTML({item, effect, nation})}
  </section>`;
}

export function treasureBonusSummaryHTML({data, nation, readOnly = false, compact = false}) {
  if (!nation) return '';
  const b = getTreasureBonuses(nation, data);
  const profile = getAvatarProfile(nation, data);
  const skills = Object.entries(profile.effectiveEquipmentSkills || b.equipmentSkills).filter(([,value]) => value > 0);
  const bonuses = [
    b.buildDiscountPercent ? ['건축 건물 비용', `${b.buildDiscountPercent}% 절약`, 'construction'] : null,
    b.cultureDiscountPercent ? ['문화 건물 비용', `${b.cultureDiscountPercent}% 절약`, 'culture'] : null,
    b.grainBonus ? ['정답 보상의 곡식', `+${b.grainBonus}`, 'harvest'] : null,
    b.currencyBonus ? ['정답 보상의 시대 재료', `+${b.currencyBonus}`, 'learning'] : null,
    b.merchantBonus ? ['상인에게 받는 재료', `+${b.merchantBonus}`, 'trade'] : null
  ].filter(Boolean);
  return `<section class="treasure-bonus-summary ${compact ? 'is-compact' : ''}" aria-label="현재 보물 효과">
    <div class="treasure-bonus-heading"><div><span class="eyebrow">보물이 보태는 힘</span><h3>${readOnly ? '이 나라의 보물 효과' : '현재 보물 효과'}</h3></div><span class="treasure-bonus-count">착용 ${b.equipped.length}/2 · 전시 ${b.exhibited.length}/3</span></div>
    <div class="treasure-bonus-sections"><div class="treasure-bonus-equipment"><h4>${readOnly ? '이 나라 탐험가' : '내 탐험가'}의 착용 능력</h4>
      ${skills.length ? `<div class="treasure-bonus-chips">${skills.map(([skill,value]) => `<span><small>${esc(skillName(data, skill))}</small><strong>+${value}</strong></span>`).join('')}</div><p>${nation.activeCharacterId === 'avatar' ? '탐험가가 건설을 맡아 장비 능력을 사용 중이에요.' : '탐험가가 건설 담당일 때 사용할 수 있어요.'} 위 숫자는 최종 능력 10 한도를 반영한 실제 증가량이에요.</p>` : '<p>손이나 머리에 보물을 착용하면 능력이 생겨요.</p>'}
    </div><div class="treasure-bonus-display"><h4>${readOnly ? '이 마을' : '우리 마을'}의 전시 효과</h4>
      ${bonuses.length || b.exhibitCulture ? `<div class="treasure-bonus-chips">${bonuses.map(([label,value,kind]) => `<span data-bonus="${kind}"><small>${label}</small><strong>${value}</strong></span>`).join('')}${b.exhibitCulture ? `<span data-bonus="exhibit-culture"><small>문화 점수</small><strong>+${b.exhibitCulture}</strong></span>` : ''}</div><p>지금 전시한 보물의 합계예요. 전시대를 바꾸면 함께 바뀌어요.</p>` : '<p>마을 전시대에 보물을 올리면 효과가 생겨요.</p>'}
    </div></div>
    ${!compact ? `${b.grainBonus || b.currencyBonus ? `<p class="treasure-bonus-footnote">정답 추가 재료는 보상을 받을 때만 더해요. 곡식과 시대 재료가 같으면 합쳐서 최대 ${getTreasureEffectCaps(nation).grainBonus}개예요.</p>` : ''}${ruleDetailsHTML({nation})}` : ''}
  </section>`;
}
