/** Building-led scenery, derived from ownership. No building, land or save
 * coordinates are rewritten. Locked theme identities never leave the public
 * menu: these are collectible discoveries rather than a checklist of spoilers. */
const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
const BASE = freeze({ id: 'base', name: '햇살 정원', description: '초록 물가와 나무가 어우러진 처음의 정원이에요.', palette: { water: '#6cbdc5', grass: '#a8c87a', path: '#ddce9f', accent: '#e0bc67', dark: '#55745c', fabric: '#91ae72', stone: '#aeb698' }, worldFlags: { meadow: true } });
const THEMES = freeze([
  { id: 'goguryeo', name: '고구려의 기상', description: '우뚝한 비석 곁으로 붉은 깃발과 돌길이 이어져요.', buildingIds: ['gwanggaeto-stele'], palette: { water: '#688d99', grass: '#afbd87', path: '#b8b8a7', accent: '#d3a95e', dark: '#4b6370', fabric: '#a9433f', stone: '#a3aba5' }, worldFlags: { banners: true, stoneWalk: true, guardian: true } },
  { id: 'starlight', name: '별빛 학문의 도시', description: '별자리 문양과 관측 마당이 배움의 길을 밝혀요.', buildingIds: ['observatory', 'rain-gauge'], palette: { water: '#708eae', grass: '#9bb9ba', path: '#c3ced0', accent: '#f0d38b', dark: '#586786', fabric: '#7d86af', stone: '#c6d2da' }, worldFlags: { starGarden: true, celestialDisk: true } },
  { id: 'lotus', name: '연등 문화의 정원', description: '등불과 연꽃이 물가를 따라 이어지는 문화의 정원이에요.', buildingIds: ['dabotap'], palette: { water: '#7ca99b', grass: '#b5c291', path: '#d6be92', accent: '#e2ad63', dark: '#68785c', fabric: '#d27786', stone: '#ddcab0' }, worldFlags: { lanterns: true, lotusWater: true } },
  { id: 'celadon', name: '비취빛 장인의 마을', description: '푸른 유약빛 물길과 장인의 그릇이 도시를 꾸며요.', buildingIds: ['kiln', 'celadon-garden'], palette: { water: '#529f9b', grass: '#8db9a6', path: '#bbd3bb', accent: '#d6be75', dark: '#397b71', fabric: '#5ea598', stone: '#b9d8c8' }, worldFlags: { ceramicGarden: true, jadeChannel: true } },
  { id: 'maritime', name: '바닷길 교역도시', description: '돛과 항구 깃발, 물품 꾸러미가 오가는 바닷가예요.', buildingIds: ['harbor'], palette: { water: '#397fa7', grass: '#b0c68d', path: '#d4bc91', accent: '#e2bd75', dark: '#4b7288', fabric: '#76a8c4', stone: '#d4d1af' }, worldFlags: { tradeSails: true, cargoQuay: true } },
  { id: 'stonepagoda', name: '경천사의 석탑 정원', description: '밝은 돌 난간과 연꽃무늬가 석탑의 정원을 감싸요.', buildingIds: ['treasure-gyeongcheonsa-replica'], treasureId: 'treasure-gyeongcheonsa', palette: { water: '#9bb5ad', grass: '#c4cbb0', path: '#d2d0bc', accent: '#c2a879', dark: '#718078', fabric: '#b3bdac', stone: '#eeebd9' }, worldFlags: { stoneRail: true, carvedLotus: true } }
]);
const BY_ID = new Map([BASE, ...THEMES].map(theme => [theme.id, theme]));
const themeIds = new Set(['auto', ...BY_ID.keys()]);
const clone = value => JSON.parse(JSON.stringify(value));
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const level = value => Number.isInteger(value) ? Math.max(0, Math.min(3, value)) : 0;
const ownedBuildingIds = nation => new Set((Array.isArray(nation?.buildings) ? nation.buildings : []).map(item => item?.id));
function unlocked(nation, theme, DATA) {
  const built = ownedBuildingIds(nation);
  return theme.buildingIds.some(id => built.has(id) && (!DATA || DATA.buildings?.some(item => item.id === id && item.era <= nation?.era))) && (!theme.treasureId || (Array.isArray(nation?.treasures) && nation.treasures.some(item => item?.id === theme.treasureId) && (!DATA || DATA.treasures?.some(item => item.id === theme.treasureId && item.era <= nation?.era))));
}
function automatic(nation, DATA) {
  const buildings = Array.isArray(nation?.buildings) ? nation.buildings : [];
  for (let index = buildings.length - 1; index >= 0; index--) {
    const theme = THEMES.find(theme => theme.buildingIds.includes(buildings[index]?.id) && unlocked(nation, theme, DATA));
    if (theme) return { theme, sourceBuildingId: buildings[index].id };
  }
  return { theme: BASE, sourceBuildingId: null };
}

