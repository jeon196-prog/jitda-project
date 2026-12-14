import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import {createNation, getAvatarProfile} from '../public/game/civ-engine.mjs';
import {getTreasureBonuses, getTreasureEffect} from '../public/game/treasure-effects.mjs';
import {treasureDetailHTML, treasureScreenHTML, exhibitSlotPickerHTML} from '../public/game/collection-ui.mjs';
import {avatarScreenHTML} from '../public/game/avatar-ui.mjs';
import {treasureBonusSummaryHTML, treasureDisplayEffectText} from '../public/game/treasure-effects-ui.mjs';

const item = id => DATA.treasures.find(treasure => treasure.id === id);
const own = (nation, ids) => { nation.treasures = ids.map(id => ({id, foundAt:new Date().toISOString()})); return nation; };
const fresh = () => createNation({nickname:'테스트 탐험가',nationName:'기록의 나라'},DATA);

test('all 40 treasure details show meaningful game effects while keeping history and source', () => {
  const nation = fresh();
  for(const treasure of DATA.treasures) {
    nation.era=treasure.era;
    nation.treasures=[{id:treasure.id}];
    const html = treasureDetailHTML({data:DATA,nation,id:treasure.id,readOnly:true});
    const effect = getTreasureEffect(treasure);
    assert.ok(effect.power > 0, treasure.id);
    assert.ok(html.includes(treasureDisplayEffectText(treasure)), treasure.id);
    assert.match(html,/희귀도 <b>\+\d<\/b>/);
    assert.match(html,/시대 <b>\+\d<\/b>/);
    assert.match(html,/능력과 희귀도는 게임 설정/);
    assert.match(html,/이 물건에 남아 있는 역사/);
    assert.equal(html.includes('착용 효과'), !!treasure.equipSlot, treasure.id);
    assert.doesNotMatch(html, /data-action="(?:equip|unequip|exhibit|unexhibit)"/);
  }
});

test('active statuses follow eligible owned equipment and exhibits, never catalog possession alone', () => {
  const nation = own(fresh(),['treasure-bipa','treasure-silla-crown']);
  nation.avatar.equipment.hand='treasure-bipa';
  nation.avatar.equipment.head='treasure-silla-crown'; // a malformed future-era entry is not an active effect
  nation.exhibits=['treasure-bipa','treasure-silla-crown',null];
  const before = structuredClone(nation);
  const sword = treasureDetailHTML({data:DATA,nation,id:'treasure-bipa'});
  const crown = treasureDetailHTML({data:DATA,nation,id:'treasure-silla-crown'});
  assert.match(sword,/power-wear is-active/);
  assert.match(sword,/power-display is-active/);
  assert.doesNotMatch(crown,/power-wear is-active|power-display is-active/);
  const held = treasureDetailHTML({data:DATA,nation,id:'treasure-misongri'});
  assert.doesNotMatch(held,/power-wear is-active|power-display is-active/);
  assert.deepEqual(nation,before);
});

test('late-era item labels use the actual single-item cap and explain the raw strength', () => {
  const nation = fresh(); nation.era=7;
  own(nation,['treasure-jikji','treasure-daedong-map']);
  const book = treasureDetailHTML({data:DATA,nation,id:'treasure-jikji'});
  assert.match(book,/정답 보상에 시대 재료 \+7/);
  assert.doesNotMatch(book,/<strong>정답 보상에 시대 재료 \+6<\/strong>/);
  assert.match(book,/나라 성장 <b>\+1<\/b>/);
  const map = treasureDetailHTML({data:DATA,nation,id:'treasure-daedong-map'});
  assert.match(map,/상인에게 받는 재료 \+4/);
});

test('current bonus summary matches saved arrangement and contains no visitor edit controls', () => {
  const nation=own(fresh(),['treasure-bipa','treasure-misongri','treasure-stone-knife']);
  nation.avatar.equipment.hand='treasure-bipa';
  nation.exhibits=['treasure-bipa','treasure-misongri','treasure-stone-knife'];
  const bonuses=getTreasureBonuses(nation,DATA),before=structuredClone(nation);
  const html=treasureBonusSummaryHTML({data:DATA,nation,readOnly:true});
  assert.match(html,/이 나라의 보물 효과/);
  assert.match(html,/착용 1\/2 · 전시 3\/3/);
  assert.ok(html.includes(`>${bonuses.buildDiscountPercent}% 절약<`));
  assert.ok(html.includes(`>+${bonuses.exhibitCulture}<`));
  assert.match(html,/탐험가가 건설 담당일 때/);
  assert.doesNotMatch(html,/data-action=/);
  assert.deepEqual(nation,before);
  assert.equal(treasureBonusSummaryHTML({data:DATA,nation:null}),'');
});

test('avatar shows actual base and equipment increments and replacement totals', () => {
  const nation=own(fresh(),['treasure-bipa','treasure-slender-dagger']);
  nation.avatar.equipment.hand='treasure-bipa';
  const before=structuredClone(nation),profile=getAvatarProfile(nation,DATA);
  const html=avatarScreenHTML({data:DATA,nation,draft:nation.avatar});
  assert.equal(profile.skills.build,6);
  assert.match(html,/기본 3 \+ 장비 3/);
  assert.match(html,/최종 연구 <b>3 → 5<\/b>/);
  assert.match(html,/각 능력은 최대 10/);
  assert.doesNotMatch(html,/겉모습을 바꾸는 게임 표현/);
  assert.deepEqual(nation,before);
});

test('collection and display chooser make effect-aware choices without the old uniform three-point claim', () => {
  const nation=own(fresh(),['treasure-bipa','treasure-stone-knife']);
  const picker=exhibitSlotPickerHTML({data:DATA,nation,slot:0});
  assert.match(picker,/건축 건물 비용 6% 절약/);
  assert.match(picker,/정답 보상에 곡식 \+1/);
  const screen=treasureScreenHTML({data:DATA,nation,era:0});
  assert.match(screen,/현재 보물 효과/);
  assert.match(screen,/건축 \+3/);
  const detail=treasureDetailHTML({data:DATA,nation,id:'treasure-bipa'});
  assert.doesNotMatch(detail,/한 점당.*3점/);
  assert.match(detail,/문화 점수 \+9/);
});
