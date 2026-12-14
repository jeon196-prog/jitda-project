import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {createAccessMonitor,teacherAccessHTML,studentAccessHTML} from '../public/game/class-access.mjs';

function deferred(){
  let resolve,reject;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  return {promise,resolve,reject};
}

function harness(){
  let owner='first-student';
  const reads=[],results=[],errors=[];
  const monitor=createAccessMonitor({
    getOwner:()=>owner,
    readAccess(token){const pending=deferred();reads.push({token,...pending});return pending.promise;},
    onResult(result,token,stillCurrent){results.push({result,token,stillCurrent});},
    onError(error,token){errors.push({error,token});}
  });
  return {monitor,reads,results,errors,setOwner(value){owner=value;}};
}

test('access checks coalesce while a session is pending, then poll fresh server state',async()=>{
  const h=harness();
  const first=h.monitor.check();
  assert.equal(h.monitor.check(),first,'interval and focus must share a pending status request');
  assert.equal(h.reads.length,1);
  h.reads[0].resolve({playEnabled:false});
  await first;
  assert.equal(h.results[0].result.playEnabled,false);
  assert.equal(h.results[0].token,'first-student');
  const second=h.monitor.check();
  assert.notEqual(second,first,'a completed status request must not freeze the remembered restriction');
  assert.equal(h.reads.length,2);
  h.reads[1].resolve({playEnabled:true});
  await second;
  assert.deepEqual(h.results.map(({result})=>result.playEnabled),[false,true]);
  assert.deepEqual(h.errors,[]);
});

test('no active student session causes no status request or callback',async()=>{
  const h=harness();h.setOwner(null);
  await h.monitor.check();
  assert.equal(h.reads.length,0);
  assert.equal(h.results.length,0);
  assert.equal(h.errors.length,0);
});

test('switching accounts permits an immediate check and ignores the prior account result',async()=>{
  const h=harness();
  const previous=h.monitor.check();
  h.setOwner('second-student');
  const current=h.monitor.check();
  assert.equal(h.reads.length,2,'the previous account cannot hold the next account status request');
  h.reads[0].resolve({playEnabled:true});
  await previous;
  assert.equal(h.results.length,0,'a delayed previous reply must not unlock the next student');
  assert.equal(h.monitor.check(),current,'the old finally must not clear the new in-flight request');
  h.reads[1].resolve({playEnabled:false});
  await current;
  assert.equal(h.results.length,1);
  assert.equal(h.results[0].token,'second-student');
  assert.equal(h.results[0].result.playEnabled,false);
});

test('a previous account error cannot replace the current classroom state',async()=>{
  const h=harness();
  const previous=h.monitor.check();
  h.setOwner('second-student');
  const current=h.monitor.check();
  h.reads[1].resolve({playEnabled:true});
  await current;
  h.reads[0].reject(new Error('previous request disconnected'));
  await previous;
  assert.equal(h.errors.length,0);
  assert.deepEqual(h.results.map(item=>item.token),['second-student']);
});

test('reset invalidates a pending check even when the next session has the same token',async()=>{
  const h=harness();
  const previous=h.monitor.check();
  h.monitor.reset();
  const current=h.monitor.check();
  h.reads[0].resolve({playEnabled:true});
  await previous;
  assert.equal(h.results.length,0);
  assert.equal(h.monitor.check(),current);
  h.reads[1].resolve({playEnabled:false});
  await current;
  assert.equal(h.results.length,1);
  assert.equal(h.results[0].result.playEnabled,false);
});

test('logout invalidates a successful status reply without issuing another request',async()=>{
  const h=harness();
  const previous=h.monitor.check();
  h.setOwner(null);
  h.monitor.reset();
  h.reads[0].resolve({playEnabled:true});
  await previous;
  await h.monitor.check();
  assert.equal(h.reads.length,1);
  assert.equal(h.results.length,0);
});

test('network errors fail through the error callback and a later check can recover',async()=>{
  const h=harness();
  const first=h.monitor.check();
  const failure=new Error('network unavailable');
  h.reads[0].reject(failure);
  await first;
  assert.equal(h.errors.length,1);
  assert.equal(h.errors[0].error,failure);
  assert.equal(h.errors[0].token,'first-student');
  assert.equal(h.results.length,0);
  const retry=h.monitor.check();
  h.reads[1].resolve({playEnabled:true});
  await retry;
  assert.equal(h.results.length,1);
});

