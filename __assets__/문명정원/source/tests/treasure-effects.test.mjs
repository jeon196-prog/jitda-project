import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import {getTreasureEffect, getTreasureBonuses, TREASURE_EFFECT_CAPS, TREASURE_EFFECT_NOTE} from '../public/game/treasure-effects.mjs';

const item = id => DATA.treasures.find(treasure => treasure.id === id);
const nation = (ids = [], era = 7) => ({era, treasures: ids.map(id => ({id})), avatar: {equipment: {hand: null, head: null}}, exhibits: [null, null, null]});
const freeze = value => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};

test('all forty real treasures have explicit game effects and all twelve existing wearable slots have abilities', () => {
  const before = JSON.stringify(DATA.treasures);
  assert.equal(DATA.treasures.length, 40);
  let wearableCount = 0;
  for (const treasure of DATA.treasures) {
    const effect = getTreasureEffect(treasure);
    assert.ok(effect.power > 0, treasure.id);
    assert.match(effect.connection, /착안한 게임 능력/, treasure.id);
    assert.ok(effect.display.amount > 0, treasure.id);
    assert.equal(effect.display.culture, 3 + 2 * effect.power);
    assert.equal(Boolean(effect.equip), Boolean(treasure.equipSlot), treasure.id);
    if (effect.equip) wearableCount++;
  }
  assert.equal(wearableCount, 12);
  assert.equal(JSON.stringify(DATA.treasures), before);
  assert.match(TREASURE_EFFECT_NOTE, /실제 유물의 가치나 능력을 뜻하지 않아요/);
  assert.equal(getTreasureEffect(item('treasure-bipa')).equip.skill, 'build');
  assert.equal(getTreasureEffect(item('treasure-stone-knife')).display.kind, 'harvest');
  assert.equal(getTreasureEffect(item('treasure-hunminjeongeum')).equip.skill, 'research');
  assert.equal(getTreasureEffect(item('treasure-sangpyeong-coin')).display.kind, 'trade');
});

test('rarity increases strength within an era and each two learning eras add one strength', () => {
  const dagger = item('treasure-bipa');
  for (let era = 0; era <= 7; era++) {
    const effects = ['common', 'rare', 'epic', 'legendary'].map(rarity => getTreasureEffect({...dagger, era, rarity}));
    assert.deepEqual(effects.map(effect => effect.power), [1, 2, 3, 4].map(rank => rank + Math.floor(era / 2)));
    assert.deepEqual(effects.map(effect => effect.equip.amount), effects.map(effect => effect.power));
  }
  assert.equal(getTreasureEffect(item('treasure-bipa')).power, 3);
  assert.equal(getTreasureEffect(item('treasure-jikji')).power, 6);
  assert.equal(getTreasureEffect(item('treasure-daedong-map')).power, 7);
});

test('storage provides no bonus; equipment and display independently activate the same treasure without changing saved state', () => {
  const state = nation(['treasure-bipa', 'treasure-misongri'], 0);
  const stored = getTreasureBonuses(state, DATA);
  assert.equal(stored.equipmentSkills.build, 0);
  assert.equal(stored.exhibitCulture, 0);
  state.avatar.equipment.hand = 'treasure-bipa';
  state.exhibits = ['treasure-bipa', 'treasure-misongri', null];
  freeze(state);
  const before = JSON.stringify(state), bonuses = getTreasureBonuses(state, DATA);
  assert.equal(bonuses.equipmentSkills.build, 3);
  assert.equal(bonuses.buildDiscountPercent, 6);
  assert.equal(bonuses.grainBonus, 2);
  assert.equal(bonuses.exhibitCulture, 16);
  assert.equal(bonuses.equipped[0].slot, 'hand');
  assert.deepEqual(bonuses.exhibited.map(entry => entry.slot), [0, 1]);
  assert.equal(JSON.stringify(state), before);
  assert.equal('xp' in bonuses, false);
  assert.equal('summon' in bonuses, false);
  assert.equal('excavation' in bonuses, false);
});

