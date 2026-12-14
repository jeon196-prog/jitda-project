import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/game/civ-engine.mjs';
import DATA from '../lib/game-data.mjs';
import {REBIRTH_CONFIG, REBIRTH_TRADITIONS} from '../public/game/rebirth-config.mjs';

const clone = value => JSON.parse(JSON.stringify(value));
const fresh = () => E.createNation({nickname: '가상 계승학생', nationName: '첫 문명'}, DATA);
const currentDay = () => new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
const metadata = (cycle = 1, tradition = 'architect') => ({version: 1, cycle, tradition, lifetimeMastered: 144, lifetimeAnswered: 288, lastRebornAt: new Date().toISOString(), challengesClaimed: [], monuments: []});
function ready() {
  const state = fresh();
  state.era = 7;
  const questions = [...DATA.questions.filter(q => q.era === 7 && (q.learningTrack || 'basic') === 'basic').slice(0, 18), ...DATA.questions.filter(q => q.era < 7 && q.learningTrack !== 'playful').slice(0, 126)];
  state.mastered = questions.map(q => q.id);
  state.attempts = Object.fromEntries(questions.map(q => [q.id, {count: 2, correct: 1, wrong: 1, lastRewardDay: currentDay()}]));
  state.xp = 2880; state.landLevel = 3;
  for (const key of Object.keys(state.resources)) state.resources[key] = 10000;
  state.characters = DATA.characters.filter(c => c.era <= 7).slice(0, 12).map(c => ({id: c.id, level: 1, copies: 1}));
  state.activeCharacterId = state.characters[0].id;
  state.treasures = DATA.treasures.slice(0, 12).map(t => ({id: t.id, foundAt: new Date().toISOString()}));
  state.exhibits = state.treasures.slice(0, 3).map(t => t.id);
  state.cosmetics = {owned: ['e0-outfit', 'e0-accessory', 'e0-pet'], equipped: {outfit: 'e0-outfit', accessory: 'e0-accessory', pet: 'e0-pet'}};
  state.milestonesClaimed = ['quiz12', 'quiz40'];
  state.dailyTasks.claimed = ['quiz3'];
  state.merchantDaily.count = 5;
  state.development.levels = {agriculture: 1, technology: 1, culture: 1};
  assert.deepEqual(E.validateNation(state, DATA), {ok: true, errors: []});
  return state;
}
const reborn = (state, tradition = 'architect', extra = {}) => E.rebirth(state, {tradition, expectedCycle: state.rebirth?.cycle || 0, ...extra}, DATA);

test('next-cycle common benefits exclude the current temporary collector choice',()=>{
  const state=ready();assert.equal(reborn(state,'collector').ok,true);
  const status=E.getRebirthStatus(state,DATA);
  assert.equal(status.nextBonuses.tradition,null);
  assert.equal(status.nextBonuses.characterRarityPercent.epic,13.2);
  assert.equal(status.nextBonuses.characterRarityPercent.legendary,3.8);
  assert.equal(status.bonuses.characterRarityPercent.legendary,3.9);
});

test('pre-v11 state receives no rebirth metadata, bonus or reset by reading and normalization', () => {
  const state = fresh(), before = clone(state);
  const normalized = E.normalizeNation(state, DATA);
  assert.deepEqual(state, before); assert.deepEqual(normalized, before);
  assert.equal(Object.hasOwn(normalized, 'rebirth'), false);
  assert.equal(E.getRebirthStatus(state, DATA).cycle, 0);
  assert.equal(E.getRebirthStatus(state, DATA).eligible, false);
  assert.deepEqual(E.getRebirthBonuses(state).starterResources, {});
  assert.deepEqual(E.getRebirthBonuses(state).characterRarityPercent, {common: 55, rare: 30, epic: 12, legendary: 3});
});

