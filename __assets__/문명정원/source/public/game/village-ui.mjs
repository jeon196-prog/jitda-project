import {avatarSVG,npcAvatarOptions} from './avatar-art.mjs';
import {getVillageIdentity,getVillageThemes} from './village-identity.mjs';
import {getHiddenMissionStatus} from './hidden-missions.mjs';
import {gameIcon} from './game-icons.mjs';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(text,action,attributes='',className='')=>`<button type="button" class="btn ${className}" data-action="${action}" ${attributes}>${text}</button>`;
const reward=(data,bag)=>Object.entries(bag||{}).filter(([,n])=>n>0).map(([key,n])=>`<span class="growth-resource">${gameIcon(key,22)}<span>${esc(data.resources[key]?.name||key)}</span><b>+${n}</b></span>`).join('');

export function villageResidentsHTML({data,nation}){
  if(!nation)return '';
  const selected=new Set(nation.villageCharacterIds||[]),characters=(nation.characters||[]).map(owned=>({owned,character:data.characters.find(c=>c.id===owned.id)})).filter(x=>x.character);
  return `<div class="resident-selection-summary"><div><strong>산책 ${selected.size} / 6명</strong><p>함께 걷게 하고 싶은 인물만 골라요.<br>마을 담당의 능력 선택과는 별개예요.</p></div>${button('인물은 모두 쉬게 하기','residents-clear','','quiet small')}</div><div class="village-resident-grid">${characters.map(({owned,character:c})=>`<button type="button" class="village-resident-option ${selected.has(c.id)?'is-selected':''}" data-action="resident-toggle" data-id="${esc(c.id)}" aria-pressed="${selected.has(c.id)}" aria-label="${esc(c.name)} ${selected.has(c.id)?'산책에서 빼기':'마을에 꺼내기'}"><span class="resident-check">${selected.has(c.id)?'✓':'＋'}</span>${avatarSVG(npcAvatarOptions(c,owned),80)}<strong>${esc(c.name)}</strong><small>${data.rarities[c.rarity].name} · ${selected.has(c.id)?'마을에서 산책 중':'보관 중'}</small></button>`).join('')}</div>${characters.length?'':'<div class="empty-box">새 인물을 만나면 마을 산책에 초대할 수 있어요.</div>'}<div class="info-note">인물을 보관해도 사라지지 않아요. 내 탐험가는 계속 마을에 있고, 움직임은 소리·산책 설정에서 잠시 멈출 수 있어요.</div><div class="btn-row">${button('이 인물들과 산책할게요','close','','primary')}</div>`;
}

export function villageManagementHTML({data,nation,readOnly=false}){
  if(!nation)return '';
  const identity=getVillageIdentity(nation,data),themes=getVillageThemes(nation,data),count=nation.villageCharacterIds?.length||0;
  return `<section class="village-personality-section"><div class="growth-subheading"><div><span class="eyebrow">친구의 마을과 다른, 나만의 풍경</span><h2>우리 마을의 분위기</h2></div><span class="badge gold">${esc(identity.name)}</span></div><p>상징 건물을 세우면 주변의 길·장식·빛깔도 어울리는 모습으로 바뀌어요. 이미 만든 풍경 중에서 내 마을에 어울리는 것을 골라요.</p><div class="village-theme-grid">${themes.map(theme=>{const scene=getVillageIdentity({...nation,villageThemeId:theme.id},data);return `<button type="button" class="village-theme-option ${theme.selected?'is-active':''}" data-action="village-theme" data-theme-id="${esc(theme.id)}" aria-pressed="${theme.selected}" ${readOnly?'disabled':''}><span class="village-theme-preview" style="--theme-a:${scene.palette.grass};--theme-b:${scene.palette.water}" aria-hidden="true"></span><strong>${theme.selected?'✓ ':''}${esc(theme.name)}</strong><small>${esc(theme.description)}</small>${theme.id==='auto'?`<small>지금은 ${esc(scene.name)}</small>`:''}</button>`;}).join('')}</div>${readOnly?'':`<div class="resident-selection-summary"><div><strong>마을에서 산책하는 인물 ${count}명</strong><p>원하는 인물만 꺼내 놓아 차분한 마을을 만들어요.</p></div>${button('산책 인물 고르기','residents','','soft')}</div>`}</section>`;
}

export function hiddenAchievementsHTML({data,nation,readOnly=false}){
  const entries=getHiddenMissionStatus(nation,data);
  if(!entries.length)return '';
  return entries.map(m=>`<article class="hidden-achievement"><span class="eyebrow">${m.claimed?'기록에 남은 뜻밖의 성취':'마을이 들려준 뜻밖의 이야기'}</span><h3>✦ ${esc(m.name)}</h3><p>${esc(m.story)}</p><div class="hidden-achievement-buildings">${m.buildings.map(b=>`<span>${b.owned?'✓':'◇'} ${esc(b.name)}</span>`).join('')}</div><div class="growth-resource-list">${reward(data,m.reward)}</div>${m.claimed?'<strong>✓ 기념 보상을 받았어요</strong>':readOnly?'':m.canClaim?button('깜짝 달성 보상 받기','hidden-mission-claim',`data-mission-id="${esc(m.id)}"`,'primary'):'<p>발견한 이야기는 남아 있어요. 위 건물들이 마을에 모두 모이면 보상을 받을 수 있어요.</p>'}</article>`).join('');
}

export function hiddenDiscoveryHTML({data,mission}){
  return `<div class="hidden-reveal"><div class="hidden-reveal-seal" aria-hidden="true">✦</div><span class="eyebrow">멋지게 꾸민 마을이 새로운 이야기를 열었어요</span><h3>${esc(mission.name)}</h3><p>${esc(mission.story)}</p><div class="hidden-achievement-buildings">${mission.buildings.map(b=>`<span>✓ ${esc(b.name)}</span>`).join('')}</div><p>이 건물들이 지금 마을에 모두 모여 있어요!</p><div class="growth-resource-list">${reward(data,mission.reward)}</div><div class="btn-row">${button('깜짝 달성 보상 받기','hidden-mission-claim',`data-mission-id="${esc(mission.id)}"`,'primary')}${button('마을을 더 둘러볼게요','close','','quiet')}</div></div>`;
}
