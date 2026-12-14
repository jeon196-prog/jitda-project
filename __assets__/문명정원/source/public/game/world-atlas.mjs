import {buildingArt} from './building-art.mjs';
import {gameIcon} from './game-icons.mjs';
import {geographicAtlasHTML,geographicAtlasLoadError} from './geographic-atlas.mjs';
import {getDevelopmentBonuses} from './development-engine.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const text = value => typeof value === 'string' || typeof value === 'number' ? String(value) : '';
const integer = (value, fallback = 0, max = 1000000) => value !== null && value !== '' && Number.isFinite(Number(value)) ? Math.max(0, Math.min(max, Math.floor(Number(value)))) : fallback;
const sizes = [9, 11, 13, 15];
const eraNames = ['고조선','삼국','통일신라와 발해','고려 전기','고려 후기','조선 전기','조선 후기','근현대'];
const eraColors = [
  {grass:'#b8cc8c', light:'#d0dc9e', road:'#d8be8b', edge:'#8c9d5c', flag:'#b78343'},
  {grass:'#a5c387', light:'#c1d49a', road:'#d7c89f', edge:'#779968', flag:'#a96551'},
  {grass:'#96c2a0', light:'#b5d7b0', road:'#d5cda8', edge:'#659c83', flag:'#328d88'},
  {grass:'#9fc59b', light:'#c2d6ad', road:'#d7cfb1', edge:'#719b79', flag:'#3d9386'},
  {grass:'#b0c69b', light:'#ccd9b0', road:'#d4c6a2', edge:'#869d77', flag:'#72865b'},
  {grass:'#b7c68d', light:'#d5dbae', road:'#e1d2ab', edge:'#8b9c69', flag:'#a46b50'},
  {grass:'#bfca98', light:'#dde0b5', road:'#ddd3b3', edge:'#8b9f75', flag:'#b08b42'},
  {grass:'#adc9ad', light:'#cedec2', road:'#dce1d0', edge:'#7eaa94', flag:'#48889b'}
];
const basicKinds = new Set(['hut','farm','tree','flower','path','pond','dolmen','workshop','house','well','observatory','gate','market','ship','pagoda','bridge','kiln','vase','pavilion','school','library','cotton','palace','modern-school','museum','modern-library','solar','pink-tree','lantern','stage','flag','baskets','bench','signpost','flower-arch','picnic','cart','fountain','display-shelf','garden-bell']);
const ownSentinel = '__atlas_own__';

/** Canonical side length, not tile count. A common SVG coordinate system
 * preserves 9:11:13:15 side ratios and 81:121:169:225 ground-area ratios. */
export function atlasLandSize(member = {}) {
  const size = Number(member?.landSize);
  return sizes.includes(size) ? size : sizes[integer(member?.landLevel, 0, 3)];
}

function landmarksFor(source, data) {
  const catalog = Array.isArray(data?.buildings) ? data.buildings : [];
  const byId = new Map(catalog.map(building => [building.id, building]));
  const byKind = new Map(catalog.map(building => [building.kind, building]));
  const raw = Array.isArray(source?.landmarks) ? source.landmarks : Array.isArray(source?.buildings) ? source.buildings.map(building => ({...byId.get(building.id), level:building.level})) : [];
  // These are actual owned buildings. Era imagery never awards or invents one.
  const seen = new Set();
  return raw.filter(item => item && basicKinds.has(item.kind)).map(item => ({
    kind:item.kind,
    level:Math.max(1, integer(item.level, 1, 3)),
    era:integer(item.era, integer(byKind.get(item.kind)?.era, 0, 7), 7)
  })).sort((a,b) => b.era-a.era || b.level-a.level).filter(item => {
    if(seen.has(item.kind)) return false;
    seen.add(item.kind);
    return true;
  }).slice(0, 6);
}

