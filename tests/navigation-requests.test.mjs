import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as engine from '../public/game/civ-engine.mjs';
import DEMO_DATA from '../public/game/demo-data.mjs';

// Execute the shipping request and navigation functions, without copying their
// concurrency logic. Only DOM, sound, storage and network boundaries are fakes.
// Parsing lets the test use the real event switch, including its nested HTML.
const source = readFileSync(new URL('../public/game/app.mjs',import.meta.url),'utf8');
const parsed = ts.createSourceFile('app.mjs',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const names = ['resetRebirthViews','resetClassViews','setSession','refreshBoardDOM','loadBoard','visit','closePanel','handleAction','openAvatar','startDemo','cacheDemo','openHistory','openHistoryDetail'];
const functions = names.map(name => {
  const node = parsed.statements.find(item => ts.isFunctionDeclaration(item) && item.name?.text === name);
  assert.ok(node,`app.mjs must expose its ${name} function to this isolated navigation harness`);
  return node.getText(parsed);
}).join('\n');

const flush = () => new Promise(resolve => setImmediate(resolve));
function harness() {
  const requests = [], notifications = [], renders = [];
  const localNation = engine.createNation({nickname:'나의 탐험가',nationName:'내 나라'},DEMO_DATA);
  const saved = new Map([['civilization-garden-demo-v1',JSON.stringify(localNation)]]);
  const context = {
    mode:'class',session:{token:'old-session',playerId:'my-player'},nation:structuredClone(localNation),
    view:'atlas',visiting:null,board:null,boardLoading:false,boardError:'',boardRequest:0,visitRequest:0,
    avatarDraft:null,treasureEra:0,bookEra:0,social:null,socialError:'',pendingSocialRequests:new Map(),
    selectedUid:null,buildingChoice:null,movingUid:null,zoom:1,panX:0,panY:0,quiz:null,hudHidden:false,
    studentAccess:'open',accessError:'',accessBusy:false,accessGeneration:0,teacherAccessBusy:false,
    cosmeticPreviewId:null,cosmeticPreviewIds:{},destroyPhotoFaceEditor(){},
    rebirthRequest:0,historyRequest:0,rebirthStatus:null,rebirthLoading:false,rebirthError:'',rebirthHistories:[],rebirthPagination:null,rebirthDraft:null,rebirthBusy:false,historyOwnerId:'',historyOwner:null,
    // Access-monitor behavior is exercised separately in class-access.test.mjs.
    accessMonitor:{reset(){}},presenceMonitor:{reset(){},check:async()=>{}},
    E:engine,DEMO_DATA,DATA:DEMO_DATA,
    hiddenNotified:new Set(),hiddenDiscoveryQueue:[],pendingEraConfirmation:null,
    queueHiddenDiscoveries(){},
    dialog:{close(){}},Sound:{playEffect(){}},window:{scrollTo(){}},$:()=>null,
    storage:{get:key=>saved.get(key)||null,set:(key,value)=>{saved.set(key,value);return true;},remove:key=>saved.delete(key)},
    render(){renders.push({view:context.view,visiting:context.visiting?.player?.id,board:context.board?.room?.name});},
    openModal(){renders.push({modal:true});},
    notify(message){notifications.push(message);},
    api(path){
      let resolve, reject;
      const promise = new Promise((yes,no)=>{resolve=yes;reject=no;});
      requests.push({path,token:context.session?.token,resolve,reject});
      return promise;
    }
  };
  vm.createContext(context);
  vm.runInContext(functions,context,{filename:'app-navigation-functions.mjs'});
  const action = (action,fields={}) => context.handleAction({dataset:{action,...fields}});
  return {context,requests,notifications,renders,action};
}

test('switching classrooms starts the new board immediately and late previous replies cannot clear or replace it', async () => {
  for(const previousOutcome of ['success-while-new-loading','failure-after-new-success']) {
    const h = harness();
    const old = h.context.loadBoard();
    assert.equal(h.requests.length,1);
    h.context.setSession({role:'teacher',token:'new-session',room:{name:'새 교실'}});
    assert.equal(h.requests.length,2,'the new teacher classroom must load immediately despite the old request');
    assert.equal(h.requests[1].token,'new-session');
    assert.equal(h.context.boardLoading,true);
    await h.context.loadBoard();
    assert.equal(h.requests.length,2,'repeated refreshes still coalesce within the same classroom');
    const currentBoard = {room:{name:'새 교실'},members:[]};
    if(previousOutcome === 'success-while-new-loading') {
      h.requests[0].resolve({room:{name:'예전 교실'},members:[{id:'old-pupil'}]});
      await old;
      assert.equal(h.context.board,null,'a previous classroom cannot supply the current map');
      assert.equal(h.context.boardLoading,true,'the previous finally cannot release the current request');
      h.requests[1].resolve(currentBoard);
      await flush();
    } else {
      h.requests[1].resolve(currentBoard);
      await flush();
      h.requests[0].reject(new Error('예전 교실 연결 오류'));
      await old;
    }
    assert.equal(h.context.board,currentBoard);
    assert.equal(h.context.boardLoading,false);
    assert.equal(h.context.boardError,'');
    assert.deepEqual(h.notifications,[],'stale errors must not appear in a different classroom');
    assert.equal(h.renders.at(-1).board,'새 교실');
  }
});

test('changing students on a shared device clears the previous surprise and era confirmation state', async () => {
  const h=harness();
  h.context.hiddenNotified.add('previous-student-discovery');
  h.context.hiddenDiscoveryQueue.push('previous-student-discovery');
  h.context.pendingEraConfirmation={era:0,missingCharacters:2,missingTreasures:1};
  h.context.rebirthDraft={requestId:'previous-student-rebirth',nationName:'이전 나라'};
  h.context.rebirthHistories=[{id:'previous-student-history'}];
  h.context.setSession({role:'student',playerId:'next-virtual-student',token:'next-local-session',nation:structuredClone(h.context.nation)});
  assert.equal(h.context.hiddenNotified.size,0,'a later student must see their own achievement surprise');
  assert.equal(h.context.hiddenDiscoveryQueue.length,0,'the previous student popup must not leak into another account');
  assert.equal(h.context.pendingEraConfirmation,null,'confirmation belongs to the student who reviewed the missing collection counts');
  assert.equal(h.context.rebirthDraft,null,'an irreversible reset draft must never follow a shared-device account switch');
  assert.equal(h.context.rebirthHistories.length,0,'the old student history must be cleared on account switch');
  h.context.hiddenNotified.add('next-student-discovery');
  h.context.hiddenDiscoveryQueue.push('next-student-discovery');
  await h.action('logout');
  assert.equal(h.context.hiddenNotified.size,0);
  assert.equal(h.context.hiddenDiscoveryQueue.length,0);
});

test('late history responses cannot reopen a modal after leaving or switching accounts',async()=>{
  for(const operation of ['openHistory','openHistoryDetail']){
    const h=harness(),pending=h.context[operation]('friend-history');
    assert.equal(h.requests.length,1);
    await h.action('home');const rendered=h.renders.length;
    h.requests[0].resolve({histories:[],pagination:{hasMore:false},history:{id:'old'},player:{id:'old'}});
    await pending;
    assert.equal(h.renders.length,rendered,operation);
    assert.deepEqual(h.notifications,[],operation);
  }
});

test('returning from an own history detail closes its modal while a friend history keeps a list modal',async()=>{
  for(const playerId of ['my-player','friend-player']){
    const h=harness();let closed=0;
    h.context.view='rebirth';
    h.context.dialog.close=()=>closed++;
    h.context.historyListHTML=()=>'<p>history list</p>';
    const pending=h.context.openHistory(playerId);
    h.requests[0].resolve({histories:[{id:'saved-history'}],pagination:{hasMore:false},player:{id:playerId,nickname:'가상 학생'}});
    await pending;
    assert.equal(h.context.rebirthHistories.length,1);
    assert.equal(closed,playerId==='my-player'?1:0);
    assert.equal(!!h.renders.at(-1)?.modal,playerId!=='my-player');
    assert.deepEqual(h.notifications,[]);
  }
});

test('the last selected island wins, and leaving the map invalidates pending visits including direct panel close', async () => {
  const h = harness();
  const first = h.action('atlas-visit',{id:'friend-A'});
  const last = h.action('atlas-visit',{id:'friend-B'});
  assert.deepEqual(h.requests.map(request=>request.path),['visit/friend-A','visit/friend-B']);
  h.requests[1].resolve({player:{id:'friend-B'}});
  await last;
  h.requests[0].resolve({player:{id:'friend-A'}});
  await first;
  assert.equal(h.context.visiting.player.id,'friend-B','a slower, earlier response cannot reverse the last selection');
  assert.equal(h.renders.at(-1).visiting,'friend-B');

  const exits = [
    ['nav',{view:'atlas'},'atlas'],['home',{},'garden'],['atlas-visit',{id:'my-player',own:'true'},'garden'],
    ['leave-visit',{},'garden'],['avatar',{},'avatar'],['logout',{},null],['demo',{},'garden'],['direct-close',{},'garden']
  ];
  for(const [exit,fields,expectedView] of exits) {
    const current = harness();
    const pending = current.action('atlas-visit',{id:'slow-friend'});
    const navigation = exit === 'direct-close' ? current.context.closePanel() : current.action(exit,fields);
    // Returning to the atlas legitimately starts its independent board read.
    for(const request of current.requests.filter(request=>request.path==='board')) request.resolve({room:{name:'우리 교실'},members:[]});
    await navigation;
    const renderCount = current.renders.length;
    const noticeCount = current.notifications.length;
    current.requests[0].resolve({player:{id:'slow-friend'}});
    await pending;
    assert.equal(current.context.visiting,null,`${exit}: delayed visit must not reopen a country`);
    if(expectedView) assert.equal(current.context.view,expectedView,exit);
    if(exit === 'logout') assert.equal(current.context.mode,'landing');
    if(exit === 'demo') assert.equal(current.context.mode,'demo');
    assert.equal(current.renders.length,renderCount,`${exit}: stale response must not render`);
    assert.equal(current.notifications.length,noticeCount,`${exit}: stale response must not notify`);
  }
});

test('background classroom refreshes keep the panel alive and skip unchanged board data',async()=>{
  const h=harness(),panel={},patches=[];
  h.context.mode='teacher';h.context.view='class';
  h.context.board={room:{name:'가상 교실'},members:[{id:'one',score:{growth:1}}]};
  h.context.$=selector=>selector==='.window-class .game-window-scroll'?panel:null;
  h.context.classScreen=()=>JSON.stringify(h.context.board);
  h.context.patchHTML=(element,html)=>{patches.push({element,html});return true;};
  const unchanged=h.context.loadBoard({quiet:true});
  assert.equal(patches.length,0,'a background request must not redraw to show a loading state');
  h.requests[0].resolve(structuredClone(h.context.board));await unchanged;
  assert.equal(patches.length,0);assert.equal(h.renders.length,0);
  const updated=h.context.loadBoard({quiet:true});
  const next={room:{name:'가상 교실'},members:[{id:'one',score:{growth:20}},{id:'two',score:{growth:10}}]};
  h.requests[1].resolve(next);await updated;
  assert.equal(patches.length,1);assert.equal(patches[0].element,panel);
  assert.match(patches[0].html,/"growth":20/);assert.equal(h.renders.length,0);
  assert.equal(h.context.board,next,'live scores and new students still arrive');
});

test('quiet board errors retain the previous board without interrupting work, while a manual retry reports errors',async()=>{
  const h=harness(),before={room:{name:'가상 교실'},members:[]};h.context.board=before;
  const quiet=h.context.loadBoard({quiet:true});h.requests[0].reject(new Error('temporary'));await quiet;
  assert.equal(h.context.board,before);assert.equal(h.renders.length,0);assert.deepEqual(h.notifications,[]);
  const manual=h.context.loadBoard();h.requests[1].reject(new Error('manual failure'));await manual;
  assert.deepEqual(h.notifications,['manual failure']);
});

test('a background reply cannot reopen a classroom panel after navigation away',async()=>{
  const h=harness();h.context.mode='teacher';h.context.view='class';
  const pending=h.context.loadBoard({quiet:true});h.context.view='museum';
  h.requests[0].resolve({room:{name:'가상 교실'},members:[]});await pending;
  assert.equal(h.context.view,'museum');assert.equal(h.renders.length,0);
});