/** The array includes automatic + base + unlocked themes only. No undiscovered
 * names, totals, prerequisites, or artifact identities are exposed. */
export function getVillageThemes(nation, DATA) {
  const effective = getVillageIdentity(nation, DATA);
  return [
    { id: 'auto', name: '상징 건물에 맞추기', description: '가장 최근에 세운 상징 건물에 어울리는 풍경으로 바뀌어요.', selected: effective.selectedThemeId === 'auto', effectiveName: effective.name },
    { id: BASE.id, name: BASE.name, description: BASE.description, selected: effective.selectedThemeId === BASE.id },
    ...THEMES.filter(theme => unlocked(nation, theme, DATA)).map(theme => ({ id: theme.id, name: theme.name, description: theme.description, selected: effective.selectedThemeId === theme.id }))
  ];
}

export function getVillageIdentity(nation, DATA) {
  const selectedThemeId = typeof nation?.villageThemeId === 'string' && themeIds.has(nation.villageThemeId) ? nation.villageThemeId : 'auto';
  const auto = automatic(nation, DATA), selected = BY_ID.get(selectedThemeId);
  const chosen = selectedThemeId === 'base' ? BASE : selected && unlocked(nation, selected, DATA) ? selected : auto.theme;
  // Visits publish only these three aggregate levels, not the private ledgers.
  const levels = nation?.development?.levels || nation?.villageDevelopmentLevels || {};
  return { id: chosen.id, effectiveThemeId: chosen.id, selectedThemeId, name: chosen.name, description: chosen.description, palette: clone(chosen.palette), worldFlags: clone(chosen.worldFlags), sourceBuildingId: chosen.id === auto.theme.id ? auto.sourceBuildingId : (nation?.buildings || []).find(item => chosen.buildingIds?.includes(item.id))?.id || null,
    developmentLevels: { agriculture: level(levels.agriculture), technology: level(levels.technology), culture: level(levels.culture) },
    selectionAvailable: selectedThemeId === 'auto' || selectedThemeId === 'base' || !!selected && unlocked(nation, selected, DATA) };
}

/** Keep a previously selected known theme after its building is removed; the
 * effective scene falls back to automatic without deleting the pupil's choice. */
export function validateVillageTheme(nation) {
  if (!record(nation)) return { ok: false, errors: ['마을 풍경 기록이 올바르지 않습니다.'] };
  const valid = nation.villageThemeId === undefined || typeof nation.villageThemeId === 'string' && themeIds.has(nation.villageThemeId);
  return { ok: valid, errors: valid ? [] : ['알 수 없는 마을 풍경 선택입니다.'] };
}

export function selectVillageTheme(nation, { themeId } = {}, DATA) {
  if (!validateVillageTheme(nation).ok) return { ok: false, message: '저장된 마을 풍경을 확인해 주세요.' };
  if (!getVillageThemes(nation, DATA).some(theme => theme.id === themeId)) return { ok: false, message: '이미 발견한 마을 풍경을 골라 주세요.' };
  if ((nation.villageThemeId || 'auto') === themeId) return { ok: false, message: '이미 선택한 마을 풍경이에요.' };
  nation.villageThemeId = themeId;
  return { ok: true, villageThemeId: themeId, villageIdentity: getVillageIdentity(nation, DATA), message: '상징 건물과 어울리는 마을 풍경을 골랐어요. 친구도 방문해서 이 풍경을 볼 수 있어요.' };
}

