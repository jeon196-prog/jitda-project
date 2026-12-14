/** Synthetic offline economy analysis. Never reads or writes a database. */
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {COSMETIC_ITEMS,shopItemStatus} from '../public/game/cosmetic-shop.mjs';
const clone = value=>JSON.parse(JSON.stringify(value));
function at(day,fn){const old=Date.now;Date.now=()=>Date.UTC(2026,9,1+day,3);try{return fn();}finally{Date.now=old;}}
function growthReserve(era){
  // A deliberately conservative full-price budget: first land expansion,
  // three first city investments, and up to three ordinary buildings payable
  // with wood/grain/current-era currency. Other-era materials are not modeled.
  const reserve={wood:240+60+70+50,grain:160+40+30+30};
  const buildings=DATA.buildings.filter(b=>b.era===era&&!b.scenarioReward&&!b.treasureId&&Object.keys(b.cost).every(key=>['wood','grain',DATA.eras[era].currency].includes(key))).slice(0,3);
  for(const b of buildings)for(const [key,value]of Object.entries(b.cost))reserve[key]=(reserve[key]||0)+value;
  return reserve;
}
function scenario(item,reserve={}){
  const n=E.createNation({nickname:'가상 학습자',nationName:'상점 수입 계산',startEra:item.era},DATA);
  const pool=DATA.questions.filter(q=>q.era===item.era&&q.rewardProfile!=='exploration'&&q.difficulty!=='advanced');
  const opening=clone(n.resources),firstDay={},reviewDay={};
  let requiredDays=null;
  for(let day=0;day<90;day++)at(day,()=>{
    if(requiredDays!==null)return;
    const before=clone(n.resources),ids=Array.from({length:6},(_,i)=>pool[(day*6+i)%pool.length]);
    for(const q of ids){const r=E.answerQuestion(n,{questionId:q.id,choice:q.answer},DATA);if(!r.ok)throw new Error(r.message);}
    for(const task of E.getDailyTasks(n,DATA))if(task.completed&&!task.claimed)E.claimDailyTask(n,{taskId:task.id},DATA);
    for(const goal of E.getMilestones(n,DATA))if(goal.completed&&!goal.claimed)E.claimMilestone(n,{milestoneId:goal.id},DATA);
    const bag=Object.fromEntries(Object.keys(n.resources).map(key=>[key,n.resources[key]-before[key]]).filter(([,v])=>v));
    if(day===0)Object.assign(firstDay,bag);
    if(day===5)Object.assign(reviewDay,bag);
    const status=shopItemStatus(n,item,DATA),funded=Object.entries({...item.cost,...reserve}).every(([key])=>n.resources[key]>=(item.cost[key]||0)+(reserve[key]||0));
    if(status.canBuy&&funded){const r=E.buyCosmetic(n,{itemId:item.id},DATA);if(!r.ok)throw new Error(r.message);requiredDays=day+1;}
  });
  return {days:requiredDays,opening,firstDayIncome:firstDay,sampleReviewDayIncome:reviewDay,reserved:reserve};
}
const result={
  model:'한국시간 하루 서로 다른 기본 6문항. 처음에는 새문제, 이후 순환 복습. 학습3·6 의뢰 및 달성된 장기목표 수령. 선물·교역·보물·추가시나리오·생산 수입 없음. 각 품목을 별도로 모으며 구매. 순수외형 효과 0.',
  existingCosts:{land:E.LAND_EXPANSIONS.map(clone),firstCityInvestments:{wood:180,grain:100}},
  rows:COSMETIC_ITEMS.map(item=>({id:item.id,era:item.era,name:item.name,cost:item.cost,requirements:item.requirements,savingsOnly:scenario(item),withGrowthReserve:scenario(item,growthReserve(item.era))}))
};
console.log(JSON.stringify(result,null,2));
