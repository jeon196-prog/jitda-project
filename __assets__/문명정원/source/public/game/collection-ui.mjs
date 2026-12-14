import {treasureSVG} from './artifact-art.mjs';
import {getTreasureEffect} from './treasure-effects.mjs';
import {treasureEffectLinesHTML, treasureEffectDetailHTML, treasureBonusSummaryHTML, treasureDisplayEffectText} from './treasure-effects-ui.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));
const button = (text, action, attributes = '', className = '') =>
  `<button type="button" class="btn ${className}" data-action="${action}" ${attributes}>${text}</button>`;
const owns = (nation, id) => (nation?.treasures || []).some(item => item.id === id);
const eraTitle = (data, id) => data.eras.find(era => era.id === Number(id))?.name || '';
const rank = (data, item) => data.rarities[item.rarity] || data.rarities.common;
const source = item => item?.url
  ? `<a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.label)} ↗</a>`
  : '';
const savedSlots = nation => Array.from({length: 3}, (_, slot) => nation?.exhibits?.[slot] || null);

/** All collected treasures can be displayed; the two avatar slots are explicit. */
export function treasureUsage(item) {
  const equipSlot = ['hand', 'head'].includes(item?.equipSlot) ? item.equipSlot : null;
  return {
    displayable: true,
    wearable: equipSlot !== null,
    equipSlot,
    label: equipSlot === 'hand'
      ? '손에 착용 · 마을 전시'
      : equipSlot === 'head' ? '머리에 착용 · 마을 전시' : '마을 전시용'
  };
}

function isEquipped(item, nation) {
  const {equipSlot} = treasureUsage(item);
  return !!equipSlot && owns(nation, item.id) && nation?.avatar?.equipment?.[equipSlot] === item.id;
}

function usageHTML(item) {
  const usage = treasureUsage(item);
  return `<span class="treasure-usage-label ${usage.wearable ? 'wearable' : 'display-only'}">${usage.label}</span>`;
}

function stateBadgesHTML(item, nation) {
  if (!owns(nation, item.id)) return '';
  const slot = savedSlots(nation).indexOf(item.id);
  const badges = [
    isEquipped(item, nation) ? '<span class="treasure-state wearing">착용 중</span>' : '',
    slot >= 0 ? `<span class="treasure-state displaying">${slot + 1}번 전시 중</span>` : ''
  ].filter(Boolean);
  return badges.length ? `<span class="treasure-state-badges">${badges.join('')}</span>` : '';
}

function exhibitionItemHTML({data, nation, id, slot, readOnly}) {
  const item = owns(nation, id) ? data.treasures.find(treasure => treasure.id === id) : null;
  if (item) {
    return `<button type="button" class="exhibit-item" data-action="treasure-info" data-id="${esc(item.id)}" ${readOnly ? 'data-read-only="true"' : ''}>
      <span class="exhibit-art" aria-hidden="true">${treasureSVG(item.kind, 70)}</span>
      <span class="exhibit-item-copy">
        <small>전시대 ${slot + 1} · ${esc(eraTitle(data, item.era))}</small>
        <strong>${esc(item.name)}</strong>
        <span class="exhibit-usage">${treasureUsage(item).label}</span>
        ${treasureEffectLinesHTML({data, item, nation, readOnly, displayOnly: true})}
        ${isEquipped(item, nation) ? '<span class="treasure-state wearing">착용 중</span>' : ''}
      </span>
    </button>`;
  }
  const tag = readOnly ? 'div' : 'button';
  const attributes = readOnly
    ? 'aria-label="아직 보물이 없는 전시대"'
    : `type="button" data-action="exhibit-picker" data-slot="${slot}"`;
  return `<${tag} class="exhibit-item exhibit-empty" ${attributes}>
    <span class="exhibit-placeholder" aria-hidden="true">＋</span>
    <span class="exhibit-item-copy">
      <small>전시대 ${slot + 1}</small>
      <strong>${readOnly ? '다음 발견을 기다려요' : '전시할 보물 고르기'}</strong>
      ${readOnly ? '' : '<span class="exhibit-usage">내가 찾은 보물을 올려요</span>'}
    </span>
  </${tag}>`;
}