// Deterministic, non-interactive SVG scenery. Coordinates are decorative world
// coordinates only; the 34×17 playable tile transforms are never changed.
const n = value => Math.round(Number(value) * 100) / 100;
const p = (d, fill, attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const line = (d, color, width = 1, attrs = '') => p(d, 'none', `stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${attrs}`);
const ellipse = (x, y, rx, ry, fill, attrs = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${attrs}/>`;
const circle = (x, y, r, fill, attrs = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${attrs}/>`;
const g = (x, y, s, body, cls = '') => `<g class="${cls}" transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">${body}</g>`;
const safeProfile = profile => ({ ...(BY_ID.get(profile?.id) || BASE), developmentLevels: { agriculture: level(profile?.developmentLevels?.agriculture), technology: level(profile?.developmentLevels?.technology), culture: level(profile?.developmentLevels?.culture) } });

function banner(palette, split = false) {
  return ellipse(0,3,10,3,'#43665324') + line('M0 2V-45',palette.dark,2.4) + p(split ? 'M2-43H23V-17L12-22 2-17Z' : 'M2-43 26-37 2-24Z',palette.fabric,`stroke="${palette.dark}" stroke-width=".8"`) + line('M5-39h12M5-34h8',palette.accent,1.6) + circle(0,-47,2,palette.accent);
}
function lantern(palette, stone = false) {
  return ellipse(0,3,10,3,'#43665324') + p('M-5 3V0H5V3Z',palette.stone) + line('M0 0V-24',palette.dark,2.4) +
    (stone ? p('M-9-28-4-34H4L9-28 0-24Z',palette.stone,`stroke="${palette.dark}" stroke-width=".7"`) + p('M-5-24H5V-15H-5Z',palette.stone) + p('M-2-22H2V-17H-2Z',palette.accent) : p('M-7-30q7-4 14 0v11q-7 5-14 0Z',palette.fabric,`stroke="${palette.dark}" stroke-width=".7"`) + line('M-3-28v9m6-9v9','#ffe2a0',1)) + ellipse(0,-24,2.8,3.4,'#fff0bf');
}
function star(x, y, size, fill) { return p(`M${x} ${y-size}l${size*.28} ${size*.72} ${size*.72} ${size*.28}-${size*.72} ${size*.28}-${size*.28} ${size*.72}-${size*.28}-${size*.72}-${size*.72}-${size*.28} ${size*.72}-${size*.28}Z`,fill); }
function lotus(palette) {
  return ellipse(0,2,18,5,palette.dark,'opacity=".65"') + p('M0 0Q-18-2-16-12Q-3-13 0 0M0 0Q18-2 16-12Q3-13 0 0',palette.fabric) + p('M0 0Q-8-10 0-20Q8-10 0 0',palette.stone) + ellipse(0,0,6,2,palette.accent);
}
function vase(palette, tall = false) {
  const h = tall ? 38 : 28;
  return ellipse(0,3,15,4,'#43665324') + p(`M-5-${h}h10l-1 8q14 10 8 23q-12 7-24 0q-6-13 8-23Z`,palette.fabric,`stroke="${palette.dark}" stroke-width="1"`) + ellipse(0,-h,5,1.5,palette.stone) + line(`M-8-${h-17}q8 6 16 0m-16 6q8 6 16 0`,palette.stone,1.2) + line(`M-4-${h-7}q-8 13-3 21`,'#f0e9c3',1.8,'opacity=".65"');
}
function sail(palette, reverse = false) {
  return ellipse(0,8,30,6,'#325d6c24') + p('M-29-1Q0 7 29-1Q18 15-7 13Q-22 10-29-1Z',palette.dark) + p('M-23-1Q0-7 22-1Q0 5-23-1Z',palette.path) + line('M0-3V-48',palette.dark,2) + p(reverse ? 'M-2-46Q-24-30-2-10Z' : 'M2-46Q24-30 2-10Z',palette.fabric,`stroke="${palette.accent}" stroke-width="1"`) + line(reverse ? 'M-4-35-14-30M-4-24-12-21' : 'M4-35 14-30M4-24 12-21',palette.stone,1.2) + p('M1-50 13-47 1-43Z',palette.accent);
}
function cargo(palette) {
  return ellipse(0,4,28,7,'#43665324') + p('M-22-6-8-13 5-6-8 1Z',palette.path) + p('M-22-6-8 1V17L-22 10Z',palette.accent) + p('M-8 1 5-6V10L-8 17Z',palette.dark) + line('M-19-2-11 11M-17 7-11 3',palette.stone,1) + p('M8-11 21-16 31-10 18-4Z',palette.path) + p('M8-11 18-4V9L8 2Z',palette.fabric) + p('M18-4 31-10V2L18 9Z',palette.dark);
}
function field(palette, count) {
  return p('M-36 0 0-18 36 0 0 18Z','#b9b27d',`stroke="${palette.dark}" stroke-width=".8"`) +
    Array.from({ length: count + 2 }, (_, i) => { const x = -25 + i * 50 / (count + 1), y = Math.abs(x) * .35; return line(`M${n(x)} ${n(y)}l-1-10m1 6-5-4m5 0 4-4`,palette.dark,1.5) + ellipse(x-1,y-10,1.6,3.6,palette.accent); }).join('');
}
function books(palette, count) {
  return ellipse(0,3,24,6,'#43665324') + p('M-24-5 0-16 24-5 0 8Z',palette.path) +
    Array.from({ length: count + 1 }, (_, index) => p(`M${-16+index*7} ${-8+index*2}l10-5 8 4-10 5Z`,index%2?palette.fabric:palette.stone,`stroke="${palette.dark}" stroke-width=".7"`) + line(`M${-14+index*7} ${-7+index*2}l5-2`,palette.accent,1)).join('');
}

export function villageUnderlayScenery(layout, identity) {
  const theme = safeProfile(identity), palette = theme.palette;
  if (theme.id === 'base') return '';
  const { size, originX: cx, centerY: cy, width, height } = layout, rx = 34 * size + 31, ry = 17 * size + 22;
  const left = `M${n(cx-rx+6)} ${cy+5}L${cx} ${n(cy+ry)}L${n(cx+rx-6)} ${cy+5}`;
  let decorations = line(left,palette.path,9) + line(left,palette.dark,.9,'opacity=".55"');
  if (theme.worldFlags.stoneWalk || theme.worldFlags.stoneRail) {
    for (let index = 1; index < 10; index++) for (const side of [-1,1]) {
      const t = index / 10, x = cx + side * rx * (1-t), y = cy + ry * t;
      decorations += g(x,y,.64,p('M-7 0 0-4 7 0 0 4Z',palette.stone) + p('M-3 0V-11H3V0L0 2Z',palette.stone,`stroke="${palette.dark}" stroke-width=".8"`) + ellipse(0,-12,4,2,palette.path),'village-stone-rail');
    }
  }
  if (theme.worldFlags.banners) for (let index = 0; index < 4; index++) for (const side of [-1,1]) decorations += g(cx+side*rx*(.89-index*.2),cy+ry*(.11+index*.2),.64,banner(palette,true),'village-banner');
  if (theme.worldFlags.starGarden) {
    for (let index = 0; index < 11; index++) {
      const t = index / 10, x = cx-rx*.9+rx*1.8*t, y = cy+ry*(.16+.84*(1-Math.abs(2*t-1)));
      decorations += g(x,y,.7,star(0,0,5,palette.accent) + circle(0,0,9,'none',`stroke="${palette.stone}" stroke-width=".7"`),'village-star-mosaic');
    }
    for (const side of [-1,1]) {
      const x=cx+side*rx*.55,y=cy-ry-10;
      decorations += g(x,y,1,line('M-42 9-24-5-6 3 13-15 35-7',palette.stone,1.4,'opacity=".85"') + [[-42,9],[-24,-5],[-6,3],[13,-15],[35,-7]].map(([sx,sy])=>star(sx,sy,5,palette.accent)).join(''),'village-water-constellation');
    }
  }
  if (theme.worldFlags.lanterns) for (let index = 0; index < 5; index++) for (const side of [-1,1]) decorations += g(cx+side*rx*(.85-index*.17),cy+ry*(.15+index*.17),.55,lantern(palette),'village-lantern');
  if (theme.worldFlags.jadeChannel || theme.worldFlags.lotusWater) decorations += line(left,palette.water,3.3) + line(left,palette.stone,.8,'stroke-dasharray="3 8"');
  if (theme.worldFlags.cargoQuay) for (const side of [-1,1]) decorations += g(cx+side*rx*.88,cy+ry*.14,.65,banner(palette),'village-port-pennant');
  return `<g class="village-theme-underlay village-theme-${theme.id}" data-village-theme="${theme.id}" pointer-events="none" aria-hidden="true"><rect x="-800" y="-600" width="${width+1600}" height="${height+1200}" fill="${palette.water}" opacity=".4"/>${decorations}</g>`;
}

/** Foreground props occupy the outside of the tile diamond, below its bottom or
 * beyond its left/right extremes. Tall banner borders are under the tiles. */
export function villageForegroundScenery(layout, identity) {
  const theme = safeProfile(identity), palette = theme.palette, levels = theme.developmentLevels;
  const { size, originX: cx, centerY: cy } = layout, rx = 34*size+34, ry = 17*size+23;
  const lx = cx-rx-35, right = cx+rx+33, bottom = cy+ry+35;
  let body = '';
  if (theme.worldFlags.guardian) body += g(lx,cy+ry*.5,1.1,p('M-23 5 0-7 24 5 0 17Z',palette.stone) + p('M-10 0V-30L0-39 10-30V0Z',palette.dark,`stroke="${palette.stone}" stroke-width="2"`) + line('M-5-24H5M-5-19H5M-5-14H5',palette.accent,1.4) + g(-20,6,1,banner(palette,true)),'village-guardian') + g(right,cy+ry*.43,1.3,banner(palette,true)) + g(cx,bottom,1,banner(palette,true));
  if (theme.worldFlags.celestialDisk) body += g(lx,cy+ry*.48,1.2,ellipse(0,0,31,15,palette.dark) + ellipse(0,-3,28,13,palette.stone) + ellipse(0,-4,23,10,palette.fabric) + ellipse(0,-4,17,7,'none',`stroke="${palette.accent}" stroke-width=".9"`) + line('M-21-4H21M0-13V5',palette.stone,.8) + [[-12,-6],[8,-8],[14,-1],[-4,1]].map(([x,y])=>star(x,y,3,palette.accent)).join(''),'village-observation-garden') + g(cx,bottom,1,books(palette,2));
  if (theme.worldFlags.lotusWater) body += g(cx,bottom-2,1.15,lotus(palette),'village-lotus-pool') + g(right,cy+ry*.48,1.1,lotus(palette)) + g(lx,cy+ry*.5,1.2,lantern(palette)) + g(cx+rx*.5,bottom-25,.9,lotus(palette));
  if (theme.worldFlags.ceramicGarden) body += g(lx,cy+ry*.5,1.15,vase(palette,true) + g(25,6,.8,vase(palette)),'village-pottery-garden') + g(cx,bottom,1,vase(palette)) + g(right,cy+ry*.45,1,lotus(palette));
  if (theme.worldFlags.tradeSails) body += g(lx-7,cy+ry*.46,1.2,sail(palette),'village-trade-sail') + g(right+10,cy+ry*.45,1.1,sail(palette,true)) + g(cx,bottom,1.1,cargo(palette),'village-cargo-quay');
  if (theme.worldFlags.carvedLotus) body += g(lx,cy+ry*.5,1.3,lantern(palette,true) + g(-17,5,.72,lotus(palette)),'village-carved-stone') + g(right,cy+ry*.46,1.3,lantern(palette,true)) + g(cx,bottom,1.15,lotus(palette));
  // Specialization changes the physical scene even when two pupils share a theme.
  if (levels.agriculture) body += g(cx-rx*.35,bottom+1,.65,field(palette,levels.agriculture*2),'village-specialization-farm') + line(`M${n(cx-rx*.52)} ${n(bottom+5)}q35 13 70 0`,palette.water,2+levels.agriculture,'class="village-specialization-channel"');
  if (levels.technology) body += g(cx+rx*.34,bottom,.7,books(palette,levels.technology),'village-specialization-study') + g(cx+rx*.47,bottom,.58,lantern(palette,theme.id==='stonepagoda'));
  if (levels.culture) for (let index = 0; index < levels.culture; index++) body += g(cx-rx*.12+index*rx*.12,bottom+16,.45,lotus(palette),'village-specialization-flowers');
  return body ? `<g class="village-theme-foreground village-theme-${theme.id}" data-village-theme="${theme.id}" pointer-events="none" aria-hidden="true">${body}</g>` : '';
}

export default Object.freeze({ getVillageIdentity, getVillageThemes, validateVillageTheme, selectVillageTheme, villageUnderlayScenery, villageForegroundScenery });
