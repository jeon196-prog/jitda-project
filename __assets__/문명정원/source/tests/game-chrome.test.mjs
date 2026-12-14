import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import {createNation, getAvatarProfile, getScore} from '../public/game/civ-engine.mjs';
import {
  gameTopHTML, gameWorldHUD, gameDockHTML, gameQuickMenuHTML,
  gameWindowHTML, resourceKeys, resourceSlotsHTML, gameResourcesHTML
} from '../public/game/game-chrome.mjs';

const fresh = (options = {}) => createNation({nickname: '내 탐험가', nationName: '내 배움나라', ...options}, DATA);
const privateKeys = ['answerHistory', 'questionHistory', 'attempts', 'answers', 'learningLog', 'mastered', 'activity', 'dailyTasks'];

// Match the server's visit response: learning records are removed, while the
// public avatar profile and growth score are computed before those removals.
const publicVisit = (state, playerId = 'friend-2') => {
  const nation = structuredClone(state);
  nation.avatarProfile = getAvatarProfile(state, DATA);
  for (const key of privateKeys) delete nation[key];
  return {
    player: {id: playerId, nickname: state.nickname, nationName: state.nationName},
    nation,
    score: getScore(state, DATA)
  };
};
const world = (options = {}) => gameWorldHUD({
  data: DATA, learningData: DATA, mode: 'class', viewerId: 'viewer-1',
  nation: fresh(), ...options
});
const actions = html => new Set(Array.from(html.matchAll(/data-action="([^"]+)"/g), match => match[1]));
const views = html => new Set(Array.from(html.matchAll(/data-view="([^"]+)"/g), match => match[1]));

test('public visits render without learning records or the viewer’s learning controls', () => {
  const own = fresh();
  own.mastered = DATA.questions.filter(question => question.era === 0).slice(0, 9).map(question => question.id);
  assert.match(world({nation: own}), /class="quest-learning"/, 'the player still has their own learning HUD');

  const friend = fresh({nickname: '친구 탐험가', nationName: '친구의 역사마을', startEra: 2});
  friend.mastered = DATA.questions.slice(0, 12).map(question => question.id);
  friend.exhibits[0] = DATA.treasures[0].id;
  for (const activeCharacterId of [friend.characters[0].id, 'avatar']) {
    friend.activeCharacterId = activeCharacterId;
    const visiting = publicVisit(friend);
    const before = structuredClone(visiting);
    for (const key of privateKeys) assert.equal(Object.hasOwn(visiting.nation, key), false);

    const html = world({nation: own, visiting});
    assert.match(html, /친구의 역사마을/);
    assert.match(html, /class="friend-world-facts"/);
    assert.match(html, /2개의 풍경/);
    assert.match(html, /1명의 인물/);
    assert.match(html, /data-action="era-story"/);
    assert.match(html, /data-read-only="true"/, 'visited treasure details are read only');
    assert.doesNotMatch(html, /class="quest-(?:learning|meter|check|daily)\b/);
    assert.doesNotMatch(html, /오늘의 의뢰|다음 시대를 향한 여정/);
    for (const action of ['learn', 'advance', 'rename', 'staff']) assert.equal(actions(html).has(action), false, action);
    assert.equal(views(html).has('notebook'), false);
    assert.doesNotMatch(html, /NaN|undefined/);
    assert.deepEqual(visiting, before, 'rendering must not restore or mutate private nation fields');
  }
});

test('visit gifts and cheers are available only for another classmate', () => {
  const friend = publicVisit(fresh({nickname: '친구', nationName: '친구나라'}));
  for (const [mode, viewerId, expected] of [
    ['class', 'viewer-1', true],
    ['class', 'friend-2', false],
    ['teacher', null, false],
    ['demo', 'viewer-1', false]
  ]) {
    const available = actions(world({visiting: friend, mode, viewerId}));
    assert.equal(available.has('gift-visit'), expected, `${mode}, viewer ${viewerId}: gift`);
    assert.equal(available.has('visit-cheer'), expected, `${mode}, viewer ${viewerId}: cheer`);
    assert.equal(available.has('leave-visit'), true, 'every visitor can return from the visited nation');
  }
});

test('teacher chrome is safe without a personal nation and keeps player-only menu paths unavailable', () => {
  const top = gameTopHTML({data: DATA, nation: null, shownNation: null, mode: 'teacher', session: {room: {name: '5학년 역사 교실'}}});
  assert.match(top, /선생님의 교실/);
  assert.match(top, /5학년 역사 교실/);
  assert.doesNotMatch(top, /NaN|undefined/);
  assert.equal(actions(top).has('avatar'), false);
  assert.equal(actions(top).has('resources'), false);
  assert.equal(world({nation: null, visiting: null, mode: 'teacher'}), '');

  for (const html of [gameDockHTML({view: 'class', mode: 'teacher', visiting: null}), gameQuickMenuHTML('teacher')]) {
    const destinations = views(html);
    for (const allowed of ['class', 'museum', 'treasures', 'market']) assert.equal(destinations.has(allowed), true, allowed);
    for (const playerOnly of ['garden', 'build', 'characters', 'learn', 'notebook', 'avatar']) assert.equal(destinations.has(playerOnly), false, playerOnly);
  }

  const panel = gameWindowHTML('class', '<p>학급 성장 기록</p>', 'teacher');
  assert.match(panel, /우리 교실로 돌아가기/);
  assert.match(panel, /<button\b[^>]*data-action="close-panel"/);
  assert.match(panel, /aria-label="게임 창 닫기"/);
  assert.match(panel, /학급 성장 기록/);
});

test('the top HUD keeps the viewer’s identity and resources while a friend’s world is shown', () => {
  const own = fresh();
  own.mastered = DATA.questions.slice(0, 8).map(question => question.id);
  own.resources.wood = 1234;
  const friend = fresh({nickname: '먼나라 친구', nationName: '친구의 다른나라', startEra: 7});
  friend.resources.wood = 987654;
  const shownNation = publicVisit(friend).nation;
  const html = gameTopHTML({data: DATA, nation: own, shownNation, mode: 'class', session: null});

  assert.match(html, /내 배움나라/);
  assert.match(html, /Lv\.3 내 탐험가/);
  assert.match(html, /<strong>1,234<\/strong>/);
  assert.doesNotMatch(html, /친구의 다른나라|먼나라 친구|987,654/);
  assert.equal(actions(html).has('avatar'), true);
  assert.equal(actions(html).has('resources'), true);

  const teacherVisit = gameTopHTML({data: DATA, nation: null, shownNation, mode: 'teacher', session: null});
  assert.match(teacherVisit, /친구의 다른나라/);
  assert.equal(actions(teacherVisit).has('avatar'), false);
  assert.equal(actions(teacherVisit).has('resources'), false, 'a teacher has no personal resource inventory');
  assert.doesNotMatch(teacherVisit, /NaN|undefined/);
});

test('late-era inventories show all unlocked currencies once and format missing counts as zero', () => {
  const nation = fresh({startEra: 7});
  nation.resources.wood = 12345;
  delete nation.resources.energy;
  const keys = resourceKeys(DATA, nation);
  assert.equal(keys.length, new Set(keys).size);
  for (const key of ['wood', 'grain', ...DATA.eras.map(era => era.currency), 'summon', 'excavation']) assert.ok(keys.includes(key), key);
  assert.equal(resourceKeys(DATA, fresh()).includes('energy'), false, 'future-era resources remain locked');

  for (const html of [resourceSlotsHTML(DATA, nation), gameResourcesHTML(DATA, nation)]) {
    assert.doesNotMatch(html, /NaN|undefined/);
    assert.match(html, /<strong>12,345<\/strong>/);
    assert.ok(html.includes(`<small>${DATA.resources.energy.name}</small><strong>0</strong>`));
    assert.equal(Array.from(html.matchAll(/class="hud-resource-copy"/g)).length, keys.length);
    for (const key of keys) assert.ok(html.includes(`<small>${DATA.resources[key].name}</small>`), key);
  }
  const storeActions = actions(gameResourcesHTML(DATA, nation));
  assert.equal(storeActions.has('resources'), false, 'resource slots must not reopen the same dialog');
  assert.equal(storeActions.has('resource-keep'), true);
});

test('player, nation and classroom names are escaped in both personal and visited chrome', () => {
  const nation = fresh({nickname: '<b>나</b>&"\'', nationName: '<i>나라</i>&"\''});
  const encodedNickname = '&lt;b&gt;나&lt;/b&gt;&amp;&quot;&#39;';
  const encodedNation = '&lt;i&gt;나라&lt;/i&gt;&amp;&quot;&#39;';
  const visiting = publicVisit(nation);
  for (const html of [
    gameTopHTML({data: DATA, nation, shownNation: null, mode: 'class', session: null}),
    world({nation: null, visiting})
  ]) {
    assert.ok(html.includes(encodedNickname));
    assert.ok(html.includes(encodedNation));
    assert.doesNotMatch(html, /<b>나<\/b>|<i>나라<\/i>/);
  }
  const teacher = gameTopHTML({data: DATA, nation: null, shownNation: null, mode: 'teacher', session: {room: {name: '<script>교실</script>&"\''}}});
  assert.ok(teacher.includes('&lt;script&gt;교실&lt;/script&gt;&amp;&quot;&#39;'));
  assert.doesNotMatch(teacher, /<script>/);
});