test('rebirth requires last era, 144 different historical answers, and 18 final-era basic answers', () => {
  const state = ready(); assert.equal(E.getRebirthStatus(state, DATA).eligible, true);
  state.era = 6; assert.equal(E.getRebirthStatus(state, DATA).requirements.find(r => r.id === 'era').met, false);
  state.era = 7; state.mastered.pop();
  assert.equal(E.getRebirthStatus(state, DATA).requirements.find(r => r.id === 'mastered').met, false);
  const lastEra = state.mastered.find(id => DATA.questions.find(q => q.id === id)?.era === 7);
  state.mastered = state.mastered.filter(id => id !== lastEra);
  for (const q of DATA.questions.filter(q => q.era < 7 && q.learningTrack !== 'playful' && !state.mastered.includes(q.id)).slice(0, 2)) {state.mastered.push(q.id); state.attempts[q.id] = {count: 1, wrong: 0, correct: 1};}
  assert.equal(E.getRebirthStatus(state, DATA).requirements.find(r => r.id === 'mastered').met, true);
  assert.equal(E.getRebirthStatus(state, DATA).requirements.find(r => r.id === 'final-era-basic').met, false);
});

test('playful answers and repeated answers never substitute for different history mastery', () => {
  const state = ready(); const removed = state.mastered.pop();
  const playful = DATA.questions.find(q => q.learningTrack === 'playful');
  state.mastered.push(playful.id); state.attempts[playful.id] = {count: 100, wrong: 0, correct: 100};
  state.attempts[removed].correct += 100; state.attempts[removed].count += 100;
  assert.equal(E.getRebirthStatus(state, DATA).requirements.find(r => r.id === 'mastered').current, 143);
});

test('invalid rebirth metadata is rejected rather than normalized into a reset', () => {
  for (const invalid of [null, [], {}, {...metadata(), version: 2}, {...metadata(), cycle: 0}, {...metadata(), cycle: -1}, {...metadata(), cycle: 1.5}, {...metadata(), cycle: REBIRTH_CONFIG.maximumCycle + 1}, {...metadata(), tradition: 'free-resources'}, {...metadata(), lifetimeMastered: 300}, {...metadata(), lifetimeAnswered: -1}, {...metadata(), lastRebornAt: 'bad'}, {...metadata(), lastRequestId: '<script>'}]) {
    const state = fresh(); state.rebirth = invalid;
    assert.equal(E.validateNation(state, DATA).ok, false, JSON.stringify(invalid));
    assert.deepEqual(E.normalizeNation(state, DATA).rebirth, invalid);
  }
});

test('failed, stale, malformed, or unqualified rebirth is wholly non-mutating', () => {
  for (const options of [{tradition: 'architect'}, {tradition: 'architect', expectedCycle: 1}, {tradition: 'unknown', expectedCycle: 0}, {tradition: 'architect', expectedCycle: 0, keepFace: 'true'}, {tradition: 'architect', expectedCycle: 0, nationName: ''}, {tradition: 'architect', expectedCycle: 0, nationName: '가'.repeat(25)}]) {
    const state = ready(), before = clone(state);
    assert.equal(E.rebirth(state, options, DATA).ok, false);
    assert.deepEqual(state, before);
  }
  const state = fresh(), before = clone(state);
  assert.equal(reborn(state).ok, false); assert.deepEqual(state, before);
});

