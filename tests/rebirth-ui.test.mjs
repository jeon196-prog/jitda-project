import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {rebirthScreenHTML,rebirthPrepareHTML,rebirthConfirmHTML,historyListHTML,historyDetailHTML,drawOddsHTML,REBIRTH_TRADITIONS} from '../public/game/rebirth-ui.mjs';
import {historyVillageSVG,rebirthWorldArt,rebirthBadgeHTML} from '../public/game/rebirth-art.mjs';
import {worldLayout} from '../public/game/world-layout.mjs';
import {gameDockHTML,gameQuickMenuHTML,gameWorldHUD} from '../public/game/game-chrome.mjs';

const fresh=()=>E.createNation({nickname:'가상 탐험가',nationName:'가상 나라'},DATA);
const percentages=html=>[...html.matchAll(/<strong>([\d.,]+)%<\/strong>/g)].map(m=>Number(m[1].replaceAll(',','')));
const disabled=(html,action)=>new RegExp(`<button[^>]*data-action="${action}"[^>]*disabled`).test(html);

test('rebirth screen gates irreversible reset behind real requirements and pending social records',()=>{
  const nation=fresh(),status=E.getRebirthStatus(nation,DATA);
  const locked=rebirthScreenHTML({data:DATA,nation,status});
  assert.ok(disabled(locked,'rebirth-prepare'));
  assert.match(locked,/144/);assert.match(locked,/18/);assert.match(locked,/나의 역사관/);
  const eligible=rebirthScreenHTML({data:DATA,nation,status:{...status,eligible:true}});
  assert.equal(disabled(eligible,'rebirth-prepare'),false);
  const blocked=rebirthScreenHTML({data:DATA,nation,status:{...status,eligible:false,blocked:true,pending:{gifts:2,trades:1},blockingMessage:'선물을 먼저 받아요.'}});
  assert.ok(disabled(blocked,'rebirth-prepare'));assert.match(blocked,/선물 2건 \/ 교역 1건/);
  assert.doesNotMatch(locked,/숨겨진|히든|희든/);
});

test('preparation and confirmation disclose reset scope, optional face and exact typed consent',()=>{
  const nation=fresh();nation.nationName='<img src=x onerror=alert(1)>';
  const prep=rebirthPrepareHTML({nation,status:E.getRebirthStatus(nation,DATA)});
  for(const t of REBIRTH_TRADITIONS)assert.match(prep,new RegExp(`value="${t.id}"`));
  assert.match(prep,/name="keepFace"/);assert.doesNotMatch(prep,/name="keepFace" checked/);
  assert.match(prep,/&lt;img/);assert.doesNotMatch(prep,/<img src=x/);
  const confirm=rebirthConfirmHTML({nation,draft:{tradition:'collector',nationName:'새 나라',keepFace:false}});
  assert.match(confirm,/pattern="환생" required/);assert.match(confirm,/시대·땅·건물/);assert.match(confirm,/학습 진행·풀이·보상 수령·시나리오/);assert.match(confirm,/돌아가 플레이하는 기능은 없어요/);
  assert.ok(disabled(rebirthConfirmHTML({nation,draft:{},busy:true}),'rebirth-back'));
});

test('demo exposes participation guidance and never a reset form',()=>{
  const html=rebirthScreenHTML({data:DATA,nation:fresh(),mode:'demo'});
  assert.match(html,/학급에 참여한 학생 나라/);assert.doesNotMatch(html,/rebirth-prepare|rebirth-confirm-form/);
  assert.match(gameQuickMenuHTML('class'),/data-view="rebirth"/);
  assert.match(gameDockHTML({view:'rebirth',mode:'class'}),/문명 계승/);
  assert.doesNotMatch(gameQuickMenuHTML('teacher'),/data-view="rebirth"/);
});