test('unowned, future, wrong-slot and duplicate IDs cannot manufacture extra effects', () => {
  const state = nation(['treasure-bipa', 'treasure-silla-crown'], 0);
  state.avatar.equipment = {hand: 'treasure-misongri', head: 'treasure-bipa'};
  state.exhibits = ['treasure-bipa', 'treasure-bipa', 'treasure-silla-crown', 'treasure-bipa'];
  const bonuses = getTreasureBonuses(state, DATA);
  assert.deepEqual(bonuses.equipmentSkills, {build: 0, farm: 0, trade: 0, culture: 0, research: 0});
  assert.equal(bonuses.exhibited.length, 1);
  assert.equal(bonuses.exhibitCulture, 9);
  assert.equal(bonuses.buildDiscountPercent, 6);
  state.avatar.equipment = {hand: 'treasure-bipa', head: 'treasure-bipa'};
  assert.equal(getTreasureBonuses(state, DATA).equipped.length, 1);
  state.treasures = [];
  assert.equal(getTreasureBonuses(state, DATA).exhibitCulture, 0);
});

test('all functional display effects have bounded sums while three distinct stands retain their culture values', () => {
  const groups = [
    ['buildDiscountPercent', ['treasure-bipa', 'treasure-sacred-bell', 'treasure-gyeongcheonsa']],
    ['cultureDiscountPercent', ['treasure-baekje-incense', 'treasure-silla-crown', 'treasure-baekje-ornament']],
    ['grainBonus', ['treasure-misongri', 'treasure-stone-knife', 'treasure-fish-flask']],
    ['currencyBonus', ['treasure-jikji', 'treasure-hunminjeongeum', 'treasure-hangul-typewriter']],
    ['merchantBonus', ['treasure-daedong-map', 'treasure-horse-pass', 'treasure-sangpyeong-coin']]
  ];
  for (const [field, ids] of groups) {
    const state = nation(ids);
    state.exhibits = [...ids];
    const bonuses = getTreasureBonuses(state, DATA);
    assert.equal(bonuses[field], TREASURE_EFFECT_CAPS[field], field);
    assert.equal(bonuses.exhibited.length, 3);
    assert.equal(bonuses.exhibitCulture, ids.reduce((total, id) => total + getTreasureEffect(item(id), state).display.culture, 0));
  }
});

test('older treasures grow with the owner era, outfits do not change power, and removal ends active effects', () => {
  const state = nation(['treasure-bipa'], 0);
  state.avatar.equipment.hand = 'treasure-bipa';
  state.exhibits[0] = 'treasure-bipa';
  const before = getTreasureBonuses(state, DATA);
  state.era = 7;
  state.avatar.outfitEra = 1;
  const grown = getTreasureBonuses(state, DATA);
  assert.equal(grown.equipmentSkills.build, before.equipmentSkills.build + 3);
  assert.equal(grown.buildDiscountPercent, 12);
  assert.equal(grown.exhibitCulture, before.exhibitCulture + 6);
  state.avatar.outfitEra = 0;
  assert.deepEqual(getTreasureBonuses(state, DATA), grown);
  state.avatar.equipment.hand = null;
  state.exhibits[0] = null;
  const after = getTreasureBonuses(state, DATA);
  assert.equal(after.equipmentSkills.build, 0);
  assert.equal(after.buildDiscountPercent, 0);
  assert.equal(after.exhibitCulture, 0);
  assert.equal(state.treasures.length, 1);
});

test('missing legacy arrays are harmless and unknown custom catalog items retain only the former three-point exhibit value', () => {
  const neutral = getTreasureEffect({id: 'custom-relic', era: 7, rarity: 'legendary', equipSlot: 'hand'});
  assert.equal(neutral.power, 0);
  assert.equal(neutral.equip, null);
  assert.deepEqual(neutral.display, {kind: 'culture', amount: 0, culture: 3});
  const custom = {id: 'custom-relic', era: 0, rarity: 'legendary', equipSlot: 'hand'};
  const state = nation([custom.id]);
  state.avatar.equipment.hand = custom.id;
  state.exhibits[0] = custom.id;
  const bonuses = getTreasureBonuses(state, {treasures: [custom]});
  assert.equal(bonuses.exhibitCulture, 3);
  assert.equal(bonuses.equipped.length, 0);
  assert.equal(bonuses.cultureDiscountPercent, 0);
  for (const value of [null, {}, {era: 0}, {era: 0, treasures: null, exhibits: null}]) {
    const empty = getTreasureBonuses(value, DATA);
    assert.equal(empty.exhibitCulture, 0);
    assert.equal(empty.equipped.length, 0);
    assert.equal(empty.exhibited.length, 0);
  }
});
