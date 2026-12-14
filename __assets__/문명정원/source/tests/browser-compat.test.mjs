import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {installBrowserCompatibility,withRequestTimeout,createRequestId,cloneGameState} from '../public/game/browser-compat.mjs';
import {createAccessMonitor} from '../public/game/class-access.mjs';
import {createPresenceMonitor} from '../public/game/student-presence.mjs';

const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function clock(withController=true){
  const timers=new Map();let serial=0,aborts=0;
  const runtime={
    setTimeout(callback,delay){const id=++serial;timers.set(id,{callback,delay});return id;},
    clearTimeout(id){timers.delete(id);},
    AbortController:withController?class{constructor(){this.signal={aborted:false};}abort(){this.signal.aborted=true;aborts++;}}:undefined
  };
  Object.defineProperty(runtime,'AbortSignal',{get(){assert.fail('native AbortSignal must not be required');}});
  return {runtime,timers,get aborts(){return aborts;},expire(){for(const [id,timer] of [...timers]){timers.delete(id);timer.callback();}}};
}

test('tablet requests succeed without AbortSignal.timeout and always release their timer',async()=>{
  const c=clock(),network=deferred();let received;
  const pending=withRequestTimeout(signal=>{received=signal;return network.promise;},10000,c.runtime);
  await flush();assert.equal(c.timers.size,1);assert.equal([...c.timers.values()][0].delay,10000);
  network.resolve({playEnabled:true});assert.deepEqual(await pending,{playEnabled:true});
  assert.equal(received.aborted,false);assert.equal(c.aborts,0);assert.equal(c.timers.size,0);
});

test('failed and synchronously throwing requests also release the timer',async()=>{
  for(const operation of [()=>Promise.reject(new Error('network unavailable')),()=>{throw new Error('network unavailable');}]){
    const c=clock();await assert.rejects(withRequestTimeout(operation,10000,c.runtime),/network unavailable/);
    assert.equal(c.timers.size,0);assert.equal(c.aborts,0);
  }
});

test('deadline aborts a supported request and exposes a useful Korean error',async()=>{
  const c=clock(),network=deferred();let signal;
  const pending=withRequestTimeout(value=>{signal=value;return network.promise;},10000,c.runtime);
  const rejected=assert.rejects(pending,error=>error.code==='REQUEST_TIMEOUT'&&error.name==='TimeoutError'&&/교실 응답/.test(error.message));
  await flush();c.expire();await rejected;
  assert.equal(signal.aborted,true);assert.equal(c.aborts,1);assert.equal(c.timers.size,0);
  network.resolve({late:true});await flush();assert.equal(c.timers.size,0);
});

test('an even older browser without AbortController still times out rather than hanging',async()=>{
  const c=clock(false),network=deferred();let signal='unread';
  const pending=withRequestTimeout(value=>{signal=value;return network.promise;},10000,c.runtime);
  const rejected=assert.rejects(pending,error=>error.code==='REQUEST_TIMEOUT');
  await flush();assert.equal(signal,undefined);c.expire();await rejected;
  network.resolve({late:true});await flush();assert.equal(c.aborts,0);assert.equal(c.timers.size,0);
  assert.equal(await withRequestTimeout(()=>Promise.resolve('recovered'),10000,c.runtime),'recovered');
  assert.equal(c.timers.size,0);
});

test('missing own-property and array-last methods are installed non-enumerably without replacing native methods',()=>{
  const realm=vm.runInNewContext('({Object,Array})');delete realm.Object.hasOwn;delete realm.Array.prototype.at;
  installBrowserCompatibility(realm);
  const value=Object.create({inherited:1});value.own=2;value.hasOwnProperty=null;
  assert.equal(realm.Object.hasOwn(value,'own'),true);assert.equal(realm.Object.hasOwn(value,'inherited'),false);
  assert.equal(realm.Object.hasOwn(Object.assign(Object.create(null),{x:1}),'x'),true);
  assert.equal(realm.Object.getOwnPropertyDescriptor(realm.Object,'hasOwn').enumerable,false);
  assert.equal(realm.Object.getOwnPropertyDescriptor(realm.Array.prototype,'at').enumerable,false);
  const nativeOwn=Object.hasOwn,nativeAt=Array.prototype.at;installBrowserCompatibility({Object,Array});
  assert.equal(Object.hasOwn,nativeOwn);assert.equal(Array.prototype.at,nativeAt);
});

test('the array fallback matches supported index coercions, sparse arrays and invalid receivers',()=>{
  const realm=vm.runInNewContext('({Object,Array})');delete realm.Array.prototype.at;installBrowserCompatibility(realm);
  const at=realm.Array.prototype.at;
  for(const index of [undefined,NaN,0,-0,1,-1,-2,-3,-4,3,1.8,-1.8,'1',Infinity,-Infinity]){
    assert.equal(at.call(['a','b','c'],index),['a','b','c'].at(index),String(index));
  }
  assert.equal(at.call({0:'x',length:1},-1),'x');assert.equal(at.call(new Array(2),0),undefined);
  assert.throws(()=>at.call(null),TypeError);assert.throws(()=>at.call([],1n),TypeError);
});

