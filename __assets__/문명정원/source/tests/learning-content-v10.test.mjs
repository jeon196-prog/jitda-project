import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import DATA from '../lib/game-data.mjs';
import {EXPLORATION_QUESTIONS,EXPLORATION_SOURCES} from '../lib/exploration-questions.mjs';
import * as E from '../public/game/civ-engine.mjs';

const oldIds=new Set(Array.from({length:8},(_,era)=>Array.from({length:24},(_,index)=>`e${era}q${index+1}`)).flat());
const original=DATA.questions.filter(q=>oldIds.has(q.id));
const shipped288=DATA.questions.filter(q=>/^e[0-7]q(?:[1-9]|[12][0-9]|3[0-6])$/.test(q.id));
const protectedFields=questions=>questions.map(({id,era,choices,answer,source})=>({id,era,choices,answer,source})).sort((a,b)=>a.id.localeCompare(b.id));

test('all 192 existing learning identities, choice positions, answers and evidence retain their pre-upgrade fingerprint',()=>{
  assert.equal(original.length,192);
  assert.equal(new Set(original.map(q=>q.id)).size,192);
  const digest=createHash('sha256').update(JSON.stringify(protectedFields(original))).digest('hex');
  // Captured before any v10 wording/metadata edits, against local v9 source.
  assert.equal(digest,'29aa0142e6ffd3b997b724dd525d5c1ad2acbeb9e5e65d22f8b00f8e242a070e');
});

test('the shipped288-question subset retains24 original and12 optional per era',()=>{
  assert.equal(shipped288.length,288);
  assert.equal(new Set(shipped288.map(q=>q.id)).size,288);
  for(const era of DATA.eras){
    const pool=shipped288.filter(q=>q.era===era.id);
    assert.equal(pool.length,36);
    assert.equal(pool.filter(q=>oldIds.has(q.id)&&q.learningTrack==='basic').length,24);
    assert.equal(pool.filter(q=>q.learningTrack==='exploration').length,12);
    assert.ok(pool.filter(q=>oldIds.has(q.id)&&q.difficulty==='basic').length>=18,'basic learning must cover advancement without advanced questions');
    assert.equal(era.requiredCorrect,18,'optional learning must not increase the progression requirement');
  }
});

test('every question has a usable short hint, explanation and institutional evidence',()=>{
  for(const q of DATA.questions){
    assert.ok(q.hint?.trim().length>=8,q.id+' hint');
    assert.ok(q.hint.length<=100,q.id+' hint is short enough for a classroom display');
    assert.ok(q.explanation?.trim().length>=12,q.id+' explanation');
    assert.ok(['basic','advanced'].includes(q.difficulty),q.id+' difficulty');
    assert.equal(q.choices.length,4,q.id+' choices');
    assert.equal(new Set(q.choices).size,4,q.id+' distinct choices');
    assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4,q.id+' answer');
    if(q.learningTrack==='playful')assert.equal(q.source,null,'wordplay must not masquerade as sourced history');
    else{
      const source=new URL(q.source.url);
      assert.equal(source.protocol,'https:',q.id+' HTTPS evidence');
      assert.ok(q.source.label.trim().length>0,q.id+' evidence label');
    }
  }
  assert.equal(original.filter(q=>q.difficulty==='advanced').length,10);
});

test('new optional learning has new stable IDs, separate rewards and source-backed reasoning prompts',()=>{
  assert.equal(EXPLORATION_QUESTIONS.length,96);
  assert.equal(Object.keys(EXPLORATION_SOURCES).length,32);
  const originalPrompts=new Set(original.map(q=>q.prompt));
  assert.equal(new Set(EXPLORATION_QUESTIONS.map(q=>q.prompt)).size,96);
  for(const q of EXPLORATION_QUESTIONS){
    assert.match(q.id,/^e[0-7]q(?:2[5-9]|3[0-6])$/);
    assert.equal(oldIds.has(q.id),false);
    assert.equal(originalPrompts.has(q.prompt),false,'new questions add contexts rather than duplicate a prompt');
    assert.equal(q.learningTrack,'exploration');
    assert.equal(q.rewardProfile,'exploration');
    assert.doesNotMatch(q.prompt,/[0-9]{4}年|[0-9]{4}년/,'new questions do not demand memorized detailed dates');
    const host=new URL(q.source.url).hostname;
    assert.ok(['contents.history.go.kr','www.museum.go.kr','gyeongju.museum.go.kr','digital.khs.go.kr'].includes(host));
  }
  for(const source of Object.values(EXPLORATION_SOURCES))assert.equal(EXPLORATION_QUESTIONS.filter(q=>q.source.url===source.url).length,3,'each evidence page supports a small coherent set');
});

test('legacy solved IDs and attempts remain intact after loading the expanded catalog',()=>{
  const legacy=E.createNation({nickname:'가상 학습 검증',nationName:'기록 보존 나라',startEra:7},DATA);
  legacy.mastered=[...oldIds];
  legacy.attempts=Object.fromEntries(legacy.mastered.map(id=>[id,{count:2,wrong:1,correct:1,lastRewardDay:'2026-10-20'}]));
  legacy.xp=3840;
  const before=structuredClone(legacy);
  const loaded=E.normalizeNation(legacy,DATA);
  assert.deepEqual(legacy,before,'normalization must not mutate the saved input');
  for(const key of ['era','mastered','attempts','xp','resources','buildings','treasures','avatar'])assert.deepEqual(loaded[key],before[key],key);
  assert.deepEqual(E.validateNation(loaded,DATA),{ok:true,errors:[]});
  assert.equal(EXPLORATION_QUESTIONS.some(q=>loaded.mastered.includes(q.id)),false,'new learning is not silently marked solved or awarded');
});
