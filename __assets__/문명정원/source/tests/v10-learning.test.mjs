import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {learningMenuHTML,questionContextHTML,questionHintHTML} from '../public/game/learning-ui.mjs';
const at=(time,fn)=>{const original=Date.now;Date.now=()=>Date.parse(time);try{return fn();}finally{Date.now=original;}};
test('optional exploration adds knowledge without duplicating material, treasure or specialist income',()=>{
  const nation=E.createNation({nickname:'가상 학습자',nationName:'탐구 나라',startEra:7},DATA);
  nation.treasures=DATA.treasures.map(t=>({id:t.id,foundAt:'2026-10-20T00:00:00.000Z'}));nation.exhibits=nation.treasures.slice(0,3).map(t=>t.id);
  const q=DATA.questions.find(q=>q.rewardProfile==='exploration');assert.ok(q);
  const resources=structuredClone(nation.resources);
  at('2026-10-21T03:00:00Z',()=>{
    const wrong=E.answerQuestion(nation,{questionId:q.id,choice:(q.answer+1)%4},DATA);assert.ok(wrong.ok&&!wrong.correct);assert.deepEqual(nation.resources,resources);
    const first=E.answerQuestion(nation,{questionId:q.id,choice:q.answer},DATA);assert.equal(first.rewardType,'exploration-first');assert.deepEqual(first.reward,{xp:6});assert.deepEqual(first.treasureReward,{});assert.deepEqual(first.characterReward,{});assert.equal(first.productionProgress.progressed,false);
    const xp=nation.xp;for(let i=0;i<3;i++){const duplicate=E.answerQuestion(nation,{questionId:q.id,choice:q.answer},DATA);assert.equal(duplicate.rewardType,'none');assert.deepEqual(duplicate.reward,{});}assert.equal(nation.xp,xp);
  });
  at('2026-10-22T03:00:00Z',()=>{const review=E.answerQuestion(nation,{questionId:q.id,choice:q.answer},DATA);assert.equal(review.rewardType,'exploration-review');assert.deepEqual(review.reward,{xp:2});});
  assert.equal(nation.mastered.filter(id=>id===q.id).length,1);assert.deepEqual(nation.resources,resources);assert.ok(E.validateNation(nation,DATA).ok);
});
test('all 96 optional first answers leave resources untouched and preserve the 192 standard reward questions',()=>{
  const nation=E.createNation({nickname:'가상 학습자',nationName:'모든 탐구',startEra:7},DATA),before=structuredClone(nation.resources);
  const extras=DATA.questions.filter(q=>q.learningTrack==='exploration'&&Number(q.id.split('q')[1])<=36);assert.equal(extras.length,96);
  for(const q of extras)assert.ok(E.answerQuestion(nation,{questionId:q.id,choice:q.answer},DATA).ok);
  assert.deepEqual(nation.resources,before);assert.equal(nation.xp,576);assert.equal(nation.mastered.length,96);
  assert.equal(DATA.questions.filter(q=>(q.learningTrack||'basic')==='basic'&&Number(q.id.split('q')[1])<=24).length,192);
  assert.ok(DATA.eras.every(e=>e.requiredCorrect===18));
});
test('the learning menu states rewards in advance and question-specific hints safely escape content',()=>{
  const nation=E.createNation({nickname:'가상',nationName:'학습'},DATA);
  const menu=learningMenuHTML({data:DATA,nation,era:0});assert.match(menu,/기본 역사 학습/);assert.match(menu,/생활 속 역사 탐구/);assert.match(menu,/data-track="exploration"/);assert.match(menu,/재료\/뽑기권 없음/);
  const hint=questionHintHTML({hint:'<img onerror="x">'},{story:'<script>unsafe</script>'});assert.doesNotMatch(hint,/<img|<script/);assert.match(hint,/&lt;img/);
  const context=questionContextHTML({learningTrack:'exploration',difficulty:'advanced'},{mission:'<단서>'});assert.match(context,/선택 심화/);assert.match(context,/&lt;단서&gt;/);
  assert.doesNotMatch(learningMenuHTML({data:DATA,nation,era:0,isDemo:true}),/data-track="exploration"/);
});