test('secure UUID fallback keeps request idempotency format and never uses insecure random values',()=>{
  let calls=0;
  const provider={getRandomValues(bytes){calls++;bytes.fill(calls);return bytes;}};
  const first=createRequestId(provider),second=createRequestId(provider);
  assert.match(first,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(first,second);assert.equal(calls,2);
  assert.equal(createRequestId({randomUUID(){return 'native-request';}}),'native-request');
  assert.throws(()=>createRequestId({}),/안전한 요청/);
});

test('JSON game-state cloning preserves owned items, old scenario rights and claim ledgers without mutating them',()=>{
  const value={nationName:'가상 나라',resources:{wood:123},characters:[{id:'test',copies:3}],scenarioAccess:{old:true},scenarioProgress:{done:{claimed:true}},hiddenMissions:{claimed:['sample']},avatar:{photoFace:{dataUrl:'synthetic-only'}}};
  const copy=cloneGameState(value,{});assert.deepEqual(copy,value);assert.notEqual(copy,value);
  copy.resources.wood=0;copy.hiddenMissions.claimed.push('new');assert.equal(value.resources.wood,123);assert.equal(value.hiddenMissions.claimed.length,1);
  let called=false;const native=cloneGameState(value,{structuredClone(input){called=true;return input;}});assert.equal(called,true);assert.equal(native,value);
});

const source=readFileSync(new URL('../public/game/app.mjs',import.meta.url),'utf8');
const parsed=ts.createSourceFile('app.mjs',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
function declaration(name){
  const statement=parsed.statements.find(node=>ts.isVariableStatement(node)&&node.declarationList.declarations.some(declaration=>declaration.name.getText(parsed)===name));
  assert.ok(statement,name);return statement.getText(parsed);
}
function accessHarness(){
  const c=clock(false),requests=[],blocks=[],restored=[];
  const context={mode:'class',session:{token:'virtual-student'},studentAccess:'open',
    withRequestTimeout:operation=>withRequestTimeout(operation,10000,c.runtime),createAccessMonitor,
    api(path,payload,options){const pending=deferred();requests.push({path,payload,options,...pending});return pending.promise;},
    blockStudentAccess(status){context.studentAccess=status;blocks.push(status);},
    setSession(result){restored.push(result);context.studentAccess='open';},notify(){}};
  vm.createContext(context);vm.runInContext(declaration('accessMonitor')+'\nglobalThis.monitor=accessMonitor;',context);
  return {c,context,requests,blocks,restored,monitor:context.monitor};
}

test('shipping access checks honor teacher pause and restore the same saved nation on old tablets',async()=>{
  const h=accessHarness();let check=h.monitor.check();await flush();assert.equal(h.requests[0].path,'access');
  h.requests[0].resolve({playEnabled:false});await check;assert.deepEqual(h.blocks,['paused']);
  check=h.monitor.check();await flush();h.requests[1].resolve({playEnabled:true});await flush();
  assert.equal(h.requests[2].path,'me');assert.equal(h.requests[2].options.allowWhileBlocked,true);
  const nation={resources:{wood:123},scenarioAccess:{old:true}};h.requests[2].resolve({nation});await check;
  assert.equal(h.restored[0].nation,nation);assert.equal(h.context.studentAccess,'open');assert.equal(h.c.timers.size,0);
});

test('a real timeout still blocks play safely and a later check can recover',async()=>{
  const h=accessHarness(),check=h.monitor.check();await flush();h.c.expire();await check;
  assert.deepEqual(h.blocks,['unavailable']);assert.equal(h.restored.length,0);
  h.requests[0].resolve({playEnabled:true});await flush();assert.equal(h.restored.length,0);
  const retry=h.monitor.check();await flush();h.requests[1].resolve({playEnabled:true});await flush();
  h.requests[2].resolve({nation:{nationName:'가상 나라'}});await retry;
  assert.equal(h.context.studentAccess,'open');assert.equal(h.restored.length,1);assert.equal(h.c.timers.size,0);
});

test('shipping teacher presence and paused student heartbeat use the same compatible timeout path',async()=>{
  for(const mode of ['class','teacher']){
    const c=clock(false),requests=[];
    const context={mode,view:'class',visiting:null,session:{token:'virtual-session'},document:{hidden:false},
      createPresenceMonitor,withRequestTimeout:operation=>withRequestTimeout(operation,10000,c.runtime),refreshPresenceDOM(){},
      api:async(path,payload,options)=>{requests.push({path,payload,options});return {presence:{students:[],serverNow:1000,onlineWindowMs:90000,heartbeatIntervalMs:30000}};}};
    vm.createContext(context);vm.runInContext(declaration('presenceMonitor')+'\nglobalThis.monitor=presenceMonitor;',context);
    await context.monitor.check();assert.equal(requests.length,1);assert.equal(c.timers.size,0);
    assert.equal(requests[0].path,mode==='class'?'presence/heartbeat':'presence');
    if(mode==='class')assert.equal(requests[0].options.allowWhileBlocked,true);
  }
});

test('the compatibility module loads before game modules and no client calls unsupported native timeout directly',()=>{
  assert.match(source,/^import \{withRequestTimeout,createRequestId\} from '\.\/browser-compat\.mjs';/);
  assert.doesNotMatch(source,/AbortSignal\.timeout|crypto\.randomUUID/);
});
