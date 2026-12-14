import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import {createNation,getBuildingCost} from '../public/game/civ-engine.mjs';
import {buildingPriceHTML,buildingDiscountHTML,buildingStaffHTML,buildingSkillHTML} from '../public/game/building-ui.mjs';
const fresh=()=>createNation({nickname:'내 탐험가',nationName:'나의 나라'},DATA);
test('all building prices show the engine quote and preserve state and quote',()=>{
  const nation=fresh(),before=structuredClone(nation);
  for(const building of DATA.buildings)for(const level of [1,2,3]){
    const quote=getBuildingCost(nation,building.id,DATA,{level}),saved=structuredClone(quote);
    const html=buildingPriceHTML(quote,nation,DATA)+buildingSkillHTML(quote,building,DATA)+buildingDiscountHTML(quote);
    assert.doesNotMatch(html,/NaN|undefined/);
    for(const [key,value] of Object.entries(quote.cost).filter(([,v])=>v>0)){
      assert.ok(html.includes(DATA.resources[key].name));assert.ok(html.includes('/ '+value+'</span>'));
    }
    assert.deepEqual(quote,saved);
  }
  assert.deepEqual(nation,before);
});
test('insufficient materials identify shortages without changing a balance',()=>{
  const nation=fresh();nation.resources.wood=2;nation.resources.grain=10;
  const html=buildingPriceHTML({cost:{wood:8,grain:10}},nation,DATA);
  assert.match(html,/is-short/);assert.match(html,/6개 부족/);assert.match(html,/준비 완료/);assert.equal(nation.resources.wood,2);
});
test('discount details reflect effective capped quote and are rendered once',()=>{
  const html=buildingDiscountHTML({discountPercent:30,characterDiscountPercent:25,treasureDiscountPercent:5});
  assert.match(html,/30% 절약/);assert.match(html,/인물 25% \+ 전시 보물 5%/);
  assert.equal((html.match(/절약 적용 중/g)||[]).length,1);assert.equal(buildingDiscountHTML({discountPercent:0}),'');
});
test('staff portraits preserve avatar equipment and escape player labels',()=>{
  const nation=fresh();nation.activeCharacterId='avatar';nation.nickname='<img src=x onerror=alert(1)>';
  const before=structuredClone(nation),html=buildingStaffHTML(nation,DATA);
  assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img src=x'));assert.match(html,/avatar-preview-svg/);
  assert.deepEqual(nation,before);
  nation.activeCharacterId=nation.characters[0].id;
  assert.match(buildingStaffHTML(nation,DATA),/avatar-preview-svg/);
});

