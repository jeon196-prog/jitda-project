import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import DATA from '../lib/game-data.mjs';
import PUBLIC_DATA from '../public/game/game-data.mjs';
import DEMO from '../public/game/demo-data.mjs';
import {ADDITIONAL_QUESTIONS} from '../lib/additional-questions.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {learningMenuHTML,questionContextHTML,learningTrack} from '../public/game/learning-ui.mjs';
import {shouldOfferPlayful,playfulQuestionHTML} from '../public/game/playful-quiz.mjs';
import {avatarScreenHTML} from '../public/game/avatar-ui.mjs';
import {notebookHTML} from '../public/game/longplay-ui.mjs';

test('exactly doubles288 to576 without editing any shipped identity, answer, prompt, hint, source or order',()=>{
  assert.equal(DATA.questions.length,576);
  assert.equal(createHash('sha256').update(JSON.stringify(DATA.questions.slice(0,288))).digest('hex'),'51b9ab06af394871780c25f2506483ddfdeaadecc35cea0dfb77e746d80fcdb4');
  assert.equal(new Set(DATA.questions.map(q=>q.id)).size,576);
  assert.equal(new Set(DATA.questions.map(q=>q.prompt)).size,576,'avoid literal duplicate questions');
  assert.deepEqual(DATA.questions.slice(288),ADDITIONAL_QUESTIONS);
  for(const era of DATA.eras){
    const pool=DATA.questions.filter(q=>q.era===era.id);
    assert.equal(pool.length,72);
    assert.equal(pool.filter(q=>learningTrack(q)==='basic').length,44);
    assert.equal(pool.filter(q=>learningTrack(q)==='exploration').length,26);
    assert.equal(pool.filter(q=>learningTrack(q)==='playful').length,2);
    assert.equal(era.requiredCorrect,18);
    for(let no=1;no<=72;no++)assert.ok(pool.some(q=>q.id===`e${era.id}q${no}`));
  }
});

test('new mix is128 short recall,144 reasoning,16 clearly separated original wordplay questions',()=>{
  const counts=type=>ADDITIONAL_QUESTIONS.filter(q=>q.questionType===type).length;
  assert.deepEqual(['recall','reasoning','playful'].map(counts),[128,144,16]);
  for(const q of ADDITIONAL_QUESTIONS){
    assert.ok(q.prompt.trim()&&q.prompt.length<=120,q.id+' short prompt');
    assert.ok(q.hint.trim().length>=8&&q.hint.length<=100,q.id+' hint');
    assert.ok(q.explanation.trim().length>=12,q.id+' explanation');
    assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);
    assert.ok(q.choices.every(c=>typeof c==='string'&&c.trim()&&c.length<=70),q.id+' choices');
    assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4);
    assert.equal(q.difficulty,'basic');
    if(q.learningTrack==='playful'){assert.equal(q.source,null);assert.equal(q.rewardProfile,'playful');}
    else{assert.equal(new URL(q.source.url).protocol,'https:');assert.ok(q.source.label?.trim());}
  }
  assert.ok(ADDITIONAL_QUESTIONS.some(q=>q.era===3&&/고려.*세운|고려.*건국/.test(q.prompt)&&q.choices[q.answer].includes('왕건')),'the requested founder recall question exists');
});

test('all272 new history questions are solvable, use the existing track rewards, and never pay twice on the same day',()=>{
  const n=E.createNation({nickname:'가상 학습자',nationName:'문항 검증',startEra:7},DATA);
  const newHistory=ADDITIONAL_QUESTIONS.filter(q=>q.learningTrack!=='playful');
  for(const q of newHistory){
    const first=E.answerQuestion(n,{questionId:q.id,choice:q.answer},DATA);
    assert.equal(first.ok,true,q.id);assert.equal(first.correct,true,q.id);
    assert.equal(first.rewardType,q.learningTrack==='basic'?'first':'exploration-first',q.id);
    if(q.learningTrack==='exploration')assert.deepEqual(first.reward,{xp:6});
    const after=structuredClone(n.resources),xp=n.xp;
    const repeat=E.answerQuestion(n,{questionId:q.id,choice:q.answer},DATA);
    assert.equal(repeat.rewardType,'none');assert.deepEqual(repeat.reward,{});assert.deepEqual(n.resources,after);assert.equal(n.xp,xp);
  }
  assert.equal(n.mastered.length,272);assert.equal(n.xp,3872);
  assert.ok(E.validateNation(n,DATA).ok);
});

