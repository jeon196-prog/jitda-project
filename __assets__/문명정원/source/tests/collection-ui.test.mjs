import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import {createNation} from '../public/game/civ-engine.mjs';
import {
  treasureUsage, treasureScreenHTML, treasureDetailHTML,
  exhibitionHTML, exhibitSlotPickerHTML
} from '../public/game/collection-ui.mjs';

const sword = DATA.treasures.find(item => item.id === 'treasure-bipa');
const crown = DATA.treasures.find(item => item.id === 'treasure-silla-crown');
const jar = DATA.treasures.find(item => item.id === 'treasure-misongri');
const knife = DATA.treasures.find(item => item.id === 'treasure-stone-knife');
const owned = [sword, crown, jar, knife];
const fresh = () => {
  const nation = createNation({nickname: '탐험가', nationName: '배움나라'}, DATA);
  nation.treasures = owned.map(item => ({id: item.id}));
  nation.exhibits = [sword.id, jar.id, null];
  nation.avatar.equipment.hand = sword.id;
  return nation;
};
const buttons = html => Array.from(html.matchAll(/<button\b[^>]*>/g), match => match[0]);
const actionButtons = (html, action) => buttons(html).filter(tag => tag.includes(`data-action="${action}"`));
const cardIds = html => buttons(html)
  .filter(tag => /class="treasure-card(?: |")/.test(tag))
  .map(tag => tag.match(/data-id="([^"]+)"/)[1]);
const escaped = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));

test('all treasures are displayable; only hand and head slots permit wearing', () => {
  assert.equal(DATA.treasures.length, 40);
  assert.ok(DATA.treasures.every(item => treasureUsage(item).displayable));
  assert.equal(DATA.treasures.filter(item => treasureUsage(item).wearable).length, 12);
  assert.deepEqual(treasureUsage(sword), {
    displayable: true, wearable: true, equipSlot: 'hand', label: '손에 착용 · 마을 전시'
  });
  assert.equal(treasureUsage(crown).label, '머리에 착용 · 마을 전시');
  assert.equal(treasureUsage(jar).label, '마을 전시용');
  assert.equal(treasureUsage({equipSlot: 'body'}).wearable, false);
});

test('every catalog filter shows discovered items only, including read-only mode', () => {
  const nation = fresh();
  const screen = filter => treasureScreenHTML({data: DATA, nation, filter});
  assert.deepEqual(new Set(cardIds(screen('owned'))), new Set(owned.map(item => item.id)));
  assert.deepEqual(new Set(cardIds(screen('wearable'))), new Set([sword.id, crown.id]));
  assert.deepEqual(new Set(cardIds(screen('display-only'))), new Set([jar.id, knife.id]));
  assert.deepEqual(new Set(cardIds(screen('all'))),new Set(owned.map(item=>item.id)));
  assert.deepEqual(new Set(cardIds(screen('era'))), new Set(owned.filter(item => item.era === 0).map(item => item.id)));
  const teacher = treasureScreenHTML({data: DATA, nation: null, filter: 'all', readOnly: true});
  assert.equal(cardIds(teacher).length, 0);
  assert.doesNotMatch(teacher, /data-filter="(?:owned|wearable|display-only)"/);
});

test('wearing and displaying are visible together and retain their independent actions', () => {
  const nation = fresh();
  const detail = treasureDetailHTML({data: DATA, nation, id: sword.id});
  assert.match(detail, /착용 중/);
  assert.match(detail, /1번 전시 중/);
  assert.match(detail, /게임용 복제품/);
  assert.equal(actionButtons(detail, 'unequip').length, 1);
  assert.match(actionButtons(detail, 'unequip')[0], /data-slot="hand"/);
  assert.equal(actionButtons(detail, 'equip').length, 0);
  assert.equal(actionButtons(detail, 'exhibit').length, 3);
  assert.match(actionButtons(detail, 'view-exhibition')[0], /data-slot="0"/);
  const unworn = treasureDetailHTML({data: DATA, nation, id: crown.id});
  assert.match(actionButtons(unworn, 'equip')[0], /data-slot="head"/);
  assert.match(unworn, />착용하기<\/button>/);
});