function normalizeMember(member, data, own = false) {
  const landSize = atlasLandSize(member);
  const buildingCount = integer(member.buildingCount, Array.isArray(member.buildings) ? member.buildings.length : 0);
  return {
    id:text(member.id),
    nickname:text(member.nickname).trim().slice(0, 48) || '탐험가',
    nationName:text(member.nationName).trim().slice(0, 80) || '이름 없는 나라',
    era:integer(member.era, 0, 7),
    landSize,
    landLevel:sizes.indexOf(landSize),
    landArea:landSize*landSize,
    buildingCount,
    developmentVisualLevel:own?getDevelopmentBonuses({development:member.development}).cityStage:integer(member.developmentVisualLevel,0,3),
    treasureCount:integer(member.treasureCount, Array.isArray(member.treasures) ? member.treasures.length : 0),
    exhibitCount:integer(member.exhibitCount, Array.isArray(member.exhibits) ? member.exhibits.filter(Boolean).length : 0, 3),
    landmarks:buildingCount ? landmarksFor(member, data) : [],
    atlasSlot:Number.isInteger(member.atlasSlot)&&member.atlasSlot>=0&&member.atlasSlot<21?member.atlasSlot:null,
    own
  };
}

/** Public classroom summaries are sufficient; no quiz records or avatar
 * profile are read. Own state replaces its cached board entry by player ID. */
export function atlasMembers({data, nation, board, mode = 'class', viewerId} = {}) {
  const members = new Map();
  const rows = mode === 'demo' ? [] : Array.isArray(board?.members) ? board.members : [];
  for(const row of rows) {
    if(!row || !text(row.id) || members.has(text(row.id))) continue;
    members.set(text(row.id), normalizeMember(row, data));
  }
  if(mode !== 'teacher' && nation && typeof nation === 'object') {
    const id = text(viewerId) || ownSentinel;
    const summary = {
      ...nation,
      id,
      atlasSlot:members.get(id)?.atlasSlot??nation.atlasSlot,
      landSize:atlasLandSize(nation),
      buildingCount:Array.isArray(nation.buildings) ? nation.buildings.length : nation.buildingCount,
      treasureCount:Array.isArray(nation.treasures) ? nation.treasures.length : nation.treasureCount,
      exhibitCount:Array.isArray(nation.exhibits) ? nation.exhibits.filter(Boolean).length : nation.exhibitCount,
      landmarks:Array.isArray(nation.buildings) ? undefined : nation.landmarks
    };
    const own = normalizeMember(summary, data, true);
    members.delete(id);
    return [own, ...members.values()];
  }
  return [...members.values()];
}

const miniPine = (x, y, size = 1) => `<g transform="translate(${x} ${y}) scale(${size})"><ellipse cy="3" rx="7" ry="3" fill="#436957" opacity=".16"/><path d="M-1 3V-12H2V3" fill="#947346"/><path d="M0-27 8-13H4L11-4Q0 2-10-4L-4-13H-7Z" fill="#477a5b"/><path d="M0-27-7-13H3ZM0-17-10-4 2-5Z" fill="#91b773"/></g>`;

function landRoads(era, count, colors) {
  if(!count) return '';
  const road = era === 0 ? 'M-62-5Q-30-16-7-2T55 22' : 'M-63-7 49 24M-13-28 22-10-28 15';
  const extra = count >= 6 ? '<path d="M-47 5 3-19 56 8M-24-17 39 15"/>' : '';
  const dense = count >= 18 ? '<path d="M-64-8-17-31 65 9 20 31M-47-17 37 24"/>' : '';
  return `<g fill="none" stroke="${colors.road}" stroke-width="${era >= 5 ? 4.5 : 3.5}" stroke-linecap="round" stroke-linejoin="round"><path d="${road}"/>${extra}${dense}</g>${era === 7 ? '<path d="M-57-4 44 23" stroke="#f7f3d6" stroke-width=".7" stroke-dasharray="4 4" fill="none"/>' : ''}`;
}

function exhibitMiniature(count) {
  if(!count) return '';
  return `<g class="atlas-exhibit-mini" transform="translate(4 34)"><path d="M-19-3 0-12 19-3 0 6Z" fill="#f0dfae"/><path d="M-19-3 0 6 19-3V1L0 10-19 1Z" fill="#bc9d62"/>${Array.from({length:Math.min(3,count)}, (_,index) => `<g transform="translate(${(index-(Math.min(3,count)-1)/2)*10} ${Math.abs(index-1)*-2})"><path d="M-3-8H3L4-3Q0 1-4-3Z" fill="#dcb65c" stroke="#977c45" stroke-width=".6"/><ellipse cy="-8" rx="3" ry="1" fill="#fff1b1"/></g>`).join('')}</g>`;
}

/** Fixed viewBox for every nation. Only the actual island geometry changes
 * scale, so responsive layout cannot turn differently sized lands equal. */
