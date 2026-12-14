import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {shouldOfferPlayful,playfulQuestionHTML} from '../public/game/playful-quiz.mjs';
import {learningTrack} from '../public/game/learning-ui.mjs';

const source=readFileSync(new URL('../public/game/app.mjs',import.meta.url),'utf8');
const parsed=ts.createSourceFile('app.mjs',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const names=['nextQuestion','showQuestion','submitAnswer','quizSummary','hint'];
const functions=names.map(name=>parsed.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text===name).getText(parsed)).join('\n');
const basic={id:'history',era:0,choices:['맞음','다름','또다름','마지막'],answer:0,prompt:'기본 문제',difficulty:'basic',learningTrack:'basic'};
const playful={...basic,id:'fun',prompt:'말놀이 문제',learningTrack:'playful',rewardProfile:'playful',hint:'단어의 다른 뜻을 생각해요.',explanation:'역사 사실이 아닌 창작 말놀이예요.'};
function setup({mode='class',random=0}={}){
  const requests=[],modals=[],results=[];
  const data={questions:[basic,playful],resources:{},eras:[{id:0}]};
  const nation={resources:{summon:8},mastered:[],attempts:{}};
  const context={mode,DATA:data,DEMO_DATA:data,nation,quiz:{era:0,questionLevel:'basic',learningTrack:'basic',index:5,correct:4,fresh:3,reviewRewards:1,seen:['history'],busy:false},
    shouldOfferPlayful,playfulQuestionHTML,learningTrack,Math:Object.create(Math),
    currentData:()=>data,eraBy:()=>({name:'가상 시대'}),shuffledChoiceIndices:()=>[0,1,2,3],
    E:{getProgress:()=>({canAdvance:false}),getAvatarProfile:()=>({level:1}),answerQuestion:()=>({ok:true,correct:true,firstCorrect:false,rewardType:'none',reward:{},answer:0,explanation:playful.explanation})},
    dialog:{open:true,close(){}},openModal:(title,html)=>modals.push({title,html}),notify:()=>{},
    productionOrderHTML:()=>'',btn:(text,action)=>`<button data-action="${action}">${text}</button>`,render:()=>{},
    Sound:{playEffect(){}},queueHiddenDiscoveries(){},cacheDemo(){},
    api:async(path,payload)=>{requests.push({path,payload});if(path==='question')return {question:playful,challengeId:'bonus-challenge'};return {nation,result:{ok:true,correct:true,firstCorrect:false,rewardType:'none',reward:{},answer:0,explanation:playful.explanation}};}
  };
  context.Math.random=()=>random;context.shouldOfferPlayful=args=>shouldOfferPlayful({...args,random:()=>random});
  vm.createContext(context);vm.runInContext(functions,context);
  return {context,requests,modals,results};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('shipping UI issues exactly one bonus after five history answers and returns to the same history summary',async()=>{
  for(const mode of ['class','demo']){
    const h=setup({mode});h.context.quizSummary();await flush();
    const active=h.context.quiz;assert.equal(active.playfulMode,true);assert.equal(active.playfulOffered,true);
    assert.match(h.modals.at(-1).title,/쉬어가기/);assert.match(h.modals.at(-1).html,/건너뛰고/);
    if(mode==='class')assert.deepEqual(JSON.parse(JSON.stringify(h.requests[0].payload)),{era:0,learningTrack:'playful',questionLevel:'all'});
    await h.context.submitAnswer(0);
    assert.equal(active.index,5);assert.equal(active.correct,4);assert.equal(active.fresh,3);assert.equal(active.reviewRewards,1);
    assert.equal(active.result.firstCorrect,false);
    h.context.quizSummary();await flush();assert.equal(h.context.quiz,null);
    assert.equal(h.modals.at(-1).title,'오늘 자란 나의 발견');assert.match(h.modals.at(-1).html,/5개의 질문을 생각하고 4개를/);
    assert.equal(h.requests.filter(r=>r.path==='question').length,mode==='class'?1:0);
  }
});

test('the real summary skips wordplay outside the cadence and skipping a bonus submits no answer',async()=>{
  const ordinary=setup({random:.9});ordinary.context.quizSummary();assert.equal(ordinary.context.quiz,null);assert.equal(ordinary.requests.length,0);assert.equal(ordinary.modals.at(-1).title,'오늘 자란 나의 발견');
  const incomplete=setup();incomplete.context.quiz.index=4;incomplete.context.quizSummary();assert.equal(incomplete.context.quiz,null);assert.equal(incomplete.requests.length,0);
  const skipped=setup();skipped.context.quizSummary();await flush();skipped.context.quizSummary();await flush();assert.equal(skipped.requests.filter(r=>r.path==='answer').length,0);assert.equal(skipped.context.quiz,null);
});

test('a normal demo question is selected from its own track and never silently replaced by a joke',async()=>{
  const h=setup({mode:'demo'});h.context.quiz={...h.context.quiz,index:0,seen:[]};
  h.context.showQuestion=()=>{};await h.context.nextQuestion();assert.equal(h.context.quiz.question.id,'history');
});