test('display-only treasures have no wear or unwear action', () => {
  const html = treasureDetailHTML({data: DATA, nation: fresh(), id: jar.id});
  assert.match(html, /마을 전시용/);
  assert.equal(actionButtons(html, 'equip').length, 0);
  assert.equal(actionButtons(html, 'unequip').length, 0);
  assert.equal(actionButtons(html, 'exhibit').length, 3);
});

test('visitor details show history and exhibition focus without modification controls', () => {
  const nation = fresh();
  const before = structuredClone(nation);
  const html = treasureDetailHTML({data: DATA, nation, id: jar.id, readOnly: true});
  for (const action of ['equip', 'unequip', 'exhibit', 'unexhibit', 'exhibit-picker']) {
    assert.equal(actionButtons(html, action).length, 0, action);
  }
  assert.match(actionButtons(html, 'view-exhibition')[0], /data-slot="1"/);
  assert.ok(html.includes(escaped(jar.fact)));
  assert.ok(html.includes(escaped(jar.thinkQuestion)));
  assert.ok(html.includes(escaped(jar.source.url)));
  assert.deepEqual(nation, before);
});

test('own empty exhibition slots open the chooser; visitor empty slots are inert', () => {
  const nation = fresh();
  const own = exhibitionHTML({data: DATA, nation});
  assert.equal(actionButtons(own, 'exhibit-picker').length, 1);
  assert.match(actionButtons(own, 'exhibit-picker')[0], /data-slot="2"/);
  const visitor = exhibitionHTML({data: DATA, nation, readOnly: true});
  assert.equal(actionButtons(visitor, 'exhibit-picker').length, 0);
  assert.equal(actionButtons(visitor, 'view-exhibition').length, 1);
  assert.ok(actionButtons(visitor, 'treasure-info').every(tag => tag.includes('data-read-only="true"')));
});

test('the chooser only offers owned treasures, disables the current one, and explains moves', () => {
  const nation = fresh();
  const before = structuredClone(nation);
  const html = exhibitSlotPickerHTML({data: DATA, nation, slot: 1});
  const choices = actionButtons(html, 'exhibit');
  assert.equal(choices.length, owned.length);
  assert.ok(choices.every(tag => tag.includes('data-slot="1"')));
  assert.match(choices.find(tag => tag.includes(`data-id="${jar.id}"`)), /\bdisabled\b/);
  assert.doesNotMatch(choices.find(tag => tag.includes(`data-id="${sword.id}"`)), /\bdisabled\b/);
  assert.match(html, /1번에서 2번으로 옮기기/);
  assert.match(html, /1번 자리는 비워져요/);
  assert.match(html, /전시는 무료예요/);
  assert.deepEqual(nation, before);
  assert.equal(actionButtons(exhibitSlotPickerHTML({data: DATA, nation, slot: 7}), 'exhibit').length, 0);
});

test('the museum keeps historical content and excavation requirements intact', () => {
  const nation = fresh();
  for (const item of DATA.treasures) {
    nation.treasures=[{id:item.id}];
    const html = treasureDetailHTML({data: DATA, nation, id: item.id});
    assert.ok(html.includes(escaped(item.fact)), item.id);
    assert.ok(html.includes(escaped(item.thinkQuestion)), item.id);
    assert.ok(html.includes(escaped(item.source.url)), item.id);
  }
  nation.treasures=owned.map(item=>({id:item.id}));
  nation.resources.excavation = 2;
  let html = treasureScreenHTML({data: DATA, nation, era: 0});
  assert.match(actionButtons(html, 'excavate')[0], /\bdisabled\b/);
  assert.match(html, /도장 3개로 현재 시대의 아직 없는 보물 한 점/);
  nation.resources.excavation = 3;
  html = treasureScreenHTML({data: DATA, nation, era: 0});
  assert.doesNotMatch(actionButtons(html, 'excavate')[0], /\bdisabled\b/);
  html = treasureScreenHTML({data: DATA, nation, era: 2});
  assert.match(actionButtons(html, 'excavate')[0], /\bdisabled\b/);
});
