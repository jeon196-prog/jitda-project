import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {scenarioHTML} from '../public/game/scenario-ui.mjs';
import {SCENARIOS} from '../public/game/scenario-data.mjs';
import {treasureSVG} from '../public/game/artifact-art.mjs';

const fresh=()=>E.createNation({nickname:'가상 탐험가',nationName:'가상 원정',startEra:7},DATA);
const own=(nation,id)=>nation.treasures.push({id,foundAt:nation.createdAt});
const secretData=()=>({...DATA,treasures:DATA.treasures.map((t,i)=>({...t,name:`비공개유물${i}이름끝`,fact:`비공개유물${i}설명끝`,source:{label:`비공개유물${i}출처끝`,url:`https://example.org/private-artifact-${i}`}}))});

function assertNoUnowned(html,nation,data){
  for(const item of data.treasures.filter(t=>!nation?.treasures?.some(o=>o.id===t.id))){
    for(const secret of [item.name,item.fact,item.source.url,item.source.label])assert.equal(html.includes(secret),false,`unowned detail: ${item.id}`);
  }
  for(const scenario of SCENARIOS){
    const artifact=data.treasures.find(t=>t.id===scenario.artifactId);
    if(!nation?.treasures?.some(t=>t.id===artifact.id))assert.equal(html.includes(treasureSVG(artifact.kind,116)),false,`unowned image: ${artifact.id}`);
  }
}

test('student and teacher expedition previews conceal unowned treasure names, facts, sources, and artwork',()=>{
  const data=secretData(),nation=fresh(),before=structuredClone(nation);
  for(const readOnly of [false,true])for(const busy of [false,true]){
    const html=scenarioHTML({data,nation,readOnly,busy});
    assertNoUnowned(html,nation,data);
    assert.equal((html.match(/class="scenario-discovery-art"/g)||[]).length,SCENARIOS.length);
    assert.match(html,/원정에서 만나는 역사 · 청자 가마/,'ordinary building history remains readable');
  }
  assert.deepEqual(nation,before,'rendering cannot grant discoveries or mutate rights');
  assertNoUnowned(scenarioHTML({data,nation:null,readOnly:true}),null,data);
});

test('only a personally discovered expedition artifact reveals its illustration and historical clue',()=>{
  const data=secretData(),nation=fresh(),item=data.treasures.find(t=>t.id===SCENARIOS[0].artifactId);
  own(nation,item.id);
  const before=structuredClone(nation);
  for(const readOnly of [false,true]){
    const html=scenarioHTML({data,nation,readOnly});
    assert.ok(html.includes(treasureSVG(item.kind,116)));
    for(const detail of [item.name,item.fact,item.source.url,item.source.label])assert.ok(html.includes(detail));
    assertNoUnowned(html,nation,data);
    assert.equal((html.match(/class="scenario-discovery-art"/g)||[]).length,SCENARIOS.length-1);
  }
  assert.deepEqual(nation,before);
});

test('completed or started expeditions never bypass the discovery ownership check',()=>{
  const data=secretData(),nation=fresh();
  for(const scenario of SCENARIOS){nation.scenarioProgress[scenario.id]={startedAt:nation.createdAt,claimedAt:nation.createdAt};nation.scenarioRewards.push(scenario.rewardId);}
  const before=structuredClone(nation),html=scenarioHTML({data,nation});
  assertNoUnowned(html,nation,data);
  assert.equal((html.match(/class="scenario-discovery-art"/g)||[]).length,SCENARIOS.length);
  assert.match(html,/3 \/ 3 완료/);
  assert.deepEqual(nation,before,'old completion and title rights remain unchanged');
});

test('owned clue text stays escaped and disallows unsafe source protocols',()=>{
  const data=secretData(),nation=fresh(),item=data.treasures.find(t=>t.id===SCENARIOS[0].artifactId);
  own(nation,item.id);item.name='<img src=x onerror=alert(1)>';item.fact='<script>alert(1)</script>';item.source.url='javascript:alert(1)';
  const html=scenarioHTML({data,nation});
  assert.doesNotMatch(html,/<script>|<img src=x|href="javascript:/);
  assert.match(html,/&lt;script&gt;/);
});