export function exhibitionHTML({data, nation, readOnly = false}) {
  const slots = savedSlots(nation);
  return `<section class="treasure-exhibition" aria-label="나라의 보물 전시대">
    <div class="exhibition-heading">
      <div>
        <span class="eyebrow">작은 나라의 박물관</span>
        <h2>${readOnly ? '친구가 고른 보물' : '내가 자랑하는 세 가지 보물'}</h2>
      </div>
      ${button('마을 전시마당 보기', 'view-exhibition', '', 'gold exhibition-world-button')}
    </div>
    <p class="exhibition-intro">${readOnly
      ? '마을 앞 전시마당에서 친구가 발견한 보물과 그 이야기를 만나 보세요.'
      : '고른 보물이 마을 앞 전시마당에 놓여요. 친구도 방문해서 볼 수 있어요.'}</p>
    <div class="exhibition-slots">
      ${slots.map((id, slot) => exhibitionItemHTML({data, nation, id, slot, readOnly})).join('')}
    </div>
    ${treasureBonusSummaryHTML({data, nation, readOnly, compact: true})}
    ${!readOnly ? `<div class="exhibition-footer">
      <span>전시는 무료예요. 모은 보물은 그대로 간직해요.</span>
      ${button('보물 탐사 →', 'nav', 'data-view="treasures"', 'quiet small')}
    </div>` : ''}
  </section>`;
}

function treasureCardHTML({data, nation, item, readOnly}) {
  const got = owns(nation, item.id);
  if (!got) return '';
  const rarity = rank(data, item);
  return `<button type="button" class="treasure-card ${got ? 'collected' : ''}" data-action="treasure-info" data-id="${esc(item.id)}" ${readOnly ? 'data-read-only="true"' : ''} style="--rarity:${esc(rarity.color)}">
    <div class="treasure-card-top">
      <span>${esc(eraTitle(data, item.era))}</span>
      <span>${got ? '✓ 발견' : readOnly ? '도감' : '아직 미발견'}</span>
    </div>
    <div class="treasure-art" aria-hidden="true">${treasureSVG(item.kind, 135)}</div>
    <div class="treasure-card-copy">
      <span class="treasure-rarity">${'✦'.repeat(rarity.stars)} ${esc(rarity.name)}</span>
      <h3>${esc(item.name)}</h3>
      <div class="treasure-usage-row">${usageHTML(item)}${stateBadgesHTML(item, nation)}</div>
      ${treasureEffectLinesHTML({data, item, nation, readOnly})}
      <p>${esc(item.description)}</p>
      <small>${esc(item.illustrationLabel || '유물을 참고한 게임 그림')}</small>
    </div>
  </button>`;
}