test('new cycle resets the entire current economy, collection, land, wardrobe, learning and reward books', () => {
  const state = ready(), old = clone(state);
  const result = reborn(state, 'architect', {nationName: '두 번째 나라'});
  assert.equal(result.ok, true, result.message); assert.equal(result.cycle, 1);
  const baseline = fresh();
  for (const key of ['era', 'landLevel', 'buildings', 'nextBuildingId', 'treasures', 'exhibits', 'characters', 'activeCharacterId', 'villageCharacterIds', 'mastered', 'attempts', 'xp', 'drawCount', 'pityRare', 'pityEpic', 'pityLegendary', 'lastSummonedId', 'avatar', 'cosmetics', 'cosmeticStudy', 'dailyTasks', 'milestonesClaimed', 'merchantDaily', 'development', 'production', 'hiddenMissions', 'legacyScenarioResearch', 'scenarioProgress', 'scenarioRewards', 'scenarioAccess']) assert.deepEqual(state[key], baseline[key], `reset ${key}`);
  assert.equal(state.nickname, old.nickname); assert.equal(state.nationName, '두 번째 나라');
  assert.deepEqual(state.resources, {...baseline.resources, wood: 200, grain: 145, summon: 9, excavation: 6});
  assert.equal(state.rebirth.lifetimeMastered, 144); assert.equal(state.rebirth.lifetimeAnswered, 288);
  assert.deepEqual(E.validateNation(state, DATA), {ok: true, errors: []});
});

test('face retention is explicit and copies only the validated face, not old clothes or treasure equipment', () => {
  const face = {version: 1, width: 64, height: 64, palette: ['#aabbcc'], pixels: Buffer.alloc(4096).toString('base64')};
  const state = ready(); state.avatar.photoFace = clone(face); state.avatar.outfitColor = 'coral';
  assert.equal(reborn(state, 'collector', {keepFace: true}).ok, true);
  assert.deepEqual(state.avatar.photoFace, face); assert.notEqual(state.avatar.photoFace, face);
  assert.equal(state.avatar.outfitColor, E.DEFAULT_AVATAR.outfitColor);
  const reset = ready(); reset.avatar.photoFace = clone(face);
  assert.equal(reborn(reset).ok, true); assert.equal(reset.avatar.photoFace, undefined);
});

test('archives are detached minimal town records without authentication, face, resources or learning IDs', () => {
  const state = ready(); state.secretToken = 'NEVER_PUBLISH'; state.avatar.equipment.privateNote = 'NEVER_PUBLISH';
  const old = clone(state), result = reborn(state), archive = clone(result.archive);
  assert.equal(result.archive.cycle, 0); assert.equal(result.archive.createdAt, old.createdAt);
  assert.equal(result.archive.summary.masteredCount, 144); assert.equal(result.archive.summary.answeredCount, 288);
  assert.deepEqual(result.archive.snapshot.buildings, old.buildings.map(({uid,id,x,y,level}) => ({uid,id,x,y,level})));
  assert.equal(JSON.stringify(archive).includes('NEVER_PUBLISH'), false);
  assert.equal(result.archive.snapshot.avatarProfile.level, E.getAvatarProfile(old, DATA).level);
  for (const key of ['mastered', 'attempts', 'resources', 'activity', 'photoFace', 'secretToken', 'production', 'paidCost']) assert.equal(Object.hasOwn(archive.snapshot, key), false);
  state.buildings[0].level = 3; state.avatar.hair = 'brown'; state.treasures.push({id: 'dummy'});
  assert.deepEqual(result.archive, archive);
});

test('per-cycle luck bonuses cap at five, including collector boosts, with exact grade totals', () => {
  const state = fresh(); state.rebirth = metadata(1, 'architect');
  assert.deepEqual(E.getRebirthBonuses(state).characterRarityPercent, {common: 53, rare: 31, epic: 12.6, legendary: 3.4});
  state.rebirth = metadata(5, 'collector');
  const capped = E.getRebirthBonuses(state);
  assert.deepEqual(capped.characterRarityPercent, {common: 43.5, rare: 35, epic: 16, legendary: 5.5});
  assert.equal(Object.values(capped.characterRarityPercent).reduce((a,b) => a+b, 0), 100);
  state.rebirth = metadata(1000, 'collector');
  assert.deepEqual(E.getRebirthBonuses(state).characterRarityPercent, capped.characterRarityPercent);
  assert.deepEqual(E.getRebirthBonuses(state).starterResources, {wood: 180, grain: 135, summon: 3, excavation: 3});
});