test('malformed status cannot unlock a classroom, including truthy string and missing values',async()=>{
  for(const response of [{},{playEnabled:'true'},{playEnabled:1},null]){
    const h=harness();
    const check=h.monitor.check();
    h.reads[0].resolve(response);
    await check;
    assert.equal(h.results.length,0,JSON.stringify(response));
    assert.equal(h.errors.length,1,JSON.stringify(response));
    assert.match(h.errors[0].error.message,/사용 여부/);
  }
});

test('an asynchronous resume can verify ownership again after fetching the saved nation',async()=>{
  let owner='first-student';
  const restoration=deferred(),entered=deferred();
  const commits=[];
  const monitor=createAccessMonitor({
    getOwner:()=>owner,
    readAccess:async()=>({playEnabled:true}),
    async onResult(result,token,stillCurrent){
      entered.resolve();
      const nation=await restoration.promise;
      if(stillCurrent())commits.push({token,nation});
    },
    onError(error){assert.fail(error.message);}
  });
  const check=monitor.check();
  await entered.promise;
  owner='second-student';monitor.reset();
  restoration.resolve({nationName:'previous saved nation'});
  await check;
  assert.deepEqual(commits,[],'a resumed previous nation must not enter a new student session');
});

test('failure while restoring a permitted session keeps the monitor recoverable',async()=>{
  const failure=new Error('saved nation is temporarily unavailable');
  const errors=[];let results=0;
  const monitor=createAccessMonitor({
    getOwner:()=> 'student',
    readAccess:async()=>({playEnabled:true}),
    async onResult(){if(++results===1)throw failure;},
    onError(error,token){errors.push({error,token});}
  });
  await monitor.check();
  assert.equal(errors.length,1);
  assert.equal(errors[0].error,failure);
  assert.equal(errors[0].token,'student');
  await monitor.check();
  assert.equal(results,2);
  assert.equal(errors.length,1);
});

test('teacher controls submit an explicit desired state and lock repeat submission while saving',()=>{
  const enabled=teacherAccessHTML({enabled:true});
  const paused=teacherAccessHTML({enabled:false});
  assert.match(enabled,/data-action="set-play-enabled" data-enabled="false"/);
  assert.match(paused,/data-action="set-play-enabled" data-enabled="true"/);
  assert.match(paused,/학생 사용 켜기/);
  assert.match(enabled,/학생 사용 끄기/);
  assert.match(teacherAccessHTML({enabled:true,busy:true}),/disabled aria-busy="true"/);
});

test('blocked screens preserve a way to recheck and enter as teacher, and escape untrusted text',()=>{
  const paused=studentAccessHTML({roomName:'<img src=x onerror=alert(1)>'});
  assert.match(paused,/data-action="check-class-access"/);
  assert.match(paused,/data-action="teacher-login"/);
  assert.match(paused,/나라와 학습 기록은 그대로/);
  assert.ok(!paused.includes('<img'));
  assert.match(paused,/&lt;img/);
  const unavailable=studentAccessHTML({status:'unavailable',error:'<script>unsafe()</script>',busy:true});
  assert.match(unavailable,/연결 확인 필요/);
  assert.ok(!unavailable.includes('<script>'));
  assert.match(unavailable,/&lt;script&gt;/);
  assert.match(unavailable,/disabled aria-busy="true"/);
});

// Evaluate the shipping API boundary rather than reproducing its epoch logic.
// These are fake responses: no browser, real session, or production request.
const appSource=readFileSync(new URL('../public/game/app.mjs',import.meta.url),'utf8');
const parsed=ts.createSourceFile('app.mjs',appSource,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const apiNode=parsed.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='api');
assert.ok(apiNode,'the game must expose its API request boundary');
function apiHarness(){
  const requests=[],blocks=[];
  const saved=new Map([['civilization-garden-token','first-student-token']]);
  const context={
    mode:'class',session:{token:'first-student-token'},nation:{rebirth:{cycle:0}},studentAccess:'open',accessGeneration:0,
    PAUSED_MESSAGE:'paused by teacher',
    storage:{get:key=>saved.get(key)||null},
    fetch(url,options){const pending=deferred();requests.push({url,options,...pending});return pending.promise;},
    blockStudentAccess(status,token){blocks.push({status,token});context.studentAccess=status;context.accessGeneration++;}
  };
  vm.createContext(context);
  vm.runInContext(apiNode.getText(parsed),context,{filename:'app-class-access-api.mjs'});
  return {context,requests,blocks,respond(index,data,ok=true,status=200){requests[index].resolve({ok,status,json:async()=>data});}};
}

