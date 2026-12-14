import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../public/game/civ-engine.mjs';
import DATA from '../lib/game-data.mjs';
import { getVillageIdentity, getVillageThemes, validateVillageTheme, selectVillageTheme, villageUnderlayScenery, villageForegroundScenery } from '../public/game/village-identity.mjs';
import { worldUnderlay, worldForeground, terrainTile } from '../public/game/world-art.mjs';
import { worldLayout } from '../public/game/world-layout.mjs';

const fresh = (era = 7) => E.createNation({ nickname: '가상 풍경 연구자', nationName: '검증 정원', startEra: era }, DATA);
function addBuilding(state, id) { state.buildings.push({ uid: `b${state.nextBuildingId++}`, id, x: 0, y: state.buildings.length-2, level: 1, paidCost: {} }); }
const signatures = { goguryeo: 'gwanggaeto-stele', starlight: 'observatory', lotus: 'dabotap', celadon: 'kiln', maritime: 'harbor', stonepagoda: 'treasure-gyeongcheonsa-replica' };
function themed(id, landLevel = 0) {
  const state = fresh(); state.landLevel = landLevel;
  addBuilding(state, signatures[id]);
  if (id === 'stonepagoda') state.treasures.push({ id: 'treasure-gyeongcheonsa', foundAt: '2026-10-20T00:00:00.000Z' });
  return state;
}

test('an undiscovered village exposes only auto/base, never locked theme identities, counts or conditions', () => {
  const state = fresh(0), before = JSON.stringify(state), themes = getVillageThemes(state, DATA);
  assert.deepEqual(themes.map(theme => theme.id), ['auto', 'base']);
  const text = JSON.stringify(themes);
  for (const word of ['고구려', '경천', '별빛', 'gwanggaeto', 'treasure-gyeongcheonsa', 'buildingIds', 'required', 'locked', 'remaining']) assert.equal(text.includes(word), false, word);
  assert.equal(getVillageIdentity(state, DATA).id, 'base');
  assert.equal(JSON.stringify(state), before);
});

test('each discovered signature building changes the automatic physical village identity', () => {
  for (const [id, buildingId] of Object.entries(signatures)) {
    const state = themed(id), profile = getVillageIdentity(state, DATA);
    assert.equal(profile.id, id);
    assert.equal(profile.sourceBuildingId, buildingId);
    assert.equal(getVillageThemes(state, DATA).some(theme => theme.id === id), true);
  }
});

test('the artifact replica scene is hidden until both discovery and the physical replica exist', () => {
  const state = fresh(); addBuilding(state, signatures.stonepagoda);
  assert.equal(getVillageIdentity(state, DATA).id, 'base');
  assert.equal(JSON.stringify(getVillageThemes(state, DATA)).includes('경천'), false);
  state.treasures.push({ id: 'treasure-gyeongcheonsa', foundAt: '2026-10-20T00:00:00.000Z' });
  assert.equal(getVillageIdentity(state, DATA).id, 'stonepagoda');
  state.buildings.pop();
  assert.equal(getVillageIdentity(state, DATA).id, 'base');
});

test('future or unregistered buildings do not reveal a theme through a malformed projection', () => {
  const state = fresh(0); addBuilding(state, 'gwanggaeto-stele');
  assert.deepEqual(getVillageThemes(state, DATA).map(theme => theme.id), ['auto', 'base']);
  state.era = 7;
  assert.equal(getVillageIdentity(state, { ...DATA, buildings: DATA.buildings.filter(item => item.id !== 'gwanggaeto-stele') }).id, 'base');
});

test('automatic identity follows the latest built signature; moving buildings never changes its order', () => {
  const state = themed('goguryeo'); addBuilding(state, 'observatory');
  assert.equal(getVillageIdentity(state, DATA).id, 'starlight');
  state.buildings.at(-1).x = 8; state.buildings.at(-1).y = 8;
  assert.equal(getVillageIdentity(state, DATA).id, 'starlight');
  addBuilding(state, 'flower');
  assert.equal(getVillageIdentity(state, DATA).id, 'starlight');
});

test('manual selection uses owned themes only, preserves every game record and survives JSON reload', () => {
  const state = themed('goguryeo'); addBuilding(state, 'observatory');
  const before = cloneWithoutTheme(state);
  assert.equal(selectVillageTheme(state, { themeId: 'maritime' }, DATA).ok, false);
  assert.equal(selectVillageTheme(state, { themeId: 'goguryeo' }, DATA).ok, true);
  assert.equal(getVillageIdentity(state, DATA).id, 'goguryeo');
  assert.deepEqual(cloneWithoutTheme(state), before);
  assert.equal(getVillageIdentity(JSON.parse(JSON.stringify(state)), DATA).id, 'goguryeo');
  assert.equal(selectVillageTheme(state, { themeId: 'base' }, DATA).ok, true);
  assert.equal(getVillageIdentity(state, DATA).id, 'base');
});
function cloneWithoutTheme(state) { const clone = JSON.parse(JSON.stringify(state)); delete clone.villageThemeId; return clone; }

