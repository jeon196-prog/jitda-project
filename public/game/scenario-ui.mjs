import { getScenarios, getScenarioRewards } from './scenario-engine.mjs';
import { SCENARIO_NOTE } from './scenario-data.mjs';
import { treasureSVG } from './artifact-art.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const disabled = busy => busy ? ' disabled aria-disabled="true"' : '';
const ownsTreasure = (nation, id) => !!nation?.treasures?.some(item => item.id === id);
const statusNames = { locked: '아직 잠긴 원정', available: '새 원정 열림', active: '원정 진행 중', ready: '완료 보상 받기', claimed: '원정 완료' };
const icon = type => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${({
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  flag: '<path d="M5 21V3M5 4c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  book: '<path d="M3 5c3-2 6-1 9 1 3-2 6-3 9-1v15c-3-2-6-1-9 1-3-2-6-3-9-1ZM12 6v15"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>'
})[type] || ''}</svg>`;

function flagArt(reward, earned = false) {
  const patterns = {
    'bronze-wave': '<path d="M30 31q9-11 18 0t18 0M30 40q9-11 18 0t18 0" fill="none" stroke="currentColor" stroke-width="3"/><path d="m48 15 4 6-4 6-4-6Z" fill="currentColor"/>',
    'three-petals': '<path d="M49 40q-19-3-15-15 11-4 15 15Zm0 0q-3-19 10-20 9 8-10 20Zm0 0q17-9 22 3-5 12-22-3Z" fill="currentColor"/>',
    'celadon-cloud': '<path d="M30 41h35q9-1 7-8-3-7-10-3 0-12-11-12-11 0-11 11-10-5-13 3-2 5 3 9Z" fill="none" stroke="currentColor" stroke-width="3"/>'
  };
  return `<svg class="scenario-flag-art ${earned ? 'is-earned' : ''}" viewBox="0 0 100 102" width="76" height="78" aria-hidden="true" focusable="false"><ellipse cx="48" cy="91" rx="29" ry="6" fill="#486454" opacity=".12"/><path d="M22 91V10" stroke="#8c714d" stroke-width="4" stroke-linecap="round"/><circle cx="22" cy="8" r="4" fill="#dec08a"/><path d="M25 13H80V66L53 58 25 66Z" fill="${reward.color}" stroke="${reward.accent}" stroke-width="2"/><g style="color:${reward.accent}">${patterns[reward.pattern] || ''}</g><path d="M18 91h12" stroke="#8c714d" stroke-width="4" stroke-linecap="round"/></svg>`;
}

function expeditionArt() {
  return '<svg class="scenario-discovery-art" viewBox="0 0 128 128" width="116" height="116" aria-hidden="true" focusable="false"><ellipse cx="64" cy="112" rx="39" ry="6" fill="#486454" opacity=".12"/><circle cx="64" cy="61" r="43" fill="#f6ecd1" stroke="#b69359" stroke-width="3"/><circle cx="64" cy="61" r="35" fill="#d8e5cf" stroke="#fff8e5" stroke-width="2"/><path d="m83 42-11 27-27 11 11-27Z" fill="#b67959" stroke="#735d43" stroke-width="2"/><path d="m83 42-19 19-19 19 11-27Z" fill="#f5ddb2"/><circle cx="64" cy="61" r="4" fill="#6f8571"/><path d="M64 20v8m0 66v8M23 61h8m66 0h8" stroke="#876d49" stroke-width="2.5" stroke-linecap="round"/><path d="M61 13h6M61 109h6" stroke="#d0a964" stroke-width="3" stroke-linecap="round"/></svg>';
}

function baseScene() {
  return '<svg viewBox="0 0 210 135" aria-hidden="true" focusable="false"><ellipse cx="111" cy="110" rx="87" ry="17" fill="#173f37" opacity=".25"/><path d="M17 85 110 40l88 45-88 42Z" fill="#b0c78d"/><path d="m17 85 93 42v8L17 93Z" fill="#79966a"/><path d="m110 127 88-42v8l-88 42Z" fill="#618365"/><path d="m49 80 53-28 55 28-54 27Z" fill="#dbd3a4"/><path d="M91 65h36v28H91Z" fill="#edd7ab"/><path d="M84 67h51l-12-17H98Z" fill="#6d9083"/><path d="M94 50h30l-15-15Z" fill="#7da390"/><path d="M105 77h10v16h-10Z" fill="#8b694d"/><path d="m71 94 22-10 16 9-23 11Z" fill="#f0d49b"/><path d="M149 69v26" stroke="#796a42" stroke-width="4"/><path d="m149 32-18 40h37Z" fill="#4f7960"/><path d="m149 22-13 31h25Z" fill="#638a63"/><path d="M49 68v24" stroke="#806a48" stroke-width="4"/><circle cx="49" cy="60" r="15" fill="#88a775"/><circle cx="59" cy="65" r="11" fill="#9db886"/><path d="m125 109 20-8 14 6-20 9Z" fill="#79b3ad"/><path d="M77 99v-26m0 1h13v12l-13-3" stroke="#bea36f" stroke-width="2" fill="#e9c77d"/></svg>';
}

function navButton(view, text, { busy = false, era, filter, className = '' } = {}) {
  return `<button type="button" class="scenario-btn scenario-btn-light ${className}" data-action="nav" data-view="${esc(view)}"${Number.isInteger(era) ? ` data-era="${era}"` : ''}${filter ? ` data-filter="${esc(filter)}"` : ''}${disabled(busy)}>${esc(text)}${icon('arrow')}</button>`;
}

function actionLink(goal, { busy, readOnly, nation }) {
  if (goal.complete && !readOnly) return '';
  if (goal.action?.type === 'learn') {
    if (readOnly || !nation || nation.era < goal.action.era) return '';
    return `<button type="button" class="scenario-goal-link" data-action="scenario-learn" data-era="${goal.action.era}"${disabled(busy)}>문제 풀기 ${icon('arrow')}</button>`;
  }
  if (!goal.action?.view || goal.kind === 'era') return '';
  const label = goal.kind === 'building' ? '건설 목록' : goal.kind === 'exhibit' ? '보물 전시' : '보물 탐사';
  return navButton(goal.action.view, readOnly && goal.kind !== 'building' ? '보물 도감' : label, { busy, era: goal.action.era, filter: goal.action.filter, className: 'scenario-goal-link' });
}

function goalRow(goal, index, options, claimed = false) {
  const { readOnly } = options;
  const done = !readOnly && (claimed || goal.complete);
  const value = readOnly ? 0 : claimed ? 100 : goal.progress;
  return `<li class="scenario-goal ${done ? 'is-done' : ''}"><div class="scenario-goal-number">${done ? icon('check') : index + 1}</div><div class="scenario-goal-body"><div class="scenario-goal-heading"><strong>${esc(goal.label)}</strong><span class="scenario-goal-count">${readOnly ? `목표 ${esc(goal.targetLabel)}` : claimed ? '달성 완료' : `${esc(goal.currentLabel)} <span>/ ${esc(goal.targetLabel)}</span>`}</span></div><p>${esc(goal.hint)}</p><div class="scenario-meter"${readOnly ? '' : ` role="progressbar" aria-label="${esc(goal.label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"`}><span style="width:${value}%"></span></div>${claimed ? '' : actionLink(goal, options)}</div></li>`;
}

function clueHTML(scenario, data, nation) {
  const catalog = scenario.clue.kind === 'building' ? data?.buildings : data?.treasures;
  const clue = catalog?.find(item => item.id === scenario.clue.id);
  if (!clue?.fact) return '';
  if (scenario.clue.kind === 'treasure' && !ownsTreasure(nation, clue.id)) return '';
  if (clue.requiredTreasureId && !ownsTreasure(nation, clue.requiredTreasureId)) return '';
  let source = '';
  try {
    const url = new URL(clue.source?.url);
    if (url.protocol === 'https:' || url.protocol === 'http:') source = `<a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">${esc(clue.source.label || '역사 자료 보기')} ${icon('arrow')}</a>`;
  } catch { /* A missing source is not replaced by an invented historical claim. */ }
  return `<details class="scenario-clue"><summary>${icon('book')}원정에서 만나는 역사 · ${esc(clue.name)}</summary><div><p>${esc(clue.fact)}</p>${source}</div></details>`;
}

