import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import {createNation} from '../public/game/civ-engine.mjs';
import {atlasHTML, atlasLandSize, atlasMembers, atlasNationSVG} from '../public/game/world-atlas.mjs';

const fresh = (options = {}) => createNation({nickname:'내 탐험가',nationName:'나의 배움나라',...options}, DATA);
const summary = (options = {}) => ({
  id:'friend-1',nickname:'친구 탐험가',nationName:'친구의 작은 나라',era:0,
  landLevel:0,landSize:9,buildingCount:2,treasureCount:4,exhibitCount:1,
  landmarks:[{kind:'hut',level:1},{kind:'farm',level:1}],...options
});
const html = options => atlasHTML({data:DATA,mode:'class',viewerId:'my-player',...options});
const nationButtons = value => [...value.matchAll(/<button\b[^>]*class="atlas-nation\b[^>]*>/g)].map(match => match[0]);
const actions = value => new Set([...value.matchAll(/data-action="([^"]+)"/g)].map(match => match[1]));

test('every era preserves exact land side and area ratios in a shared coordinate system', () => {
  const landSizes = [9,11,13,15];
  for(let era = 0; era < 8; era++) {
    const images = landSizes.map((landSize,landLevel) => atlasNationSVG(summary({era,landSize,landLevel}),DATA));
    const viewBoxes = images.map(image => image.match(/viewBox="([^"]+)"/)[1]);
    const shapes = images.map(image => image.match(/class="atlas-ground" d="([^"]+)"/)[1]);
    const scales = images.map(image => Number(image.match(/data-land-scale="([^"]+)"/)[1]));
    assert.equal(new Set(viewBoxes).size,1,'all countries share one viewport');
    assert.equal(new Set(shapes).size,1,'the ground shape is a uniformly scaled common diamond');
    for(let index = 0; index < landSizes.length; index++) {
      const side = landSizes[index];
      assert.equal(scales[index],side/15);
      assert.ok(Math.abs(scales[index]**2/(scales[0]**2) - side**2/81) < 1e-12);
      assert.match(images[index],new RegExp(`data-land-size="${side}" data-land-area="${side*side}"`));
      assert.match(images[index],new RegExp(`data-era="${era}"`));
      assert.doesNotMatch(images[index],/NaN|undefined|Infinity/);
    }
  }
  assert.deepEqual([0,1,2,3].map(landLevel => atlasLandSize({landLevel})),landSizes);
  assert.equal(atlasLandSize({landSize:225,landLevel:3}),15,'tile count is never mistaken for side length');
  assert.equal(atlasLandSize({landSize:NaN,landLevel:-12}),9);
  assert.equal(atlasLandSize({landLevel:Infinity}),9);
});

test('current own nation replaces its cached class entry without duplicates or state mutation', () => {
  const nation = fresh();
  nation.landLevel = 3;
  nation.era = 5;
  nation.exhibits = [DATA.treasures[0].id,null,null];
  const board = {room:{name:'우리 역사 교실'},members:[summary(),summary({id:'my-player',nationName:'예전 이름',landSize:9}),summary({id:'friend-1'})]};
  const before = structuredClone({nation,board});
  const members = atlasMembers({data:DATA,nation,board,mode:'class',viewerId:'my-player'});
  assert.equal(members.length,2);
  assert.equal(members[0].id,'my-player');
  assert.equal(members[0].own,true);
  assert.equal(members[0].nationName,'나의 배움나라');
  assert.equal(members[0].landSize,15);
  assert.equal(members[0].buildingCount,nation.buildings.length);
  assert.equal(members[0].exhibitCount,1);
  assert.equal(members[1].own,false);
  const rendered = html({nation,board});
  assert.equal(nationButtons(rendered).length,2);
  assert.equal(nationButtons(rendered).filter(button => button.includes('data-own="true"')).length,1);
  assert.doesNotMatch(rendered,/예전 이름/);
  assert.deepEqual({nation,board},before);
});

test('demo shows only the real local nation; teacher and empty classrooms invent no nations', () => {
  const nation = fresh();
  const staleBoard = {members:[summary()]};
  const demo = html({nation,board:staleBoard,mode:'demo',viewerId:null});
  assert.equal(nationButtons(demo).length,1);
  assert.match(demo,/data-id="__atlas_own__" data-own="true"/);
  assert.equal(actions(demo).has('atlas-join'),true);
  assert.doesNotMatch(demo,/친구 탐험가/);
  const teacher = html({nation,board:{members:[]},mode:'teacher'});
  assert.equal(nationButtons(teacher).length,0);
  assert.equal(actions(teacher).has('atlas-join'),false);
  assert.match(teacher,/학생들이 학급에 들어오면/);
  const empty = html({nation:null,board:{members:[]}});
  assert.equal(nationButtons(empty).length,0);
  assert.equal(actions(empty).has('atlas-join'),true);
  assert.match(empty,/첫 번째 나라를 기다리는 바다/);
});

test('public summaries and incomplete data never require private learning records', () => {
  const records = [summary(),{id:'minimal'},null,{nickname:'no-id'},summary({id:'bad-numbers',era:NaN,landLevel:Infinity,landSize:undefined,buildingCount:Infinity,exhibitCount:-1,landmarks:[{kind:'not-a-real-kind',level:NaN}]}),{}];
  const board = {members:records};
  const before = structuredClone(board);
  const rendered = html({nation:null,board});
  assert.equal(nationButtons(rendered).length,3);
  assert.doesNotMatch(rendered,/NaN|undefined|Infinity|not-a-real-kind|no-id/);
  assert.doesNotMatch(rendered,/mastered|attempts|avatarProfile|dailyTasks/);
  assert.deepEqual(board,before);
  assert.doesNotThrow(() => atlasHTML());
  assert.doesNotThrow(() => atlasHTML({board:{members:'unavailable'},nation:null,mode:'teacher'}));
});

test('nation labels, member IDs, classroom titles and errors are escaped', () => {
  const attack = '\"><img src=x onerror=alert(1)><script>evil()</script>&\'';
  const rendered = html({board:{room:{name:attack},members:[summary({id:attack,nickname:attack,nationName:attack})]},error:attack});
  assert.doesNotMatch(rendered,/<img|<script|data-id="">/);
  assert.match(rendered,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(rendered,/&quot;/);
  assert.match(rendered,/&amp;/);
  assert.match(rendered,/&#39;/);
  assert.equal(nationButtons(rendered).length,1);
});

test('actual landmarks, upgrades, construction density and displayed treasure change island graphics', () => {
  const first = atlasNationSVG(summary({buildingCount:2,exhibitCount:0}),DATA);
  const developed = atlasNationSVG(summary({era:7,buildingCount:30,exhibitCount:3,landmarks:[{kind:'modern-school',level:3},{kind:'solar',level:2}]}),DATA);
  assert.match(first,/data-kind="hut" data-level="1"/);
  assert.doesNotMatch(first,/atlas-exhibit-mini/);
  assert.match(developed,/data-kind="modern-school" data-level="3"/);
  assert.match(developed,/data-kind="solar" data-level="2"/);
  assert.match(developed,/atlas-exhibit-mini/);
  assert.match(developed,/전시 보물 3점/);
  assert.match(developed,/stroke-dasharray="4 4"/,'modern paving differs from early tracks');
  assert.match(developed,/M-64-8-17-31 65 9 20 31/,'denser building counts add streets');
  const emptyLand = atlasNationSVG(summary({buildingCount:0,exhibitCount:0}),DATA);
  assert.doesNotMatch(emptyLand,/class="atlas-landmark"/,'zero construction cannot create imaginary owned buildings');
});

test('loading and network failures remain actionable and preserve available countries', () => {
  const board = {members:[summary()]};
  const loading = html({nation:null,board,loading:true});
  assert.equal(nationButtons(loading).length,1);
  assert.match(loading,/role="status"/);
  assert.match(loading,/aria-busy="true"/);
  assert.match(loading,/data-action="atlas-refresh" disabled/);
  const error = html({nation:null,board,error:'연결 상태를 확인해 주세요.'});
  assert.equal(nationButtons(error).length,1);
  assert.match(error,/role="alert"/);
  assert.match(error,/지금 확인할 수 있는 나라/);
  assert.equal(actions(error).has('atlas-refresh'),true);
  assert.doesNotMatch(error,/data-action="atlas-refresh" disabled/);
});

test('all 21 or 100 actual classmates remain visitable; there is no rank or pagination truncation', () => {
  for(const count of [21,100]) {
    const members = Array.from({length:count},(_,index) => summary({id:`player-${index}`,nationName:`실제 나라 ${index+1}`,era:index%8,landSize:[9,11,13,15][index%4]}));
    const rendered = html({nation:null,board:{members},mode:'teacher'});
    const buttons = nationButtons(rendered);
    assert.equal(buttons.length,count);
    for(let index = 0; index < count; index++) assert.ok(buttons.some(button => button.includes(`data-id="player-${index}"`)));
    assert.doesNotMatch(rendered,/\d+위|순위/);
  }
});

test('atlas overview is the default, exposes density controls, and preserves every island geometry from detail mode', () => {
  const board = {members:[9,11,13,15].map((landSize,index)=>summary({id:`island-${index}`,landSize,era:index*2,nickname:`탐험가 ${index}`}))};
  const overview = html({nation:null,board});
  const detail = html({nation:null,board,density:'detail'});
  assert.match(overview,/class="section-screen world-atlas-screen atlas-overview"/);
  assert.doesNotMatch(detail,/class="section-screen world-atlas-screen atlas-overview"/);
  assert.match(overview,/data-action="atlas-density" data-density="overview" aria-pressed="true">한눈에 보기/);
  assert.match(detail,/data-action="atlas-density" data-density="detail" aria-pressed="true">자세히 보기/);
  const islands = value => [...value.matchAll(/<svg class="atlas-island-svg"[\s\S]*?<\/svg>/g)].map(match=>match[0]);
  assert.equal(islands(overview).length,4);
  assert.deepEqual(islands(overview),islands(detail),'density changes labels and layout, never the land proportions or actual scenery');
  assert.equal(nationButtons(overview).length,nationButtons(detail).length);
  for(const member of board.members) {
    assert.ok(overview.includes(`title="${member.nickname} · ${member.nationName} ·`),'the compact map keeps full owner and era details in the tooltip');
    assert.ok(overview.includes(`<span class="atlas-compact-area" aria-hidden="true"><b>${member.landSize**2}</b>칸</span>`));
  }
});