export function atlasNationSVG(member, data) {
  const nation = normalizeMember(member || {}, data, Boolean(member?.own));
  const scale = nation.landSize/15;
  const colors = eraColors[nation.era];
  const eraName = data?.eras?.find(era => era.id === nation.era)?.name || eraNames[nation.era];
  const label = `${nation.nationName}, ${eraName}, ${nation.landSize} 곱하기 ${nation.landSize}, 땅 ${nation.landArea}칸, 건물과 장식 ${nation.buildingCount}개, 전시 보물 ${nation.exhibitCount}점`;
  const positions = [[-16,-14],[15,-6],[-40,-2],[1,10],[37,10],[-22,19]];
  const miniatureScale = .44;
  const buildings = nation.landmarks.map((item,index) => ({...item, x:positions[index][0]*scale, y:positions[index][1]*scale})).sort((a,b) => a.y-b.y).map(item => `<g class="atlas-landmark" data-kind="${esc(item.kind)}" data-level="${item.level}" transform="translate(${item.x} ${item.y}) scale(${miniatureScale})">${buildingArt(item.kind,item.level)}</g>`).join('');
  const quietTrees = nation.buildingCount < 12 ? miniPine(-54,-5,.8)+miniPine(44,-7,.72)+miniPine(-17,24,.6) : miniPine(-58,-4,.65)+miniPine(48,0,.56);
  return `<svg class="atlas-island-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 174" role="img" aria-label="${esc(label)}" data-era="${nation.era}" data-land-size="${nation.landSize}" data-land-area="${nation.landArea}" data-building-count="${nation.buildingCount}"><g transform="translate(120 99)"><g class="atlas-land" transform="scale(${scale})" data-land-scale="${scale}"><ellipse cy="15" rx="100" ry="49" fill="#375e66" opacity=".15"/><path d="M-105 4Q-107-2-96-8L-9-52Q0-57 12-51L97-10Q110-3 105 5L13 51Q0 58-15 51Z" fill="none" stroke="#d9f0df" stroke-width="1.5" opacity=".58"/><path d="M-92-1 0 45 92-1V12L0 58-92 12Z" fill="#ac966b"/><path d="M0 45 92-1V12L0 58Z" fill="#867e58"/><path d="M-92 5 0 51 92 5" fill="none" stroke="#cfb785" stroke-width="2"/><path class="atlas-ground" d="M0-46 92 0 0 46-92 0Z" fill="${colors.grass}" stroke="${nation.own ? '#fff0b1' : '#e8dfb8'}" stroke-width="${nation.own ? 3 : 1.8}" stroke-linejoin="round"/><path d="M0-43 85 0 0 42-85 0Z" fill="none" stroke="${colors.light}" stroke-width="1"/><path d="M-53-16-16-34 18-18-19 1Z" fill="${colors.light}" opacity=".7"/><path d="M13 20 49 3 70 13 34 30Z" fill="${colors.edge}" opacity=".2"/>${landRoads(nation.era,nation.buildingCount,colors)}<g fill="${colors.light}" opacity=".8"><path d="M-43 14-39 11-35 14-39 16ZM34-13 38-15 42-13 38-11ZM11 35 15 33 19 35 15 37Z"/></g>${quietTrees}${exhibitMiniature(nation.exhibitCount)}</g>${buildings}<g class="atlas-nation-standard" transform="translate(${-70*scale} ${5*scale})"><path d="M0 6V-24" stroke="#8c7142" stroke-width="1.7"/><circle cy="-25" r="2" fill="#f5db91"/><path d="M1-23Q8-27 17-22V-10Q8-15 1-11Z" fill="${nation.own ? '#f0cd72' : colors.flag}" stroke="#fff1bd" stroke-width=".7"/><path d="M6-20 9-23 12-20 9-17Z" fill="${nation.own ? '#376553' : '#f5e6b7'}"/></g></g></svg>`;
}

function compassSVG() {
  return '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="27" fill="none" stroke="currentColor" stroke-width=".8"/><circle cx="40" cy="40" r="22" fill="none" stroke="currentColor" stroke-width=".5"/><path d="M40 8 45 35 72 40 45 45 40 72 35 45 8 40 35 35Z" fill="none" stroke="currentColor" stroke-width="1"/><path d="M40 8V40L35 35ZM72 40H40L45 35ZM40 72V40L45 45ZM8 40H40L35 45Z" fill="currentColor"/><circle cx="40" cy="40" r="3" fill="currentColor"/></svg>';
}

