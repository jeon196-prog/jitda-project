import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {PRESENCE_POLL_MS,PRESENCE_WINDOW_MS,createPresenceMonitor,studentPresenceStatus,studentPresenceHTML,teacherPresenceHTML} from '../public/game/student-presence.mjs';

function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function harness(role='teacher'){
  let session={role,token:'first'},visible=true,time=5000;
  const reads=[],heartbeats=[],changes=[];
  const monitor=createPresenceMonitor({
    getSession:()=>session,isVisible:()=>visible,now:()=>time,
    readPresence(owner){const request=deferred();reads.push({...request,owner});return request.promise;},
    sendHeartbeat(owner){const request=deferred();heartbeats.push({...request,owner});return request.promise;},
    onChange:state=>changes.push(state)
  });
  return {monitor,reads,heartbeats,changes,setSession(value){session=value;},setVisible(value){visible=value;},advance(value){time+=value;},now:()=>time};
}
const response=(rows=[{playerId:'one',lastSeenAt:99000,online:true}])=>({ok:true,presence:{students:rows,serverNow:100000,onlineWindowMs:PRESENCE_WINDOW_MS,heartbeatIntervalMs:PRESENCE_POLL_MS}});

test('student heartbeats run immediately, coalesce, and wait 30 seconds between checks',async()=>{
  const h=harness('student'),first=h.monitor.check();
  assert.equal(h.monitor.check({force:true}),first);
  assert.equal(h.heartbeats.length,1);assert.equal(h.reads.length,0);
  h.heartbeats[0].resolve({ok:true});await first;
  h.advance(29999);await h.monitor.check();assert.equal(h.heartbeats.length,1);
  h.advance(1);const next=h.monitor.check();assert.equal(h.heartbeats.length,2);
  h.heartbeats[1].resolve({ok:true});await next;
});

test('hidden pages, demo, landing and signed-out sessions make no presence requests',async()=>{
  const h=harness('student');h.setVisible(false);await h.monitor.check({force:true});
  assert.equal(h.heartbeats.length,0);
  h.setVisible(true);
  for(const value of [null,{role:'demo',token:'x'},{role:'landing',token:'x'},{role:'student',token:''}]){
    h.setSession(value);await h.monitor.check({force:true});
  }
  assert.equal(h.heartbeats.length,0);assert.equal(h.reads.length,0);
});

test('a visible-page wake can refresh before the interval without adding nation reads',async()=>{
  const h=harness('student'),first=h.monitor.check();h.heartbeats[0].resolve({ok:true});await first;
  h.setVisible(false);h.advance(1000);await h.monitor.check({force:true});assert.equal(h.heartbeats.length,1);
  h.setVisible(true);const woke=h.monitor.check({force:true});assert.equal(h.heartbeats.length,2);
  h.heartbeats[1].resolve({ok:true});await woke;assert.equal(h.reads.length,0);
});

test('teacher requests use the lightweight presence endpoint and expose server-time-based status',async()=>{
  const h=harness(),pending=h.monitor.check();assert.equal(h.monitor.snapshot().status,'loading');
  h.reads[0].resolve(response([{playerId:'one',lastSeenAt:99000,online:true},{playerId:'two',lastSeenAt:null,online:false}]));await pending;
  const state=h.monitor.snapshot();assert.equal(state.status,'ready');assert.equal(h.heartbeats.length,0);
  assert.equal(studentPresenceStatus(state,'one',h.now()).kind,'online');
  assert.equal(studentPresenceStatus(state,'two',h.now()).label,'접속 확인 없음');
  assert.match(teacherPresenceHTML({state,members:[{id:'one'},{id:'two'}],now:h.now()}),/<strong>1명<\/strong> 접속 중/);
});