export function treasureScreenHTML({data, nation, era = 0, filter = 'era', readOnly = false, busy = false}) {
  const all = data.treasures || [];
  const chosenEra = Number(era);
  const eraItems = all.filter(item => item.era === chosenEra);
  const ownedItems = all.filter(item => owns(nation, item.id));
  const found = eraItems.filter(item => owns(nation, item.id)).length;
  const filterItems = {
    era: eraItems.filter(item => owns(nation, item.id)),
    owned: ownedItems,
    wearable: ownedItems.filter(item => treasureUsage(item).wearable),
    'display-only': ownedItems.filter(item => !treasureUsage(item).wearable),
    all: ownedItems
  };
  const filters = [
    ['era', '이 시대의 발견 기록'],
    ['owned', '내가 찾은 보물'],
    ['wearable', '착용 가능한 내 보물'],
    ['display-only', '전시 전용 내 보물'],
    ['all', '모든 발견 기록']
  ].filter(([id]) => !readOnly || id === 'era' || id === 'all');
  const selectedFilter = filters.some(([id]) => id === filter) ? filter : 'era';
  const list = filterItems[selectedFilter];
  const unlocked = !!nation && chosenEra === nation.era;
  const past = !!nation && chosenEra < nation.era;
  const complete = found === eraItems.length && eraItems.length > 0;
  const stamps = nation?.resources?.excavation || 0;
  const canDig = !readOnly && unlocked && !complete && stamps >= 3 && !busy;
  const emptyMessage = selectedFilter === 'wearable'
    ? '아직 착용할 보물을 찾지 못했어요.<br>손에 들거나 머리에 쓸 보물을 발견하면 여기에 모여요.'
    : selectedFilter === 'display-only'
      ? '아직 전시 전용 보물을 찾지 못했어요.<br>토기, 종, 탑 등 마을에 전시할 보물을 발견해 보세요.'
      : '아직 찾은 보물이 없어요.<br>처음 받은 탐사 도장으로 첫 보물을 찾아볼까요?';

  return `<section class="section-screen treasure-screen">
    <div class="screen-heading">
      <div>
        <div class="eyebrow">교과서 밖에도 숨은 역사가 있어요</div>
        <h1>보물 속에 담긴 시간을 찾아요</h1>
        <p>착용하면 탐험가의 능력이, 전시하면 마을의 힘이 자라요. 보물마다 다른 쓰임을 찾아보세요.</p>
      </div>
      <span class="badge gold">발견 ${ownedItems.length} / ${all.length}점</span>
    </div>
    <div class="expedition-panel">
      <div class="expedition-illustration" aria-hidden="true">
        <div class="excavation-orbit"></div><span class="expedition-pot">🏺</span>
        <span class="expedition-spark s1">✦</span><span class="expedition-spark s2">✧</span><span class="expedition-leaf">🌿</span>
      </div>
      <div class="expedition-story">
        <span class="eyebrow">탐사 일지 · ${esc(eraTitle(data, chosenEra))}</span>
        <h2>${complete ? '이 시대의 보물을 모두 찾았어요!' : '흙 속에는 어떤 이야기가 있을까요?'}</h2>
        <p>역사 탐험에서 처음 정답을 맞히거나 다음 날 복습하면 <strong>탐사 도장 1개</strong>를 받아요. 도장 3개로 현재 시대의 아직 없는 보물 한 점을 발견해요. 시대를 넘어가면 이전 시대의 발굴은 끝나요.</p>
        <div class="excavation-meter">
          <span>🧭 탐사 도장 <strong>${stamps}</strong>개</span>
          <span>이 시대 발견 <strong>${found} / ${eraItems.length}</strong> · 미발견 ${eraItems.length-found}점</span>
        </div>
        <div class="btn-row">
          ${button(busy ? '발굴하는 중…' : complete ? '이 시대 수집 완료' : readOnly ? '발견한 보물 기록' : past ? '지나온 시대 · 발굴 종료' : !unlocked ? '앞으로 만날 시대예요' : '보물 발굴하기 · 🧭 3', 'excavate', `data-era="${chosenEra}" ${canDig ? '' : 'disabled'}`, 'primary')}
          ${!readOnly && nation && stamps < 3 && !complete && unlocked ? button('역사 탐험으로 도장 모으기', 'learn', '', 'soft') : ''}
        </div>
        <small>발굴할 때 같은 보물이 다시 나오지 않아요. 모은 보물은 사라지지 않아요.</small>
      </div>
    </div>
    <div class="treasure-era-row" aria-label="보물 시대 선택">
      ${data.eras.map(item => `<button type="button" class="era-step ${chosenEra === item.id ? 'active' : ''}" data-action="treasure-era" data-era="${item.id}">
        <small>${item.id > (nation?.era ?? 0) ? '🔒 앞으로 만날 시대' : item.id < (nation?.era ?? 0) ? '지나온 시대 · 발굴 종료' : '지금 탐험 중'}</small>
        <strong>${esc(item.name)}</strong>
      </button>`).join('')}
    </div>
    <div class="tab-row treasure-filter-row" aria-label="보물 모아 보기">
      ${filters.map(([id, name]) => `<button type="button" class="tab ${selectedFilter === id ? 'active' : ''}" data-action="treasure-filter" data-filter="${id}" aria-pressed="${selectedFilter === id}">${name}<span class="treasure-filter-count">${filterItems[id].length}</span></button>`).join('')}
    </div>
    <p class="treasure-filter-caption">발견하기 전에는 이름과 그림이 보이지 않아요. 한 번 찾은 보물은 시대가 지나도 착용·전시할 수 있고, 나라와 함께 힘이 자라요.</p>
    <div class="treasure-grid">
      ${list.length ? list.map(item => treasureCardHTML({data, nation, item, readOnly})).join('') : `<div class="empty-box">${emptyMessage}</div>`}
    </div>
    ${!readOnly && nation ? exhibitionHTML({data, nation}) : ''}
    <div class="info-note">여기서 ‘보물’은 게임의 수집품 이름이에요. 모든 물건이 국가 지정 ‘보물’인 것은 아니에요. 이름·시대·쓰임은 실제 유물을 바탕으로 하고, 그림·희귀도·능력은 게임 설정이에요.</div>
  </section>`;
}