function shipSVG() {
  return '<svg viewBox="0 0 80 76" aria-hidden="true"><ellipse cx="39" cy="64" rx="30" ry="6" fill="#eff7df" opacity=".25"/><path d="M10 51 31 58 67 46 56 60 31 67 18 60Z" fill="#d9c591" stroke="#477b7b" stroke-width="1.1"/><path d="M35 55V10" stroke="#66806a" stroke-width="2"/><path d="M32 13 13 43 32 47Z" fill="#f5ecc7"/><path d="M38 17Q58 28 60 44L38 49Z" fill="#e8ddb6"/><path d="M7 68Q16 73 24 70M47 72Q60 72 68 66" stroke="#e6f3de" fill="none" stroke-width="1.5"/></svg>';
}

function nationButton(member, data) {
  const eraName = data?.eras?.find(era => era.id === member.era)?.name || eraNames[member.era];
  const label = `${member.own ? '내 나라로 돌아가기' : member.nickname+'의 나라 방문하기'}: ${member.nationName}, ${eraName}, ${member.landArea}칸`;
  const tooltip = `${member.nickname} · ${member.nationName} · ${eraName} · ${member.landArea}칸 · 풍경 ${member.buildingCount}개 · 보물 ${member.treasureCount}점 · 전시 ${member.exhibitCount}점`;
  return `<button type="button" class="atlas-nation${member.own?' is-own':''}" data-action="atlas-visit" data-id="${esc(member.id)}" data-own="${member.own}" aria-label="${esc(label)}" title="${esc(tooltip)}"><span class="atlas-era-label"><i aria-hidden="true"></i>${esc(eraName)}</span>${atlasNationSVG(member,data)}<span class="atlas-name-plaque"><span class="atlas-nation-name">${member.own?'<span class="atlas-own-seal">내 나라</span>':''}<strong>${esc(member.nationName)}</strong></span><span class="atlas-compact-area" aria-hidden="true"><b>${member.landArea}</b>칸</span><span class="atlas-owner">${esc(member.nickname)}의 정원</span><span class="atlas-nation-facts"><span>${gameIcon('expand',15)}<b>${member.landArea}</b>칸</span><span>${gameIcon('build',15)}풍경 <b>${member.buildingCount}</b></span></span><span class="atlas-treasure-facts">보물 <b>${member.treasureCount}</b><i>·</i>전시 <b>${member.exhibitCount}</b>점<span class="atlas-visit-cue">${member.own?'돌아가기':'놀러 가기'} ›</span></span></span></button>`;
}

function mapLegend() {
  return `<details class="atlas-legend"><summary><span>${gameIcon('compass',23)}지도 읽는 법</span><span>땅의 크기와 시대의 풍경 <b>＋</b></span></summary><div class="atlas-legend-body"><div class="atlas-size-legend"><h3>넓힌 땅만큼 섬도 커져요</h3><div class="atlas-land-comparison">${sizes.map(size => `<div><svg viewBox="0 0 86 50" aria-hidden="true"><g transform="translate(43 23) scale(${size/15})"><path d="M0-21 42 0 0 21-42 0V5L0 26 42 5V0Z" fill="#8b9e69"/><path d="M0-21 42 0 0 21-42 0Z" fill="#b6c98e" stroke="#e5dfb4" stroke-width="1.3"/></g></svg><strong>${size} × ${size}</strong><span>${size*size}칸</span></div>`).join('')}</div></div><div class="atlas-era-legend"><h3>배움과 건설이 풍경을 바꿔요</h3><div class="atlas-era-examples">${[['hut','고조선'],['gate','삼국부터 조선'],['modern-school','근현대']].map(([kind,label]) => `<div><svg viewBox="-45 -78 90 99" aria-hidden="true">${buildingArt(kind)}</svg><span>${label}</span></div>`).join('')}</div><p>시대에 따라 바탕과 길이 달라지고, 실제로 지은 대표 건물과 전시 중인 보물이 나타나요.</p></div></div></details>`;
}