test('removing a selected signature falls back safely while preserving the stored preference', () => {
  const state = themed('goguryeo'); addBuilding(state, 'observatory');
  assert.equal(selectVillageTheme(state, { themeId: 'goguryeo' }, DATA).ok, true);
  state.buildings = state.buildings.filter(item => item.id !== 'gwanggaeto-stele');
  assert.equal(validateVillageTheme(state, DATA).ok, true);
  const profile = getVillageIdentity(state, DATA);
  assert.equal(state.villageThemeId, 'goguryeo');
  assert.equal(profile.selectionAvailable, false);
  assert.equal(profile.id, 'starlight');
  assert.equal(getVillageThemes(state, DATA).some(theme => theme.id === 'goguryeo'), false);
});

test('unknown injected theme values are rejected and never become SVG attributes', () => {
  const state = fresh(); state.villageThemeId = '\"><script>alert(1)</script>';
  assert.equal(validateVillageTheme(state, DATA).ok, false);
  assert.equal(selectVillageTheme(state, { themeId: 'base' }, DATA).ok, false);
  const markup = villageUnderlayScenery(worldLayout(state), { id: state.villageThemeId, palette: { water: '\"><script>' } });
  assert.equal(markup.includes('script'), false);
});

test('all six themes have distinct deterministic SVG props without touching tile geometry at four land sizes', () => {
  for (let landLevel = 0; landLevel <= 3; landLevel++) {
    const rendered = new Set();
    for (const id of Object.keys(signatures)) {
      const state = themed(id, landLevel), before = JSON.stringify(state), profile = getVillageIdentity(state, DATA), layout = worldLayout(state);
      const options = { era: state.era, development: 2, identity: profile };
      const under = worldUnderlay(layout, options), front = worldForeground(layout, options);
      assert.equal(under, worldUnderlay(layout, options));
      assert.equal(front, worldForeground(layout, options));
      assert.match(under, new RegExp(`data-village-theme="${id}"`));
      assert.match(front, /village-theme-foreground/);
      assert.equal(/NaN|undefined|Infinity|foreignObject|<script|onclick=/.test(under + front), false, id);
      assert.equal((under + front).includes('data-building-uid'), false);
      assert.equal(JSON.stringify(state), before);
      assert.equal(terrainTile(2, 4), terrainTile(2, 4));
      rendered.add(villageForegroundScenery(layout, profile));
    }
    assert.equal(rendered.size, 6);
  }
});

test('the old world API remains valid and base scenery preserves the existing era/development layers', () => {
  const state = fresh(), layout = worldLayout(state), identity = getVillageIdentity(state, DATA);
  assert.equal(worldUnderlay(layout, { era: 3, development: 2 }), worldUnderlay(layout, { era: 3, development: 2, identity }));
  assert.equal(worldForeground(layout, { era: 3, development: 2 }), worldForeground(layout, { era: 3, development: 2, identity }));
  assert.match(worldForeground(layout, { era: 3, development: 2, identity }), /data-development="2" data-era="3"/);
  assert.equal(terrainTile(2, 4), terrainTile(2, 4, { identity }));
  const themedTile = terrainTile(2, 4, { identity: getVillageIdentity(themed('starlight'), DATA) });
  assert.notEqual(themedTile, terrainTile(2, 4));
  assert.equal(themedTile.match(/d="M0 -17 34 0 0 17 -34 0Z"/)[0], terrainTile(2, 4).match(/d="M0 -17 34 0 0 17 -34 0Z"/)[0]);
});

test('different city specializations create different farms, canals, studies and flowers in the same theme', () => {
  const state = themed('goguryeo'), layout = worldLayout(state), scenes = [];
  for (const [track, level] of [['agriculture', 3], ['technology', 3], ['culture', 3]]) {
    state.development.levels = { agriculture: 0, technology: 0, culture: 0, [track]: level };
    scenes.push(villageForegroundScenery(layout, getVillageIdentity(state, DATA)));
  }
  assert.equal(new Set(scenes).size, 3);
  assert.match(scenes[0], /village-specialization-farm/);
  assert.match(scenes[0], /village-specialization-channel/);
  assert.match(scenes[1], /village-specialization-study/);
  assert.match(scenes[2], /village-specialization-flowers/);
  const css = readFileSync(new URL('../public/game/village-identity.css', import.meta.url), 'utf8');
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /pointer-events:none/);
});

test('friend projections keep specialization scenery from public aggregate levels without private ledgers', () => {
  const state = themed('maritime');
  state.development.levels = { agriculture: 1, technology: 2, culture: 3 };
  const before = getVillageIdentity(state, DATA);
  state.villageDevelopmentLevels = { ...state.development.levels };
  delete state.development; delete state.production;
  const projected = getVillageIdentity(state, DATA);
  assert.deepEqual(projected.developmentLevels, before.developmentLevels);
  assert.equal(projected.id, before.id);
});