test('server timestamps and elapsed local time expire a student without trusting stale online flags',async()=>{
  const h=harness(),pending=h.monitor.check();h.reads[0].resolve(response([{playerId:'one',lastSeenAt:11000,online:true}]));await pending;
  assert.equal(studentPresenceStatus(h.monitor.snapshot(),'one',h.now()).kind,'online');
  h.advance(1001);assert.equal(studentPresenceStatus(h.monitor.snapshot(),'one',h.now()).kind,'offline');
  h.advance(90000);assert.equal(studentPresenceStatus(h.monitor.snapshot(),'one',h.now()).kind,'unknown');
  assert.doesNotMatch(teacherPresenceHTML({state:h.monitor.snapshot(),members:[{id:'one'}],now:h.now()}),/<strong>0명/,'an outdated roster is not evidence of zero students online');
});

test('a server-revoked or expired session stays offline even with a recent heartbeat timestamp',async()=>{
  const h=harness(),pending=h.monitor.check();h.reads[0].resolve(response([{playerId:'one',lastSeenAt:100000,online:false}]));await pending;
  assert.equal(studentPresenceStatus(h.monitor.snapshot(),'one',h.now()).kind,'offline');
  assert.match(studentPresenceHTML(h.monitor.snapshot(),'one',h.now()),/접속 확인 없음/);
  assert.match(teacherPresenceHTML({state:h.monitor.snapshot(),members:[{id:'one'}],now:h.now()}),/<strong>0명<\/strong> 접속 중/);
});

test('network errors mark every previous online status unknown until a successful retry',async()=>{
  const h=harness(),first=h.monitor.check();h.reads[0].resolve(response());await first;
  const second=h.monitor.check({force:true});h.reads[1].reject(new Error('offline'));await second;
  assert.equal(h.monitor.snapshot().status,'error');
  assert.equal(studentPresenceStatus(h.monitor.snapshot(),'one',h.now()).kind,'unknown');
  assert.match(teacherPresenceHTML({state:h.monitor.snapshot(),members:[{id:'one'}],now:h.now()}),/접속 정보를 가져오지 못했습니다/);
  const retry=h.monitor.check({force:true});h.reads[2].resolve(response());await retry;
  assert.equal(studentPresenceStatus(h.monitor.snapshot(),'one',h.now()).kind,'online');
});

test('switching teacher accounts allows a fresh request and ignores both old results and old errors',async()=>{
  for(const outcome of ['success','error']){
    const h=harness(),old=h.monitor.check();h.setSession({role:'teacher',token:'second'});
    const current=h.monitor.check({force:true});assert.equal(h.reads.length,2);
    h.reads[1].resolve(response([{playerId:'new',lastSeenAt:100000,online:true}]));await current;
    if(outcome==='success')h.reads[0].resolve(response());else h.reads[0].reject(new Error('old error'));
    await old;
    assert.equal(h.monitor.snapshot().status,'ready');
    assert.deepEqual([...h.monitor.snapshot().students.keys()],['new']);
  }
});

test('a reset invalidates pending requests even if the next session reuses the same token',async()=>{
  const h=harness(),old=h.monitor.check();h.monitor.reset();const current=h.monitor.check();
  h.reads[0].resolve(response());await old;assert.equal(h.monitor.snapshot().status,'loading');
  assert.equal(h.monitor.check(),current,'old finally cannot clear the newer pending request');
  h.reads[1].resolve(response([{playerId:'new',lastSeenAt:null,online:false}]));await current;
  assert.deepEqual([...h.monitor.snapshot().students.keys()],['new']);
});

test('logout or teacher view departure cannot apply a late online response',async()=>{
  const h=harness(),old=h.monitor.check();h.setSession(null);h.monitor.reset();
  h.reads[0].resolve(response());await old;
  assert.equal(h.monitor.snapshot().status,'idle');assert.equal(h.monitor.snapshot().students.size,0);
});

test('malformed, duplicate, and incomplete presence results become unknown rather than false offline',async()=>{
  for(const data of [{ok:true},{presence:{students:[],serverNow:'today',onlineWindowMs:90000}},response([{playerId:'one',lastSeenAt:null},{playerId:'one',lastSeenAt:1}]),response([{playerId:'one',lastSeenAt:'1000'}])]){
    const h=harness(),pending=h.monitor.check();h.reads[0].resolve(data);await pending;
    assert.equal(h.monitor.snapshot().status,'error');assert.equal(studentPresenceStatus(h.monitor.snapshot(),'one',h.now()).kind,'unknown');
  }
});