test('probabilities display engine percent values including pity rather than static base rates',()=>{
  const nation=fresh();nation.rebirth={cycle:3,tradition:'collector'};
  let odds=E.getCharacterDrawOdds(nation,DATA);
  assert.deepEqual(percentages(drawOddsHTML({data:DATA,odds})),odds.rarities.map(row=>Number(row.percent.toFixed(2))));
  nation.pityLegendary=59;odds=E.getCharacterDrawOdds(nation,DATA);
  assert.deepEqual(percentages(drawOddsHTML({data:DATA,odds})),odds.rarities.map(row=>Number(row.percent.toFixed(2))));
  assert.match(drawOddsHTML({data:DATA,odds}),/누적 보장을 반영한 다음 1회/);
  const treasure=E.getTreasureDrawOdds(nation,DATA,{era:nation.era});
  assert.deepEqual(percentages(drawOddsHTML({data:DATA,odds:treasure,kind:'treasures'})),treasure.rarities.map(row=>Number(row.percent.toFixed(2))));
});

test('history artwork reuses saved buildings, exhibits and selected people but exposes no actions or face image',()=>{
  const nation=fresh();nation.characters=DATA.characters.filter(c=>c.era===0).slice(0,3).map(c=>({id:c.id,level:2,copies:3}));nation.villageCharacterIds=nation.characters.map(c=>c.id);
  nation.avatar.photoFace={dataUrl:'data:image/png;base64,PRIVATE_FACE'};
  nation.treasures=[{id:DATA.treasures[0].id}];nation.exhibits=[DATA.treasures[0].id,null,null];
  const before=JSON.stringify(nation),html=historyVillageSVG(nation,DATA);
  assert.equal(JSON.stringify(nation),before);
  assert.match(html,/history-village-art/);assert.match(html,/village-crowd/);assert.match(html,/exhibition-deck/);
  assert.doesNotMatch(html,/data-action=|role="button"|tabindex="0"|PRIVATE_FACE|data:image/);
  for(const c of nation.characters)assert.match(html,new RegExp(DATA.characters.find(v=>v.id===c.id).name));
});

test('archives render public names and summaries safely, with working pagination and empty state',()=>{
  const nation=fresh();delete nation.nationName;
  const html=historyDetailHTML({data:DATA,history:{cycle:0,record:{nationName:'<과거나라>',summary:{masteredCount:144},snapshot:nation}},player:{nickname:'가상'}});
  assert.match(html,/&lt;과거나라&gt;/);assert.match(html,/144개의 발견/);assert.match(html,/감상만/);
  assert.match(historyListHTML({data:DATA}),/아직 남긴 역사책이 없어요/);
  const list=historyListHTML({data:DATA,histories:[{id:'archive1',cycle:0,nationName:'옛 나라',era:7}],pagination:{hasMore:true},playerId:'player1'});
  assert.match(list,/data-action="rebirth-history-detail"/);assert.match(list,/data-action="rebirth-history-more" data-player-id="player1"/);
});

test('rebirth decoration changes by count without mutating land or building coordinates',()=>{
  const nation=fresh(),layout=worldLayout(nation),before=JSON.stringify(nation);
  assert.equal(rebirthWorldArt(layout,nation),'');assert.equal(rebirthBadgeHTML(nation),'');
  nation.rebirth={cycle:1,monuments:[]};const first=rebirthWorldArt(layout,nation);
  nation.rebirth={cycle:5,monuments:['lantern','banner','memorial']};const fifth=rebirthWorldArt(layout,nation);
  assert.match(first,/data-rebirth-count="1"/);assert.match(fifth,/data-rebirth-count="5"/);assert.ok(fifth.length>first.length);
  assert.doesNotMatch(fifth,/data-action=|data-x=|data-y=/);
  delete nation.rebirth;assert.equal(JSON.stringify(nation),before);
});

test('visiting a friend offers that friend’s class-scoped history while maintaining read-only visit tools',()=>{
  const nation=fresh(),friend={...fresh(),nationName:'친구 나라',rebirth:{cycle:2}},html=gameWorldHUD({data:DATA,learningData:DATA,nation,visiting:{nation:friend,player:{id:'friend-id',nickname:'가상 친구'}},mode:'class',viewerId:'self'});
  assert.match(html,/data-action="rebirth-history-list" data-player-id="friend-id"/);
  assert.match(html,/문명 계승 2회/);
  assert.doesNotMatch(html,/data-action="rebirth-prepare"/);
});