export function atlasHTML({data, nation, board, mode = 'class', viewerId, loading = false, error = '', density = 'overview'} = {}) {
  const members = atlasMembers({data,nation,board,mode,viewerId});
  const geographic=geographicAtlasHTML({data,members,board,mode,loading,error});
  if(geographic)return geographic;
  if(!error&&geographicAtlasLoadError())error=geographicAtlasLoadError();
  const isDemo = mode === 'demo';
  const overview = density !== 'detail';
  const className = text(board?.room?.name).trim();
  const errorMessage = text(error?.message || error);
  const totalLand = members.reduce((sum,member) => sum+member.landArea,0);
  const totalExhibits = members.reduce((sum,member) => sum+member.exhibitCount,0);
  const refresh = `<button type="button" class="atlas-control" data-action="atlas-refresh" ${loading?'disabled':''} aria-label="문명 지도 새로고침">${gameIcon('compass',22)}<span>${loading?'불러오는 중':'새로고침'}</span></button>`;
  const densityControls = `<div class="atlas-density-switch" role="group" aria-label="지도 보기 방식"><button type="button" data-action="atlas-density" data-density="overview" aria-pressed="${overview}">한눈에 보기</button><button type="button" data-action="atlas-density" data-density="detail" aria-pressed="${!overview}">자세히 보기</button></div>`;
  const status = errorMessage ? `<div class="atlas-status atlas-error" role="alert"><span>${gameIcon('compass',27)}</span><div><strong>학급 지도를 불러오지 못했어요</strong><p>${esc(errorMessage)}</p>${members.length?'<small>지금 확인할 수 있는 나라를 먼저 보여 드려요.</small>':''}</div>${refresh}</div>` : loading ? `<div class="atlas-status atlas-loading" role="status"><span>${gameIcon('compass',24)}</span><p>친구들의 최신 풍경을 지도에 옮기고 있어요.</p></div>` : '';
  const empty = !members.length ? `<div class="atlas-empty" role="status">${compassSVG()}<strong>${loading?'지도를 펼치고 있어요':errorMessage?'잠시 뒤 다시 지도를 펼쳐 보세요':'첫 번째 나라를 기다리는 바다'}</strong><p>${loading?'나라의 크기와 풍경을 불러오고 있어요.':errorMessage?'위의 새로고침 단추로 다시 불러올 수 있어요.':mode==='teacher'?'학생들이 학급에 들어오면 각자의 섬이 여기에 나타나요.':'학급에 들어오면 친구들과 한 지도에서 만날 수 있어요.'}</p>${!loading&&!errorMessage&&mode!=='teacher'?'<button type="button" class="atlas-control" data-action="atlas-join">우리 학급 들어가기 <span>›</span></button>':''}</div>` : `<div class="atlas-islands${members.length < 4?' atlas-few-islands':''}" aria-label="${isDemo?'내 나라':'학급 나라'} ${members.length}개">${members.map(member => nationButton(member,data)).join('')}</div>`;
  return `<section class="section-screen world-atlas-screen${overview?' atlas-overview':''}" aria-label="우리의 문명 지도"><header class="atlas-heading"><div><span class="atlas-eyebrow">${esc(isDemo?'나의 탐험 지도':className||'함께 자라는 역사 정원')}</span><h1>우리의 문명 지도</h1><p>작은 섬에서 시작해, 나만의 나라로.</p></div><div class="atlas-heading-actions">${densityControls}${!isDemo&&!errorMessage?refresh:''}</div></header>${isDemo?'<div class="atlas-demo-note"><span>지금은 내 나라를 둘러보는 체험 지도예요.</span><button type="button" data-action="atlas-join">학급 지도에 함께하기 ›</button></div>':''}${status}<div class="atlas-map-frame"><div class="atlas-map-caption"><span>${gameIcon('flag',20)}<strong>${members.length}</strong>개의 나라</span><span>함께 넓힌 땅 <b>${totalLand.toLocaleString('ko-KR')}</b>칸</span><span>전시 중인 보물 <b>${totalExhibits}</b>점</span></div><div class="atlas-sea" aria-busy="${loading}"><div class="atlas-sea-compass" aria-hidden="true">${compassSVG()}<span>배움의 바다</span></div><div class="atlas-skiff atlas-skiff-one">${shipSVG()}</div><div class="atlas-skiff atlas-skiff-two">${shipSVG()}</div>${empty}<div class="atlas-sea-note"><span>✦</span> 나라를 누르면 마을을 구경할 수 있어요</div></div><div class="atlas-map-foot"><span><i class="atlas-own-key"></i>나의 나라</span><p>친구들이 만든 가상 나라 지도예요. 실제 역사 속 영토를 나타내지 않아요.</p></div></div>${mapLegend()}</section>`;
}

export default atlasHTML;