function equipControlsHTML({item, nation}) {
  const usage = treasureUsage(item);
  if (!usage.wearable) return '';
  const equipped = isEquipped(item, nation);
  return `<div class="treasure-equip-hint">
    <span>${usage.equipSlot === 'hand' ? '캐릭터가 손에 들 수 있는 보물이에요.' : '캐릭터가 머리에 쓸 수 있는 보물이에요.'}</span>
    <div class="treasure-equip-actions">
      ${equipped
        ? button('착용 해제', 'unequip', `data-slot="${usage.equipSlot}"`, 'soft') + button('캐릭터 모습 보기', 'avatar', '', 'quiet')
        : button('착용하기', 'equip', `data-id="${esc(item.id)}" data-slot="${usage.equipSlot}"`, 'primary')}
    </div>
  </div>`;
}

function displayControlsHTML({data, nation, item}) {
  const slots = savedSlots(nation);
  const present = slots.indexOf(item.id);
  const effect = getTreasureEffect(item, nation);
  return `<div class="treasure-display-picker">
    <h3>마을의 어느 전시대에 놓을까요?</h3>
    <p>전시대마다 한 점씩, 세 점을 골라 마을에 힘을 보태요. 전시 중인 보물의 효과를 합쳐 사용해요.</p>
    <p class="treasure-display-effect">이 보물: ${esc(treasureDisplayEffectText(item,nation))}${effect.display.amount ? ` · 문화 점수 +${effect.display.culture}` : ''}</p>
    <p class="exhibit-preservation-note">전시는 무료예요. 전시하거나 바꿔도 보관함의 보물은 사라지지 않아요.</p>
    <div class="display-options">
      ${slots.map((id, slot) => {
        const previous = owns(nation,id) ? data.treasures.find(treasure => treasure.id === id) : null;
        const current = id === item.id;
        const actionLabel = current ? '지금 여기에 있어요' : previous ? `${esc(previous.name)} 대신 전시` : '빈 전시대에 올리기';
        return button(`<small>전시대 ${slot + 1}</small><strong>${actionLabel}</strong>`, 'exhibit', `data-id="${esc(item.id)}" data-slot="${slot}" ${current ? 'disabled' : ''}`, current ? 'soft' : '');
      }).join('')}
    </div>
    ${present >= 0 ? `<p class="exhibit-move-note">다른 전시대로 옮기면 ${present + 1}번 자리는 비워져요.</p>
      ${button('전시대에서 내려 보관하기', 'unexhibit', `data-slot="${present}" data-id="${esc(item.id)}"`, 'quiet small')}` : ''}
  </div>`;
}