test('character draws actually use boosted probabilities and retain the 10/30/60 pity guarantees', () => {
  const state = fresh(); state.resources.summon = 1000; state.rebirth = metadata(5, 'collector');
  let values = [.44, 0];
  const boosted = E.summon(state, DATA, {random: () => values.shift()});
  assert.equal(boosted.ok, true); assert.equal(boosted.rarity, 'rare');
  const original = fresh(); original.resources.summon = 1000; values = [.44, 0];
  assert.equal(E.summon(original, DATA, {random: () => values.shift()}).rarity, 'common');
  for (const [counter, drawCount, expected] of [['pityRare',9,'rare'], ['pityEpic',29,'epic'], ['pityLegendary',59,'legendary']]) {
    const tested = fresh(); tested.rebirth = metadata(1, 'collector'); tested.drawCount = drawCount; tested[counter] = drawCount;
    const odds = E.getCharacterDrawOdds(tested, DATA);
    assert.equal(odds.minimumRarity, expected);
    assert.ok(odds.rarities.filter(r => E.RARITIES.indexOf(r.rarity) < E.RARITIES.indexOf(expected)).every(r => r.percent === 0));
    const result = E.summon(tested, DATA, {random: () => 0});
    assert.equal(result.ok, true, result.message); assert.equal(result.rarity, expected);
  }
});

test('treasures remain uniform in cycle zero, become grade weighted after rebirth, and never duplicate', () => {
  const state = fresh(); state.era = 1;
  const base = E.getTreasureDrawOdds(state, DATA), pool = DATA.treasures.filter(t => t.era === 1);
  for (const row of base.rarities) assert.ok(Math.abs(row.percent - pool.filter(t => t.rarity === row.rarity).length / pool.length * 100) < 1e-6);
  state.rebirth = metadata(5, 'collector'); state.resources.excavation = 10000;
  const boosted = E.getTreasureDrawOdds(state, DATA);
  assert.ok(boosted.rarities.find(r => r.rarity === 'legendary').percent > base.rarities.find(r => r.rarity === 'legendary').percent);
  for (let i = 0; i < pool.length; i++) assert.equal(E.excavate(state, {}, DATA, {random: () => .9}).ok, true);
  assert.equal(new Set(state.treasures.map(t => t.id)).size, pool.length);
  const before = clone(state); assert.equal(E.excavate(state, {}, DATA).ok, false); assert.deepEqual(state, before);
  assert.equal(E.excavate(state, {era: 0}, DATA).ok, false);
  assert.equal(E.summon(state, DATA, {era: 0}).ok, false);
});

test('architecture discount changes actual costs while respecting the existing total discount cap', () => {
  const original = fresh(), inherited = fresh(); inherited.rebirth = metadata(1, 'architect');
  const base = E.getBuildingCost(original, 'hut', DATA), boosted = E.getBuildingCost(inherited, 'hut', DATA);
  assert.equal(boosted.rebirthDiscountPercent, 5); assert.ok(boosted.discount > base.discount);
  assert.ok(boosted.cost.wood < base.cost.wood);
  const built = E.build(inherited, {buildingId: 'hut', x: 0, y: 0}, DATA);
  assert.equal(built.ok, true); assert.equal(built.cost.wood, boosted.cost.wood);
  inherited.development.levels = {agriculture: 3, technology: 3, culture: 3};
  const highest = DATA.characters.filter(c => c.era === 0).sort((a,b) => b.skills.build-a.skills.build)[0];
  const owned = inherited.characters.find(c => c.id === highest.id);
  if (owned) {owned.copies = 12; owned.level = 5;}
  else inherited.characters.push({id: highest.id, copies: 12, level: 5});
  const quote = E.getBuildingCost(inherited, 'hut', DATA, {characterId: highest.id});
  assert.ok(quote.discountPercent <= 35);
});