test('wordplay cannot earn mastery, resources, XP, daily tasks, shop study or production progress even through repeats',()=>{
  const n=E.createNation({nickname:'가상',nationName:'쉬는 정원',startEra:7},DATA),before=structuredClone(n),score=E.getScore(n,DATA),progress=E.getProgress(n,DATA);
  for(const q of ADDITIONAL_QUESTIONS.filter(q=>q.learningTrack==='playful')){
    for(const choice of [q.answer,(q.answer+1)%4,q.answer]){
      const r=E.answerQuestion(n,{questionId:q.id,choice},DATA);assert.equal(r.ok,true);assert.equal(r.firstCorrect,false);assert.deepEqual(r.reward,{});assert.equal(r.rewardType,'none');assert.equal(r.productionProgress.progressed,false);assert.equal(r.scenarioResearchProgress.progressed,false);
    }
  }
  for(const key of ['era','resources','mastered','attempts','xp','buildings','treasures','avatar','cosmetics','cosmeticStudy','dailyTasks','milestonesClaimed','scenarioProgress','scenarioRewards','legacyScenarioResearch'])assert.deepEqual(n[key],before[key],key);
  assert.deepEqual(E.getScore(n,DATA),score);assert.deepEqual(E.getProgress(n,DATA),progress);
  const early=E.createNation({nickname:'가상',nationName:'시대잠금'},DATA),snapshot=structuredClone(early);
  const future=ADDITIONAL_QUESTIONS.find(q=>q.era===7&&q.learningTrack==='playful');assert.equal(E.answerQuestion(early,{questionId:future.id,choice:future.answer},DATA).ok,false);assert.deepEqual(early,snapshot);
});

test('classroom client exports no answers or explanations, and new offline answers are limited to era0',()=>{
  const sanitized=DATA.questions.map(({answer,explanation,...q})=>q);
  assert.deepEqual(PUBLIC_DATA.questions,sanitized);
  for(const q of PUBLIC_DATA.questions){assert.equal(Object.hasOwn(q,'answer'),false);assert.equal(Object.hasOwn(q,'explanation'),false);assert.equal(Object.hasOwn(q,'correct'),false);assert.equal(Object.hasOwn(q,'others'),false);}
  for(const q of DEMO.questions){assert.equal(q.era,0);assert.ok(Number.isInteger(q.answer));}
  assert.equal(DEMO.questions.length,46);
});

test('an old solved288-question save reloads unchanged and does not receive new answers or retrospective rewards',()=>{
  const n=E.createNation({nickname:'가상',nationName:'기록 보존',startEra:7},DATA);
  const old=DATA.questions.slice(0,288);n.mastered=old.map(q=>q.id);n.attempts=Object.fromEntries(old.map(q=>[q.id,{count:3,correct:2,wrong:1,lastRewardDay:'2026-10-20'}]));n.xp=4416;
  const legacy=E.normalizeNation(n,{...DATA,questions:old}),before=structuredClone(legacy),loaded=E.normalizeNation(JSON.parse(JSON.stringify(legacy)),DATA);
  assert.deepEqual(legacy,before);assert.deepEqual(loaded,before);assert.ok(E.validateNation(loaded,DATA).ok);
  assert.equal(ADDITIONAL_QUESTIONS.some(q=>loaded.mastered.includes(q.id)),false);
});

test('interludes appear only after a finished five-question session, at most once, and can be skipped',()=>{
  assert.equal(shouldOfferPlayful({completed:5,track:'basic',random:()=>0}),true);
  assert.equal(shouldOfferPlayful({completed:5,track:'exploration',random:()=>.2499}),true);
  for(const completed of [0,1,2,3,4,6])assert.equal(shouldOfferPlayful({completed,track:'basic',random:()=>0}),false);
  for(const args of [{random:()=>.25},{alreadyOffered:true,random:()=>0},{hasQuestions:false,random:()=>0},{track:'playful',random:()=>0}])assert.equal(shouldOfferPlayful({completed:5,track:'basic',...args}),false);
  const q=ADDITIONAL_QUESTIONS.find(q=>q.learningTrack==='playful');
  const html=playfulQuestionHTML({question:q});assert.match(html,/창작 넌센스/);assert.match(html,/건너뛰고 발견 정리하기/);assert.match(html,/포함하지 않아요/);
  assert.doesNotMatch(html,/reward-chips|새로운 역사를/);
  const hostile=playfulQuestionHTML({question:{...q,prompt:'<script>bad</script>',hint:'<img src=x>',choices:['<img>','나','다','라']},hintShown:true,result:{correct:true,answer:0,explanation:'<iframe>unsafe</iframe>'}});
  assert.doesNotMatch(hostile,/<script|<img|<iframe/);
  const menu=learningMenuHTML({data:DATA,nation:{mastered:[]},era:0});assert.match(menu,/역사 560문제 · 쉬어가기 16문제/);
  assert.match(questionContextHTML({questionType:'recall'},{}),/인물과 기본 지식/);
});

test('all-history completion and notebook denominators exclude the16 unscored wordplay questions',()=>{
  const n=E.createNation({nickname:'가상',nationName:'끝까지 배운 나라',startEra:7},DATA);
  n.mastered=DATA.questions.filter(q=>q.learningTrack!=='playful').map(q=>q.id);
  assert.equal(n.mastered.length,560);
  assert.match(avatarScreenHTML({data:DATA,nation:n}),/모든 질문을 탐험했어요/);
  const notebook=notebookHTML({data:DATA,nation:n});assert.match(notebook,/알아낸 역사<\/small><strong>560<span> \/ 560/);assert.doesNotMatch(notebook,/\/ 576/);
});