function architectureControlsHTML({data,nation,item,readOnly}) {
  if(readOnly||!owns(nation,item.id))return '';
  const building=data.buildings.find(b=>b.requiredTreasureId===item.id);
  if(!building)return '';
  const placed=nation.buildings.some(b=>b.id===building.id);
  return `<section class="treasure-architecture-panel"><span class="eyebrow">발견한 건축물이 마을의 풍경으로</span><h3>전시대 밖, 나의 마을에 세우기</h3><p>원본 보물은 보관함에 그대로 두고 건축물 복제품을 마을에 지을 수 있어요. 세 칸의 전시대와 별개이며, 건물처럼 옮기거나 강화할 수 있어요.</p>${button(placed?'이미 마을에 세웠어요':'건축물 복제품 건설하기','building-info',`data-id="${esc(building.id)}" ${placed?'disabled':''}`,'primary')}</section>`;
}

export function treasureDetailHTML({data, nation, id, readOnly = false, discovered = false}) {
  const item = data.treasures.find(treasure => treasure.id === id);
  if (!item) return '<p>이 보물의 이야기를 찾지 못했어요.</p>';
  const got = owns(nation, id);
  if (!got) return '<div class="empty-box">아직 발견하지 않은 보물이에요. 발견하면 이름과 그림, 이야기가 도감에 기록돼요.</div>';
  const rarity = rank(data, item);
  const usage = treasureUsage(item);
  const present = got ? savedSlots(nation).indexOf(id) : -1;

  return `<div class="treasure-detail ${discovered ? 'treasure-new' : ''}" style="--rarity:${esc(rarity.color)}">
    ${discovered ? '<div class="discovery-ribbon">✦ 새로운 역사를 발견했어요 ✦</div>' : ''}
    <div class="treasure-detail-art" aria-hidden="true">${treasureSVG(item.kind, 205)}</div>
    <p class="illustration-caption">${esc(item.illustrationLabel || '유물을 참고한 게임 그림')}</p>
    <div class="treasure-detail-heading">
      <span class="badge gold">${esc(eraTitle(data, item.era))} · ${esc(rarity.name)} 수집품</span>
      <h3>${esc(item.name)}</h3><p>${esc(item.period)}</p>
      <div class="treasure-usage-row">${usageHTML(item)}${stateBadgesHTML(item, nation)}</div>
      <p class="treasure-replica-note">${usage.wearable
        ? '게임용 복제품으로 꾸며서, 착용하면서 마을에 전시할 수도 있어요.'
        : '실제 유물을 본뜬 게임용 복제품을 마을에 전시해요.'}</p>
    </div>
    ${present >= 0 ? `<div class="treasure-current-display">
      <span>마을의 ${present + 1}번 전시대에 있어요.</span>
      ${button('전시된 모습 보기', 'view-exhibition', `data-slot="${present}"`, 'gold')}
    </div>` : ''}
    ${treasureEffectDetailHTML({data, item, nation, readOnly})}
    ${architectureControlsHTML({data,nation,item,readOnly})}
    <div class="history-label">
      <div class="eyebrow">이 물건에 남아 있는 역사</div>
      <p>${esc(item.fact)}</p>
      <div class="think-question">생각해 볼까요? ${esc(item.thinkQuestion)}</div>
      ${source(item.source)}
    </div>
    ${!readOnly && got ? equipControlsHTML({item, nation}) + displayControlsHTML({data, nation, item})
      : got ? '<div class="info-note">친구가 발견한 보물이에요. 어떤 이야기를 담고 있는지 살펴봐요.</div>'
        : '<div class="info-note">발견하기 전에도 이야기를 읽을 수 있어요. 이 시대의 보물을 발굴해 도감을 채워 보세요.</div>'}
    <div class="btn-row">${button('이야기를 기억할게요', 'close', '', 'primary')}</div>
  </div>`;
}

