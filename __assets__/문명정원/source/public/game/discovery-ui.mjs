import {avatarSVG,npcAvatarOptions} from './avatar-art.mjs';
import {getCharacterSkills} from './civ-engine.mjs';
import {getCharacterEffect} from './character-effects.mjs';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(text,action,attributes='',className='')=>`<button type="button" class="btn ${className}" data-action="${action}" ${attributes}>${text}</button>`;
const own=(nation,id)=>(nation?.characters||[]).find(c=>c.id===id);
const eraName=(data,id)=>data.eras.find(e=>e.id===id)?.name||'';

export function discoveryCounts(nation,data){
  return data.eras.map(era=>{
    const people=data.characters.filter(c=>c.era===era.id),treasures=data.treasures.filter(t=>t.era===era.id);
    const charactersFound=people.filter(c=>own(nation,c.id)).length;
    const treasuresFound=treasures.filter(t=>nation?.treasures?.some(o=>o.id===t.id)).length;
    return {era:era.id,name:era.name,charactersFound,charactersTotal:people.length,charactersMissing:people.length-charactersFound,treasuresFound,treasuresTotal:treasures.length,treasuresMissing:treasures.length-treasuresFound};
  });
}

export function discoverySummaryHTML({data,nation,kind='characters'}){
  return `<div class="discovery-era-grid" aria-label="시대별 발견 현황">${discoveryCounts(nation,data).map(c=>{
    const current=c.era===nation?.era,past=c.era<(nation?.era??0),found=kind==='characters'?c.charactersFound:c.treasuresFound,total=kind==='characters'?c.charactersTotal:c.treasuresTotal,missing=total-found;
    return `<article class="discovery-era ${current?'is-current':''}"><span>${current?'지금 탐험 중':past?'지나온 시대':'앞으로 만날 시대'}</span><strong>${esc(c.name)}</strong><div><b>${found}</b> / ${total} ${kind==='characters'?'명':'점'}</div><small>${missing?`미발견 ${missing}${kind==='characters'?'명':'점'}`:'모두 발견했어요'}</small>${past&&missing?'<em>이 시대 뽑기는 끝났어요</em>':''}</article>`;
  }).join('')}</div>`;
}

export function characterCardHTML({data,nation,id}){
  const c=data.characters.find(c=>c.id===id),owned=own(nation,id);
  if(!c||!owned)return '';
  const r=data.rarities[c.rarity],skills=getCharacterSkills(nation,id,data),effect=getCharacterEffect(nation,id,data);
  const best=Object.entries(skills).sort((a,b)=>b[1]-a[1])[0];
  return `<button type="button" class="character-card discovered-character rarity-${c.rarity}" style="--rarity:${r.color}" data-action="character-info" data-id="${esc(id)}"><span class="rarity-badge">${'✦'.repeat(r.stars)} ${r.name}</span><span class="card-level">Lv.${owned.level}</span><div class="character-portrait">${avatarSVG(npcAvatarOptions(c,owned),110)}</div><h3>${esc(c.name)}</h3><p>${esc(c.title||eraName(data,c.era))} · ${c.status==='fictional'?'마을 백성':c.status==='legend'?'건국 전승':'역사 인물'}</p><span class="character-signature">${esc(effect.title)}</span><div class="trait">${esc(data.skills[best[0]])} ${best[1]} · ${owned.copies}장</div>${nation.activeCharacterId===id?'<small class="character-active-badge">마을을 돕는 중</small>':''}</button>`;
}