test('student POST bodies carry the current rebirth cycle but public login fields remain unchanged',async()=>{
  const h=apiHarness();h.context.nation.rebirth.cycle=3;
  const action=h.context.api('action',{type:'build',buildingId:'hut'});
  assert.equal(JSON.parse(h.requests[0].options.body).cycle,3);
  h.respond(0,{ok:true});await action;
  const login=h.context.api('join',{code:'LOCAL',nickname:'가상'});
  assert.equal(Object.hasOwn(JSON.parse(h.requests[1].options.body),'cycle'),false);
  h.respond(1,{ok:true});await login;
});

test('delayed gameplay and roster responses cannot revive a screen after the teacher pause',async()=>{
  for(const path of ['action','answer','gift/send','trade/create','board','visit/friend']){
    const h=apiHarness();
    const request=h.context.api(path,['board','visit/friend'].includes(path)?undefined:{value:1});
    h.context.blockStudentAccess('paused','first-student-token');
    h.respond(0,{ok:true,nation:{nationName:'delayed nation'},members:[]});
    await assert.rejects(request,error=>error.code==='PLAY_PAUSED',path);
    assert.equal(h.context.studentAccess,'paused',path);
    assert.equal(h.blocks.length,1,path);
  }
});

test('old requests cannot supply state or apply a pause to a newly selected account',async()=>{
  for(const outcome of ['success','paused']){
    const h=apiHarness();
    const request=h.context.api('me');
    h.context.session={token:'second-student-token'};
    h.context.accessGeneration++;
    if(outcome==='success')h.respond(0,{ok:true,nation:{nationName:'old nation'}});
    else h.respond(0,{ok:false,code:'PLAY_PAUSED',error:'previous classroom is paused'},false,403);
    await assert.rejects(request,error=>error.code===(outcome==='success'?'SESSION_CHANGED':'PLAY_PAUSED'));
    assert.equal(h.context.studentAccess,'open');
    assert.deepEqual(h.blocks,[],'the old classroom cannot lock the new account');
  }
});

test('a current session pause response invokes the common restriction even on first restore',async()=>{
  for(const mode of ['class','landing']){
    const h=apiHarness();h.context.mode=mode;
    if(mode==='landing')h.context.session=null;
    const request=h.context.api('me');
    h.respond(0,{ok:false,code:'PLAY_PAUSED',error:'classroom is paused'},false,403);
    await assert.rejects(request,error=>error.code==='PLAY_PAUSED');
    assert.deepEqual(h.blocks,[{status:'paused',token:'first-student-token'}]);
  }
});

test('resuming permits a current saved-nation fetch while keeping older replies invalid',async()=>{
  const h=apiHarness();
  const old=h.context.api('answer',{choice:0});
  h.context.blockStudentAccess('paused','first-student-token');
  const restore=h.context.api('me',undefined,{allowWhileBlocked:true});
  h.respond(1,{ok:true,nation:{nationName:'latest saved nation'}});
  const restored=await restore;
  assert.equal(restored.nation.nationName,'latest saved nation');
  h.respond(0,{ok:true,nation:{nationName:'older answer nation'}});
  await assert.rejects(old,error=>error.code==='PLAY_PAUSED');
});

test('presence heartbeat sends no game cycle and works on the teacher-paused student screen',async()=>{
  const h=apiHarness();h.context.nation.rebirth.cycle=3;h.context.blockStudentAccess('paused','first-student-token');
  const heartbeat=h.context.api('presence/heartbeat',{},{allowWhileBlocked:true});
  assert.equal(Object.hasOwn(JSON.parse(h.requests[0].options.body),'cycle'),false);
  assert.equal(h.requests[0].options.headers.Authorization,'Bearer first-student-token');
  h.respond(0,{ok:true,presence:{lastSeenAt:1000,serverNow:1000,onlineWindowMs:90000,heartbeatIntervalMs:30000}});
  assert.equal((await heartbeat).ok,true);assert.equal(h.context.studentAccess,'paused');
});