/** The picker only offers owned items and keeps their existing exhibit ids. */
export function exhibitSlotPickerHTML({data, nation, slot}) {
  const chosenSlot = Number(slot);
  if (!Number.isInteger(chosenSlot) || chosenSlot < 0 || chosenSlot > 2) {
    return `<div class="exhibit-slot-picker"><p>세 전시대 중 한 곳을 골라 주세요.</p>${button('닫기', 'close', '', 'primary')}</div>`;
  }
  const slots = savedSlots(nation);
  const ownedItems = data.treasures.filter(item => owns(nation, item.id));
  const current = ownedItems.find(item => item.id === slots[chosenSlot]);
  return `<section class="exhibit-slot-picker" aria-label="${chosenSlot + 1}번 전시대 보물 선택">
    <div class="exhibit-picker-heading">
      <span class="exhibit-slot-number" aria-hidden="true">${chosenSlot + 1}</span>
      <div><span class="eyebrow">나의 보물 전시마당</span><h3>${chosenSlot + 1}번 전시대에 놓을 보물</h3>
        <p>${current ? `지금은 <strong>${esc(current.name)}</strong>을(를) 전시하고 있어요.` : '내가 발견한 보물 중 한 점을 골라 주세요.'}</p>
      </div>
    </div>
    <div class="exhibit-picker-note">전시는 무료예요. 바꾼 보물은 보관함에 남고, 착용 중인 보물도 함께 전시할 수 있어요.</div>
    ${ownedItems.length ? `<div class="exhibit-choice-grid">${ownedItems.map(item => {
      const previousSlot = slots.indexOf(item.id);
      const selected = previousSlot === chosenSlot;
      const moving = previousSlot >= 0 && !selected;
      const choiceText = selected ? '지금 이곳에 전시 중' : moving ? `${previousSlot + 1}번에서 ${chosenSlot + 1}번으로 옮기기` : `${chosenSlot + 1}번 전시대에 올리기`;
      return `<button type="button" class="exhibit-choice ${selected ? 'is-current' : ''}" data-action="exhibit" data-id="${esc(item.id)}" data-slot="${chosenSlot}" ${selected ? 'disabled' : ''} aria-label="${esc(item.name)} · ${choiceText}">
        <span class="exhibit-choice-art" aria-hidden="true">${treasureSVG(item.kind, 104)}</span>
        <span class="exhibit-choice-copy">
          <small>${esc(eraTitle(data, item.era))}</small><strong>${esc(item.name)}</strong>
          ${usageHTML(item)}${stateBadgesHTML(item, nation)}
        </span>
        ${treasureEffectLinesHTML({data, item, nation, displayOnly: true})}
        <span class="exhibit-choice-action ${moving ? 'is-moving' : ''}">${choiceText}</span>
        ${moving ? `<span class="exhibit-choice-note">${previousSlot + 1}번 자리는 비워져요.</span>` : ''}
      </button>`;
    }).join('')}</div>` : `<div class="exhibit-picker-empty">
      <span aria-hidden="true">🏺</span><h3>첫 보물을 기다리는 전시대예요</h3>
      <p>역사 탐험으로 탐사 도장을 모아 보물을 발견해 보세요.</p>
      ${button('보물 탐사로 가기', 'nav', 'data-view="treasures"', 'primary')}
    </div>`}
    <div class="btn-row exhibit-picker-footer">
      ${button('마을 전시마당 보기', 'view-exhibition', `data-slot="${chosenSlot}"`, 'gold')}
      ${button('전시 목록으로', 'exhibition', '', 'quiet')}
    </div>
  </section>`;
}
