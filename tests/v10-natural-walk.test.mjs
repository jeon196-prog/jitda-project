import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import DATA from '../public/game/game-data.mjs';
import {createNation} from '../public/game/civ-engine.mjs';
import {worldLayout} from '../public/game/world-layout.mjs';
import {crowdHTML,villageWalkCells,villageWalkTimeline} from '../public/game/avatar-art.mjs';

test('walk routes always join adjacent unoccupied tiles and return without moving buildings',()=>{
  for(const size of [9,11,13,15])for(let seed=0;seed<48;seed++) {
    const blocked=new Set(['1,0','2,1','1,2','3,3','4,4']),before=[...blocked];
    const route=villageWalkCells({x:0,y:0},blocked,seed,size);
    assert.deepEqual(route.at(-1),route[0]);
    for(let index=0;index<route.length;index++) {
      const cell=route[index];
      assert.ok(cell.x>=0&&cell.x<size&&cell.y>=0&&cell.y<size);
      assert.ok(!blocked.has(`${cell.x},${cell.y}`));
      if(index)assert.equal(Math.abs(cell.x-route[index-1].x)+Math.abs(cell.y-route[index-1].y),1);
    }
    assert.deepEqual([...blocked],before);
    assert.deepEqual(route,villageWalkCells({x:0,y:0},blocked,seed,size));
  }
});

test('travel, real rests and direction share one continuous clock with different personal phases',()=>{
  const points=[{x:0,y:0},{x:34,y:17},{x:68,y:34},{x:102,y:17},{x:136,y:0},{x:102,y:17},{x:68,y:34},{x:34,y:17},{x:0,y:0}];
  const plans=[];
  for(let seed=0;seed<21;seed++) {
    const plan=villageWalkTimeline(points,seed),before=structuredClone(points);
    assert.equal(plan.segments[0].kind,'idle');
    assert.equal(plan.segments.at(-1).kind,'idle');
    let time=0,distance=0;
    for(const segment of plan.segments) {
      assert.equal(segment.start,time);
      assert.equal(segment.fromDistance,distance);
      assert.ok(segment.end>segment.start);
      if(segment.kind==='idle') {
        assert.equal(segment.toDistance,segment.fromDistance);
        assert.ok(segment.end-segment.start>=1.3);
      } else assert.ok(segment.toDistance>segment.fromDistance);
      time=segment.end;distance=segment.toDistance;
    }
    assert.equal(time,plan.duration);assert.equal(distance,plan.length);
    const walks=plan.segments.filter(segment=>segment.kind==='walk');
    assert.equal(walks[0].face,-walks.at(-1).face);
    assert.ok(plan.segments.some((segment,index)=>segment.kind==='idle'&&index>0&&index<plan.segments.length-1));
    assert.deepEqual(points,before);
    assert.deepEqual(plan,villageWalkTimeline(points,seed));
    plans.push(plan.duration);
  }
  assert.ok(new Set(plans).size>7,'walkers must not share a mechanical synchronized period');
});

test('a fully surrounded person rests instead of taking a fake step through a building',()=>{
  const route=villageWalkCells({x:1,y:1},new Set(['0,1','1,0','2,1','1,2']),11,9);
  assert.deepEqual(route,[{x:1,y:1}]);
  const plan=villageWalkTimeline([{x:0,y:0}],11);
  assert.equal(plan.length,0);assert.equal(plan.segments.length,1);
  assert.equal(plan.segments[0].kind,'idle');
  assert.equal(plan.segments[0].fromDistance,plan.segments[0].toDistance);
});

test('selected collection, readable name labels, equipment and readonly visits survive natural walks',()=>{
  const nation=createNation({nickname:'가상 탐험가',nationName:'걷기 시험'},DATA);
  nation.characters=DATA.characters.slice(0,9).map(character=>({id:character.id,level:2}));
  nation.villageCharacterIds=nation.characters.slice(0,6).map(character=>character.id);
  const before=structuredClone(nation),html=crowdHTML(nation,DATA,{interactive:false,paused:true});
  assert.equal((html.match(/class="crowd-home"/g)||[]).length,7);
  assert.equal((html.match(/class="crowd-facing"/g)||[]).length,7);
  assert.match(html,/<\/g><\/g><g class="crowd-name/,'name labels must remain outside the mirrored body');
  assert.match(html,/v9-npc-halo/);assert.match(html,/avatar-player-ring/);
  assert.doesNotMatch(html,/data-action=|tabindex=|NaN|Infinity|requestAnimationFrame|setInterval/);
  for(const character of DATA.characters.slice(6,9))assert.ok(!html.includes(character.name));
  assert.equal((html.match(/crowd-paused/g)||[]).length,7);
  assert.deepEqual(nation,before);
  const size=worldLayout(nation).size;
  nation.buildings=Array.from({length:size*size},(_,index)=>({x:index%size,y:Math.floor(index/size)}));
  assert.doesNotMatch(crowdHTML(nation,DATA),/NaN|Infinity|undefined/);
});

test('turns and body cadence honor hover, grid, user pause and reduced motion',()=>{
  const css=readFileSync(new URL('../public/game/avatar.css',import.meta.url),'utf8');
  assert.match(css,/\.crowd-person:hover \.crowd-facing/);
  assert.match(css,/\.crowd-paused \.crowd-facing/);
  assert.match(css,/\.show-grid \.crowd-facing/);
  assert.match(css,/\.village-motion\.paused \.crowd-facing/);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)[\s\S]*\.crowd-facing[\s\S]*animation:none!important/);
});