function expeditionCard(scenario, options) {
  const { data, nation, readOnly, busy } = options;
  const status = readOnly ? 'preview' : scenario.status;
  const artifact = ownsTreasure(nation, scenario.artifactId) ? data?.treasures?.find(item => item.id === scenario.artifactId) : null;
  const statusText = readOnly ? '조건 미리보기' : statusNames[status];
  let action = '';
  if (readOnly) action = '<span class="scenario-view-only">학생은 조건을 채운 뒤 원정을 시작해요.</span>';
  else if (scenario.claimed) action = navButton('garden', '받은 깃발 보러 가기', { busy });
  else if (scenario.canClaim) action = `<button type="button" class="scenario-btn scenario-btn-gold" data-action="scenario-claim" data-id="${scenario.id}"${disabled(busy)}>${icon('flag')}칭호와 전시 깃발 받기</button>`;
  else if (scenario.canStart) action = `<button type="button" class="scenario-btn scenario-btn-primary" data-action="scenario-start" data-id="${scenario.id}"${disabled(busy)}>${icon('compass')}원정 시작${icon('arrow')}</button>`;
  else if (scenario.started) action = `<span class="scenario-active-note">${icon('compass')}위의 목표를 채우면 완료 보상이 열려요.</span>`;
  else action = `<button type="button" class="scenario-btn scenario-btn-locked" disabled aria-disabled="true">${icon('lock')}${scenario.available ? '잠금 조건을 채우면 열려요' : '교실에서 열리는 원정'}</button>`;
  const conditions = `<div class="scenario-unlock"><h4>${icon(scenario.unlocked && !readOnly ? 'check' : 'lock')}${readOnly ? '원정을 여는 조건' : scenario.unlocked ? '시작 조건 달성' : '원정을 여는 조건'}</h4><ul>${scenario.unlock.map(item => `<li class="${item.complete && !readOnly ? 'is-met' : ''}"><span>${item.complete && !readOnly ? icon('check') : '<i aria-hidden="true"></i>'}${esc(item.label)}</span><small>${readOnly ? `목표 ${esc(item.targetLabel)}` : `현재 ${esc(item.currentLabel)} · 목표 ${esc(item.targetLabel)}`}</small></li>`).join('')}</ul>${!scenario.available && !readOnly ? '<p class="scenario-availability-note">체험판에서는 고조선 원정만 진행할 수 있어요. 나머지 원정은 교실에서 만나요.</p>' : ''}</div>`;
  const objectiveList = `<ol class="scenario-goals">${scenario.objectives.map((goal, i) => goalRow(goal, i, options, scenario.claimed)).join('')}</ol>`;
  return `<article class="scenario-card scenario-theme-${scenario.theme} scenario-status-${status}" aria-labelledby="scenario-title-${scenario.id}"><div class="scenario-card-top"><span class="scenario-chapter">원정 ${String(scenario.chapter).padStart(2, '0')}</span><span class="scenario-status-label">${icon(status === 'locked' ? 'lock' : scenario.claimed && !readOnly ? 'check' : 'compass')}${esc(statusText)}</span></div><div class="scenario-story"><div class="scenario-art" aria-hidden="true">${artifact ? treasureSVG(artifact.kind, 116) : expeditionArt()}<span>${artifact ? '발견한 유물을 참고한 게임 그림' : '새로운 이야기를 찾아 떠나는 원정'}</span></div><div><p class="scenario-subtitle">${esc(scenario.subtitle)}</p><h3 id="scenario-title-${scenario.id}">${esc(scenario.name)}</h3><p>${esc(scenario.story)}</p></div></div>${scenario.claimed && !readOnly ? `<div class="scenario-completion-stamp">${icon('check')}세 가지 목표를 달성한 원정이에요. 마을을 다시 꾸며도 받은 보상은 유지돼요.</div>` : ''}${conditions}<div class="scenario-objectives"><div class="scenario-section-heading"><h4>세 가지 원정 목표</h4><span>${readOnly ? '학습 · 수집 · 마을' : `${scenario.completedObjectives} / 3 달성`}</span></div>${status === 'locked' ? `<details class="scenario-objective-preview"><summary>어떤 목표가 기다릴까요?${icon('arrow')}</summary>${objectiveList}</details>` : objectiveList}</div>${clueHTML(scenario, data, nation)}<div class="scenario-reward"><div class="scenario-reward-art">${flagArt(scenario.reward, scenario.claimed && !readOnly)}</div><div><span class="scenario-reward-kicker">완료 보상 · 칭호와 전시 장식</span><strong>「${esc(scenario.reward.title)}」</strong><p>${esc(scenario.reward.flagName)}</p></div>${scenario.claimed && !readOnly ? `<span class="scenario-reward-owned">${icon('check')}받음</span>` : ''}</div><div class="scenario-card-action">${action}</div></article>`;
}

