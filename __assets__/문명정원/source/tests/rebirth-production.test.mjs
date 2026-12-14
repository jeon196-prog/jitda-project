import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {getProductionStatus,startProduction,cancelProduction,claimProduction,validateDevelopmentState} from '../public/game/development-engine.mjs';
const total=bag=>Object.values(bag).reduce((s,n)=>s+n,0);
function make(tradition='producer'){
 const n=E.createNation({nickname:'가상 장인',nationName:'새 공방나라'},DATA);
 n.rebirth={version:1,cycle:1,tradition,lifetimeMastered:144,lifetimeAnswered:144,lastRebornAt:new Date().toISOString(),challengesClaimed:[],monuments:[]};
 return n;
}
test('producer pays eleven instead of twelve materials for one recipe and keeps the stated output',()=>{
 const n=make(),recipe=getProductionStatus(n,DATA).recipes.find(r=>r.id==='harvest');
 assert.equal(total(recipe.cost),11);assert.equal(recipe.rebirthSupport,1);assert.equal(total(recipe.output),24);
 const before=total(n.resources),r=startProduction(n,{recipeId:'harvest',buildingUid:'b2'},DATA);
 assert.equal(r.ok,true);assert.equal(total(n.resources),before-11);assert.equal(n.production.order.rebirthSupport,1);assert.equal(validateDevelopmentState(n,DATA).ok,true);
});
test('old nations and other traditions keep the exact production cost and do not get a support field',()=>{
 const old=E.createNation({nickname:'기존 가상학생',nationName:'기존 공방나라'},DATA),other=make('collector');
 for(const n of [old,other]){const q=getProductionStatus(n,DATA).recipes.find(r=>r.id==='harvest');assert.equal(total(q.cost),12);assert.equal(q.rebirthSupport,undefined);assert.equal(startProduction(n,{recipeId:'harvest',buildingUid:'b2'},DATA).ok,true);assert.equal(n.production.order.rebirthSupport,undefined);assert.equal(validateDevelopmentState(n,DATA).ok,true);}
});
test('repeated start and cancellation never pay out the civilization support',()=>{
 const n=make(),before=structuredClone(n.resources);
 for(let i=0;i<8;i++){assert.equal(startProduction(n,{recipeId:'harvest',buildingUid:'b2'},DATA).ok,true);const id=n.production.order.id;assert.equal(cancelProduction(n,{orderId:id},DATA).ok,true);assert.deepEqual(n.resources,before);const again=cancelProduction(n,{orderId:id},DATA);assert.equal(again.ok,false);assert.deepEqual(n.resources,before);}
});
test('three distinct rewarded answers complete only one order; replaying an answer or claim cannot duplicate support',()=>{
 const n=make();assert.equal(E.startProduction(n,{recipeId:'harvest',buildingUid:'b2'},DATA).ok,true);
 const id=n.production.order.id,qs=DATA.questions.filter(q=>q.era===0&&(q.learningTrack||'basic')==='basic').slice(0,3);
 assert.equal(E.answerQuestion(n,{questionId:qs[0].id,choice:qs[0].answer},DATA).ok,true);
 assert.equal(n.production.order.progress,1);
 const resources=structuredClone(n.resources);E.answerQuestion(n,{questionId:qs[0].id,choice:qs[0].answer},DATA);assert.deepEqual(n.resources,resources);assert.equal(n.production.order.progress,1);
 for(const q of qs.slice(1))E.answerQuestion(n,{questionId:q.id,choice:q.answer},DATA);
 assert.equal(n.production.order.status,'ready');assert.equal(total(n.production.order.output),24);assert.equal(n.production.order.deferredWood,12);
 assert.equal(E.validateNation(n,DATA).ok,true);const before=n.resources.grain;
 const r=E.claimProduction(n,{orderId:id},DATA);assert.equal(r.ok,true);assert.equal(n.resources.grain,before+24);const saved=JSON.stringify(n);
 assert.equal(E.claimProduction(n,{orderId:id},DATA).ok,false);assert.equal(JSON.stringify(n),saved);
});
test('forged production support is rejected and early collection has no effect',()=>{
 const n=make();startProduction(n,{recipeId:'harvest',buildingUid:'b2'},DATA);const before=JSON.stringify(n);
 assert.equal(claimProduction(n,{orderId:n.production.order.id},DATA).ok,false);assert.equal(JSON.stringify(n),before);
 n.production.order.rebirthSupport=100;assert.equal(validateDevelopmentState(n,DATA).ok,false);
});
test('cancel after learning refunds only paid deposit and deferred real wood',()=>{
 const n=make();startProduction(n,{recipeId:'harvest',buildingUid:'b2'},DATA);const q=DATA.questions.find(q=>q.era===0&&(q.learningTrack||'basic')==='basic');E.answerQuestion(n,{questionId:q.id,choice:q.answer},DATA);
 const before=total(n.resources),id=n.production.order.id;const r=cancelProduction(n,{orderId:id},DATA);assert.equal(r.ok,true);assert.equal(total(r.refund),15);assert.equal(total(n.resources),before+15);
});
test('production cost version is explicit and cannot be forged into a different accepted deposit',()=>{
 const n=make();startProduction(n,{recipeId:'harvest',buildingUid:'b2'},DATA);assert.equal(n.production.order.rebirthCostVersion,1);
 for(const value of ['1',2,null]){const bad=structuredClone(n);bad.production.order.rebirthCostVersion=value;assert.equal(validateDevelopmentState(bad,DATA).ok,false);}
 assert.equal(validateDevelopmentState(n,DATA).ok,true);
});