export function charactersScreenHTML({data,nation,filter='owned'}){
  if(!nation)return '<div class="empty-box">학생이 발견한 인물은 각자의 나라에서 확인할 수 있어요.</div>';
  const owned=data.characters.filter(c=>own(nation,c.id)),current=owned.filter(c=>c.era===nation.era),list=filter==='available'?current:owned;
  const now=discoveryCounts(nation,data).find(c=>c.era===nation.era),summon=nation.resources.summon||0;
  return `<section class="section-screen discovery-screen discovery-portrait-first"><div class="screen-heading"><div><div class="eyebrow">역사 속 모습으로 만나는 나의 동료</div><h1>나와 함께하는 인물</h1><p>찾은 인물의 그림을 눌러 역사 이야기와 특기를 살펴보세요.</p></div><span class="badge purple">발견 ${owned.length} / ${data.characters.length}명</span></div>
  <section class="discovery-current"><div class="discovery-seal" aria-hidden="true">📜</div><div class="discovery-current-copy"><h2>${esc(eraName(data,nation.era))} · 미발견 ${now.charactersMissing}명</h2><p>지금 시대만 뽑을 수 있어요. 시대를 넘기면 뽑기가 끝나며, 만난 인물은 남아요.</p></div><div class="discovery-call"><strong>두루마리 ${summon}장</strong>${button('새 인물 만나기 · 3장','summon',summon<3?'disabled':'','primary')}</div></section>
  <div class="discovery-portrait-tools"><div class="tab-row">${[['owned','내가 만난 모든 인물'],['available','지금 시대에 만난 인물']].map(([id,label])=>`<button class="tab ${filter===id?'active':''}" data-action="char-filter" data-filter="${id}">${label}</button>`).join('')}</div><div class="village-resident-actions">${button('산책 인물 고르기 · '+(nation.villageCharacterIds?.length||0)+'/6','residents','','soft')}</div></div>
  <div class="character-grid" aria-label="내가 발견한 인물 그림">${list.length?list.map(c=>characterCardHTML({data,nation,id:c.id})).join(''):'<div class="empty-box">첫 만남을 기다리고 있어요.<br>역사 탐험으로 두루마리를 모아 새 인물을 만나 보세요.</div>'}</div>
  <details class="discovery-ledger"><summary><span><strong>시대별 발견 수첩</strong><small>아직 만나지 못한 인물은 인원으로만 확인해요</small></span><b>8시대 펼쳐 보기</b></summary>${discoverySummaryHTML({data,nation})}</details>
  <details class="discovery-odds"><summary>만남의 확률과 누적 보장 확인</summary><div class="probabilities">${Object.entries(data.rarities).map(([,r])=>`<div style="--rarity:${r.color}">${r.name}<strong>${r.rate}%</strong></div>`).join('')}</div><p>10회 안에 희귀 이상 · 30회 안에 영웅 이상 · 60회 안에 전설. 같은 등급에서는 미발견 인물이 먼저 찾아와요.</p><div class="pity-row"><span>희귀까지 <b>${10-(nation.pityRare||0)}회</b></span><span>영웅까지 <b>${30-(nation.pityEpic||0)}회</b></span><span>전설까지 <b>${60-(nation.pityLegendary||0)}회</b></span></div><p>같은 인물 3·6·9·12장을 모으면 레벨이 올라요. 등급과 능력은 게임 설정이에요.</p></details>
  <div class="info-note">한 명을 마을 담당으로 선택하면 그 인물의 특기가 켜져요. 건설할 때에는 선택한 담당의 특기가 적용돼요. 이미 발견한 인물은 시대가 지나도 사라지지 않아요.</div></section>`;
}

export function characterAbilityHTML({data,nation,id}){
  if(!own(nation,id))return '';
  const effect=getCharacterEffect(nation,id,data),active=nation.activeCharacterId===id;
  return `<section class="character-ability-panel"><div><span class="eyebrow">역사에서 찾은 이 인물의 특기</span><span class="badge ${active?'gold':''}">${active?'마을 담당으로 활동 중':'담당으로 선택하면 적용'}</span></div><h3>${esc(effect.title)}</h3><p class="character-ability-description">${esc(effect.description)}</p><p>${esc(effect.connection)}</p><small>실제 활동에서 착안한 게임 능력이에요. 역사적 가치의 순위는 아니에요.</small></section>`;
}