test('merchant tradition permits six actual exchanges and rejects the seventh without payment', () => {
  const state = fresh(); state.rebirth = metadata(1, 'merchant'); state.resources.wood = 1000;
  assert.equal(E.getMerchantOffers(state, DATA).limit, 6);
  for (let i = 0; i < 6; i++) assert.equal(E.tradeMerchant(state, {offerId: 'wood-grain'}, DATA).ok, true);
  assert.equal(E.getMerchantOffers(state, DATA).remaining, 0);
  const before = clone(state); assert.equal(E.tradeMerchant(state, {offerId: 'wood-grain'}, DATA).ok, false); assert.deepEqual(state, before);
  assert.deepEqual(E.validateNation(state, DATA), {ok: true, errors: []});
});

test('same-cycle duplicate study pays no reward, but a deliberately reborn cycle can earn its own first reward', () => {
  const state = ready(), question = DATA.questions.find(q => q.era === 0 && state.mastered.includes(q.id) && (q.learningTrack || 'basic') === 'basic');
  const duplicate = E.answerQuestion(state, {questionId: question.id, choice: question.answer}, DATA);
  assert.equal(duplicate.ok, true); assert.deepEqual(duplicate.reward, {});
  assert.equal(reborn(state).ok, true);
  const first = E.answerQuestion(state, {questionId: question.id, choice: question.answer}, DATA);
  assert.equal(first.ok, true); assert.equal(first.firstCorrect, true); assert.equal(first.rewardType, 'first');
  const resources = clone(state.resources);
  assert.deepEqual(E.answerQuestion(state, {questionId: question.id, choice: question.answer}, DATA).reward, {});
  assert.deepEqual(state.resources, resources);
});

test('all four traditions are valid, cycle prerequisites restart, and stale rebirth cannot repeat its grant', () => {
  for (const {id} of REBIRTH_TRADITIONS) {
    const state = ready(); const result = reborn(state, id);
    assert.equal(result.ok, true, id); assert.equal(state.rebirth.tradition, id);
    assert.equal(E.getRebirthStatus(state, DATA).eligible, false);
    const before = clone(state); assert.equal(E.rebirth(state, {tradition: id, expectedCycle: 0}, DATA).ok, false); assert.deepEqual(state, before);
  }
});

test('a second rebirth aggregates closed-cycle statistics, carries monuments and clears only current challenge claims', () => {
  const state = ready(); state.rebirth = metadata(1, 'merchant');
  state.rebirth.monuments = ['lantern']; state.rebirth.challengesClaimed = ['new-roots'];
  const result = reborn(state, 'producer');
  assert.equal(result.ok, true, result.message); assert.equal(state.rebirth.cycle, 2);
  assert.equal(state.rebirth.lifetimeMastered, 288); assert.equal(state.rebirth.lifetimeAnswered, 576);
  assert.deepEqual(state.rebirth.monuments, ['lantern']); assert.deepEqual(state.rebirth.challengesClaimed, []);
  assert.equal(result.archive.cycle, 1); assert.equal(result.archive.tradition, 'merchant');
  assert.deepEqual(result.archive.snapshot.rebirth, {cycle: 1, monuments: ['lantern']});
  assert.equal(E.getRebirthBonuses(state).productionDiscountPercent, 10);
});

test('the published treasure probability weights drive actual item intervals, not only the odds display', () => {
  const state = fresh(); state.era = 1; state.rebirth = metadata(5, 'collector');
  const pool = DATA.treasures.filter(t => t.era === 1);
  const odds = E.getTreasureDrawOdds(state, DATA);
  let previous = 0;
  for (const treasure of pool) {
    const grade = odds.rarities.find(row => row.rarity === treasure.rarity);
    const itemPercent = grade.percent / grade.remaining;
    const copy = clone(state), roll = (previous + itemPercent / 2) / 100;
    const result = E.excavate(copy, {}, DATA, {random: () => roll});
    assert.equal(result.ok, true, result.message); assert.equal(result.treasureId, treasure.id);
    previous += itemPercent;
  }
});