test('status labels use text plus dots and explicitly explain the 90-second limitation',async()=>{
  const h=harness(),pending=h.monitor.check();h.reads[0].resolve(response());await pending;
  const html=teacherPresenceHTML({state:h.monitor.snapshot(),members:[{id:'one'}],now:h.now()});
  assert.match(html,/접속 중 · 최근 90초 응답/);assert.match(html,/학습 활동 여부와는 다를 수/);
  assert.match(html,/data-action="presence-refresh"/);assert.match(html,/30초마다 자동 확인/);
  assert.match(studentPresenceHTML(h.monitor.snapshot(),'one',h.now()),/접속 중/);
});

test('presence polling keeps its refresh control focusable while duplicate requests are coalesced',async()=>{
  const h=harness(),pending=h.monitor.check();
  const html=teacherPresenceHTML({state:h.monitor.snapshot(),members:[],now:h.now()});
  assert.match(html,/data-action="presence-refresh" aria-busy="true"/);assert.doesNotMatch(html,/\bdisabled\b/);
  assert.equal(h.monitor.check({force:true}),pending);assert.equal(h.reads.length,1);
  h.reads[0].resolve(response());await pending;
});

const source=readFileSync(new URL('../public/game/app.mjs',import.meta.url),'utf8');
const parsed=ts.createSourceFile('app.mjs',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const realFunction=name=>parsed.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text===name).getText(parsed);

test('presence refresh patches only its own fragments, never the full game or modal',()=>{
  const h=harness(),summary={innerHTML:''},cell={dataset:{studentPresenceId:'one'},innerHTML:''};let renders=0;
  const context={mode:'teacher',view:'class',visiting:null,board:{members:[{id:'one'}]},Date,
    presenceMonitor:h.monitor,teacherPresenceHTML,studentPresenceHTML,
    $:selector=>selector==='[data-presence-summary]'?summary:null,app:{querySelectorAll:()=>[cell]},
    patchHTML(element,html){if(element)element.innerHTML=html;},
    render(){renders++;},dialog:{innerHTML:'existing modal'},quiz:{id:'existing quiz'}};
  vm.createContext(context);vm.runInContext(realFunction('refreshPresenceDOM'),context);
  context.refreshPresenceDOM();assert.match(summary.innerHTML,/학생 접속 현황/);assert.match(cell.innerHTML,/확인 필요/);
  assert.equal(renders,0);assert.equal(context.dialog.innerHTML,'existing modal');assert.equal(context.quiz.id,'existing quiz');
  summary.innerHTML='unchanged';context.mode='class';context.refreshPresenceDOM();assert.equal(summary.innerHTML,'unchanged');
});

test('the shipping class screen exposes presence only to a teacher, including each student row',()=>{
  const h=harness(),context={mode:'teacher',board:{room:{name:'가상 교실',code:'TEST'},settings:{},members:[{id:'one',nickname:'가상 학생',nationName:'가상 나라',era:0,score:{growth:0}}]},
    boardSort:'growth',teacherAccessBusy:false,session:{playerId:null},studentPresenceHTML,teacherPresenceHTML,presenceMonitor:h.monitor,
    teacherAccessHTML:()=>'',eraBy:()=>({name:'고조선'}),esc:value=>String(value),fmt:String,btn:()=>'',icon:()=>''};
  vm.createContext(context);vm.runInContext(['classScreen','teacherTop','teacherMembers'].map(realFunction).join('\n'),context);
  assert.match(context.classScreen(),/학생 접속 현황/);assert.match(context.classScreen(),/data-student-presence-id="one"/);
  context.mode='class';assert.doesNotMatch(context.classScreen(),/접속 상태|학생 접속 현황|data-student-presence/);
});