/** Render-only: the app delegates all mutations and navigation to its own handlers. */
export function scenarioHTML({ data, nation, readOnly = false, busy = false } = {}) {
  const scenarios = getScenarios(nation, data);
  const earned = readOnly ? [] : getScenarioRewards(nation);
  const complete = readOnly ? 0 : scenarios.filter(item => item.claimed).length;
  return `<section class="scenario-book" aria-labelledby="scenario-book-title"><header class="scenario-book-heading"><span class="scenario-book-seal">${icon('compass')}</span><div><p>${readOnly ? '선생님 원정 미리보기' : '나의 역사 원정 수첩'}</p><h2 id="scenario-book-title">시나리오 원정</h2></div><span class="scenario-book-count">${readOnly ? '추가 원정 3개' : `${complete} / ${scenarios.length} 완료`}</span></header><article class="scenario-base"><div class="scenario-base-scene">${baseScene()}</div><div class="scenario-base-content"><span>언제든 이어 가는 기본 시나리오</span><h3>나의 나라 연대기</h3><p>퀴즈를 풀고, 시대를 열고, 내 나라를 가꾸는 모험은 계속돼요.</p>${navButton(readOnly ? 'atlas' : 'garden', readOnly ? '학급 문명 지도 보기' : '기본 시나리오 계속하기', { busy })}</div></article><div class="scenario-intro"><strong>${icon('book')}이미 쌓은 기록이 다음 원정의 열쇠가 돼요.</strong><p>기본 나라를 그대로 두고 추가 목표에 도전해요. 이전에 달성한 학습·보물·마을 기록도 즉시 인정해요. 목표를 모두 갖췄다면 시작한 뒤 바로 보상을 받을 수 있어요.</p></div><nav class="scenario-route" aria-label="추가 원정 순서">${scenarios.map(item => `<a href="#scenario-title-${item.id}" class="scenario-route-stop ${!readOnly && item.claimed ? 'is-complete' : ''}"><span>${!readOnly && item.claimed ? icon('check') : item.chapter}</span><strong>${esc(item.name)}</strong><small>${readOnly ? '조건 미리보기' : esc(statusNames[item.status])}</small></a>`).join('')}</nav><div class="scenario-expeditions">${scenarios.map(scenario => expeditionCard(scenario, { data, nation, readOnly, busy })).join('')}</div><section class="scenario-trophy-shelf" aria-labelledby="scenario-trophy-title"><div class="scenario-section-heading"><h3 id="scenario-trophy-title">${icon('flag')}나의 원정 보관함</h3><span>${readOnly ? '칭호 + 깃발' : `${earned.length} / ${scenarios.length} 세트`}</span></div>${earned.length ? `<div class="scenario-earned-grid">${earned.map(reward => `<div>${flagArt(reward, true)}<strong>${esc(reward.title)}</strong><small>${esc(reward.flagName)}</small></div>`).join('')}</div>` : `<p>${readOnly ? '완료한 원정마다 칭호와 전시마당 깃발 한 세트를 받아요.' : '원정을 마치면 여기에 칭호와 깃발이 모여요. 마을 전시마당에서도 자랑할 수 있어요.'}</p>`}<div class="scenario-shelf-actions">${navButton(readOnly ? 'class' : 'garden', readOnly ? '우리 학급' : '나의 마을', { busy })}${navButton('atlas', '학급 전체맵', { busy })}</div></section><p class="scenario-history-note">${esc(SCENARIO_NOTE)}</p></section>`;
}

export default scenarioHTML;
