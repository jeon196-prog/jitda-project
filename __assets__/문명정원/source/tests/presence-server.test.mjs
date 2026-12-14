import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createGameHandler} from '../lib/game-server.mjs';
import {isStudentOnline, STUDENT_HEARTBEAT_INTERVAL_MS, STUDENT_ONLINE_WINDOW_MS} from '../lib/student-presence.mjs';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';

// Actual migrations + isolated synthetic SQLite; no production/network calls.
class LocalD1 {
  constructor() {
    this.sql = new DatabaseSync(':memory:'); this.presenceWrites = 0;
    this.sql.exec('PRAGMA foreign_keys=ON');
    const directory = fileURLToPath(new URL('../drizzle/', import.meta.url));
    for (const file of readdirSync(directory).filter(file => file.endsWith('.sql')).sort()) this.sql.exec(readFileSync(`${directory}/${file}`, 'utf8'));
  }
  prepare(sql) {
    const owner = this;
    return {sql, args: [], bind(...args) {return {...this, args};},
      async first() {return owner.sql.prepare(sql).get(...this.args) || null;},
      async all() {return {results: owner.sql.prepare(sql).all(...this.args)};},
      async run() {
        if (owner.beforeRun) {const hook = owner.beforeRun; owner.beforeRun = null; hook();}
        const result = owner.sql.prepare(sql).run(...this.args);
        if (/INSERT INTO student_presence/.test(sql)) owner.presenceWrites += Number(result.changes);
        return {success: true, meta: {changes: Number(result.changes)}};
      }};
  }
  async batch(statements) {
    this.sql.exec('BEGIN IMMEDIATE');
    try {
      const result = statements.map(statement => ({success: true, meta: {changes: Number(this.sql.prepare(statement.sql).run(...statement.args).changes)}}));
      this.sql.exec('COMMIT'); return result;
    } catch (error) {this.sql.exec('ROLLBACK'); throw error;}
  }
}

function setup(t) {
  const db = new LocalD1(); t.after(() => db.sql.close()); let sequence = 0, timestamp = 1800000000000;
  const handlers = [createGameHandler({db, data: DATA, now: () => timestamp}), createGameHandler({db, data: DATA, now: () => timestamp})];
  const room = () => {
    const id = `synthetic-room-${++sequence}`;
    db.sql.prepare('INSERT INTO rooms (id,code,name,teacher_pin_hash,teacher_pin_salt,created_at) VALUES (?,?,?,?,?,?)').run(id, `ROOM${sequence}`, '가상 교실', 'synthetic-hash', 'synthetic-salt', 1);
    return id;
  };
  const session = async (roomId, playerId = null, expiresAt = timestamp + 10000000) => {
    const token = crypto.randomUUID().replaceAll('-', '').padEnd(64, 'a');
    const hash = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))).toString('hex');
    db.sql.prepare('INSERT INTO sessions VALUES (?,?,?,?,?,?)').run(hash, roomId, playerId, playerId ? 'student' : 'teacher', timestamp, expiresAt);
    return token;
  };
  const pupil = async roomId => {
    const id = (++sequence).toString(16).padStart(32, '0');
    const nation = E.createNation({nickname:`가상학생${sequence}`,nationName:`가상나라${sequence}`,startEra:0},DATA);
    db.sql.prepare(`INSERT INTO players (id,room_id,nickname,nickname_key,nation_name,pin_hash,pin_salt,nation_json,created_at,updated_at) VALUES (?,?,?,?,?,'synthetic-hash','synthetic-salt',?,1,1)`).run(id,roomId,nation.nickname,id,nation.nationName,JSON.stringify(nation));
    return {id,roomId,token:await session(roomId,id)};
  };
  const call = async (path, payload, token, instance = 0, extraHeaders = {}) => {
    const response = await handlers[instance](new Request(`https://synthetic.invalid/api/game/${path}`,{method:payload===undefined?'GET':'POST',headers:{...(token?{authorization:`Bearer ${token}`} : {}),...(payload===undefined?{}:{'content-type':'application/json'}),...extraHeaders},...(payload===undefined?{}:{body:JSON.stringify(payload)})}));
    return {status:response.status, data:await response.json(), headers:response.headers};
  };
  const beat = (pupil, payload = {}, instance = 0) => call('presence/heartbeat',payload,pupil.token,instance);
  const list = token => call('presence',undefined,token);
  const stored = pupil => db.sql.prepare('SELECT * FROM players WHERE id=?').get(pupil.id);
  return {db,room,session,pupil,call,beat,list,stored,now:()=>timestamp,advance:ms=>{timestamp+=ms;}};
}
function ok(result) {assert.equal(result.status,200,JSON.stringify(result.data));return result.data.presence;}

test('teacher sees only own classroom students, including never-connected and recently connected pupils',async t=>{
  const f=setup(t),room=f.room(),otherRoom=f.room(),teacher=await f.session(room),otherTeacher=await f.session(otherRoom);
  const first=await f.pupil(room),second=await f.pupil(room),outsider=await f.pupil(otherRoom);
  ok(await f.beat(first));ok(await f.beat(outsider));
  const presence=ok(await f.list(teacher));
  assert.equal(presence.serverNow,f.now());assert.equal(presence.onlineWindowMs,90000);assert.equal(presence.heartbeatIntervalMs,30000);
  assert.deepEqual(presence.students,[{playerId:first.id,lastSeenAt:f.now(),online:true},{playerId:second.id,lastSeenAt:null,online:false}]);
  assert.deepEqual(ok(await f.list(otherTeacher)).students,[{playerId:outsider.id,lastSeenAt:f.now(),online:true}]);
  // Untrusted query parameters never change the teacher's classroom scope.
  assert.deepEqual(ok(await f.call(`presence?roomId=${otherRoom}`,undefined,teacher)).students,presence.students);
});

test('presence endpoints enforce authentication, teacher-only roster, student-only heartbeat and same-origin',async t=>{
  const f=setup(t),room=f.room(),teacher=await f.session(room),student=await f.pupil(room);
  for(const path of ['presence','presence/heartbeat'])assert.equal((await f.call(path,path.includes('/')?{}:undefined)).status,401);
  assert.equal((await f.list(student.token)).data.code,'TEACHER_REQUIRED');
  assert.equal((await f.call('presence/heartbeat',{},teacher)).data.code,'STUDENT_REQUIRED');
  assert.equal((await f.call('presence/heartbeat',{},student.token,0,{origin:'https://different.invalid'})).data.code,'ORIGIN_REJECTED');
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM student_presence').get().n,0);
});

test('heartbeats use server timestamps and authenticated identity, ignoring forged pupil/room/online fields',async t=>{
  const f=setup(t),room=f.room(),first=await f.pupil(room),second=await f.pupil(room),teacher=await f.session(room);
  const result=await f.beat(first,{playerId:second.id,roomId:'forged',lastSeenAt:f.now()+999999999,online:false,cycle:999});
  assert.equal(ok(result).lastSeenAt,f.now());
  assert.deepEqual(ok(await f.list(teacher)).students,[{playerId:first.id,lastSeenAt:f.now(),online:true},{playerId:second.id,lastSeenAt:null,online:false}]);
  assert.equal(result.headers.get('cache-control'),'no-store');
});

test('atomic database throttling spans simultaneous requests, different sessions and worker instances',async t=>{
  const f=setup(t),student=await f.pupil(f.room());
  const secondSession={...student,token:await f.session(student.roomId,student.id)};
  const results=await Promise.all([f.beat(student),f.beat(student,{},1),f.beat(secondSession,{},1)]);results.forEach(ok);
  assert.equal(f.db.presenceWrites,1);
  f.advance(STUDENT_HEARTBEAT_INTERVAL_MS-1);assert.equal(ok(await f.beat(student)).lastSeenAt,f.now()-STUDENT_HEARTBEAT_INTERVAL_MS+1);assert.equal(f.db.presenceWrites,1);
  f.advance(1);assert.equal(ok(await f.beat(secondSession,{},1)).lastSeenAt,f.now());assert.equal(f.db.presenceWrites,2);
});

test('recent means online for90seconds and stale rows go offline without writes or cleanup jobs',async t=>{
  const f=setup(t),room=f.room(),student=await f.pupil(room),teacher=await f.session(room);
  const seen=ok(await f.beat(student)).lastSeenAt;
  f.advance(STUDENT_ONLINE_WINDOW_MS);assert.equal(ok(await f.list(teacher)).students[0].online,true);
  f.advance(1);assert.deepEqual(ok(await f.list(teacher)).students[0],{playerId:student.id,lastSeenAt:seen,online:false});assert.equal(f.db.presenceWrites,1);
  ok(await f.beat(student));assert.equal(ok(await f.list(teacher)).students[0].online,true);
});

test('game reads never count as presence and heartbeats never alter nation_json, revisions, learning or atlas',async t=>{
  const f=setup(t),room=f.room(),student=await f.pupil(room),teacher=await f.session(room),before=f.stored(student);
  assert.equal((await f.call('me',undefined,student.token)).status,200);
  assert.equal(ok(await f.list(teacher)).students[0].lastSeenAt,null);
  const tables=['class_atlas_maps','class_atlas_slots','challenges','nation_histories','resource_gifts','trade_offers','social_requests'];
  const counts=()=>tables.map(table=>f.db.sql.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n);
  const oldCounts=counts();ok(await f.beat(student));f.advance(30000);ok(await f.beat(student));
  assert.deepEqual(f.stored(student),before);assert.deepEqual(counts(),oldCounts);
});

test('paused play and closed joining retain heartbeat visibility but still block game access',async t=>{
  const f=setup(t),room=f.room(),student=await f.pupil(room),teacher=await f.session(room);
  f.db.sql.prepare('UPDATE rooms SET play_enabled=0,is_open=0 WHERE id=?').run(room);
  ok(await f.beat(student));assert.equal(ok(await f.list(teacher)).students[0].online,true);
  assert.equal((await f.call('me',undefined,student.token)).data.code,'PLAY_PAUSED');
  assert.equal((await f.call('action',{type:'rename',nationName:'불가'},student.token)).data.code,'PLAY_PAUSED');
  assert.equal((await f.list(student.token)).data.code,'TEACHER_REQUIRED');
});

test('post-rebirth heartbeats require no current cycle and do not reset or touch the new nation',async t=>{
  const f=setup(t),student=await f.pupil(f.room()),row=f.stored(student),nation=JSON.parse(row.nation_json);
  nation.era=7;const basic=DATA.questions.filter(q=>q.learningTrack!=='playful');
  nation.mastered=[...basic.filter(q=>q.era!==7).slice(0,126),...basic.filter(q=>q.era===7&&(q.learningTrack||'basic')==='basic').slice(0,18)].map(q=>q.id);
  nation.attempts=Object.fromEntries(nation.mastered.map(id=>[id,{count:1,correct:1,wrong:0}]));
  assert.equal(E.rebirth(nation,{tradition:'architect',nationName:'환생의나라',expectedCycle:0},DATA).ok,true);
  f.db.sql.prepare('UPDATE players SET nation_json=? WHERE id=?').run(JSON.stringify(nation),student.id);
  const before=f.stored(student);ok(await f.beat(student));ok(await f.beat(student,{cycle:0}));
  assert.deepEqual(f.stored(student),before);assert.equal((await f.call('action',{type:'rename',nationName:'옛창'},student.token)).data.code,'CYCLE_CHANGED');
});

test('expired or revoked sessions cannot heartbeat or keep a pupil online',async t=>{
  const f=setup(t),room=f.room(),student=await f.pupil(room),teacher=await f.session(room);
  ok(await f.beat(student));
  f.db.sql.prepare("UPDATE sessions SET expires_at=? WHERE player_id=?").run(f.now(),student.id);
  assert.equal((await f.beat(student)).data.code,'SESSION_EXPIRED');assert.equal(ok(await f.list(teacher)).students[0].online,false);
  student.token=await f.session(room,student.id);ok(await f.beat(student));assert.equal(ok(await f.list(teacher)).students[0].online,true);
  f.db.sql.prepare('DELETE FROM sessions WHERE player_id=?').run(student.id);
  assert.equal((await f.beat(student)).status,401);assert.equal(ok(await f.list(teacher)).students[0].online,false);
});

test('session revocation racing a heartbeat prevents its write and response',async t=>{
  const f=setup(t),student=await f.pupil(f.room());
  f.db.beforeRun=()=>f.db.sql.prepare('DELETE FROM sessions WHERE player_id=?').run(student.id);
  assert.equal((await f.beat(student)).data.code,'SESSION_EXPIRED');
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM student_presence').get().n,0);
});

test('roster responses expose only id/time/online; no authentication, nation, answer or device fields',async t=>{
  const f=setup(t),room=f.room(),student=await f.pupil(room),teacher=await f.session(room);ok(await f.beat(student));
  const result=await f.list(teacher),row=ok(result).students[0];
  assert.deepEqual(Object.keys(row).sort(),['lastSeenAt','online','playerId']);
  const json=JSON.stringify(result.data);for(const secret of ['token','pin','salt','nation_json','attempts','userAgent','ipAddress'])assert.equal(json.includes(secret),false,secret);
  assert.equal(result.headers.get('cache-control'),'no-store');
});

test('student and room deletion cascade presence while preserving integrity',async t=>{
  const f=setup(t),room=f.room(),first=await f.pupil(room),second=await f.pupil(room);ok(await f.beat(first));ok(await f.beat(second));
  f.db.sql.prepare('DELETE FROM players WHERE id=?').run(first.id);assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM student_presence').get().n,1);
  f.db.sql.prepare('DELETE FROM rooms WHERE id=?').run(room);assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM student_presence').get().n,0);
  assert.equal(f.db.sql.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.deepEqual(f.db.sql.prepare('PRAGMA foreign_key_check').all(),[]);
});

test('append-only migration preserves all old tables, saved bytes and snapshot definitions',t=>{
  const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());sql.exec('PRAGMA foreign_keys=ON');
  const directory=fileURLToPath(new URL('../drizzle/',import.meta.url));
  for(const name of readdirSync(directory).filter(name=>name.endsWith('.sql')&&!name.startsWith('0007_')).sort())sql.exec(readFileSync(`${directory}/${name}`,'utf8'));
  sql.prepare("INSERT INTO rooms (id,code,name,teacher_pin_hash,teacher_pin_salt,created_at) VALUES ('synthetic','SYNTH1','가상교실','hash','salt',1)").run();
  const saved=JSON.stringify(E.createNation({nickname:'가상학생',nationName:'보존나라',startEra:0},DATA));
  sql.prepare("INSERT INTO players (id,room_id,nickname,nickname_key,nation_name,pin_hash,pin_salt,nation_json,created_at,updated_at) VALUES ('student','synthetic','가상학생','student','보존나라','hash','salt',?,1,1)").run(saved);
  const oldTables=sql.prepare("SELECT name,sql FROM sqlite_master WHERE type='table' ORDER BY name").all();
  const oldRows=new Map(oldTables.map(({name})=>[name,JSON.stringify(sql.prepare(`SELECT * FROM ${name}`).all())]));
  sql.exec(readFileSync(`${directory}/0007_student_presence.sql`,'utf8'));
  for(const table of oldTables){assert.deepEqual(sql.prepare('SELECT name,sql FROM sqlite_master WHERE name=?').get(table.name),table);assert.equal(JSON.stringify(sql.prepare(`SELECT * FROM ${table.name}`).all()),oldRows.get(table.name));}
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM student_presence').get().n,0);
  assert.equal(sql.prepare('SELECT nation_json FROM players').get().nation_json,saved);
  const before=JSON.parse(readFileSync(`${directory}/meta/0006_snapshot.json`,'utf8')),after=JSON.parse(readFileSync(`${directory}/meta/0007_snapshot.json`,'utf8'));
  assert.equal(after.prevId,before.id);for(const [name,definition] of Object.entries(before.tables))assert.deepEqual(after.tables[name],definition);
  assert.deepEqual(Object.keys(after.tables).filter(name=>!(name in before.tables)),['student_presence']);
});

test('online predicate rejects absent, future, malformed or unauthenticated timestamps',()=>{
  const time=1800000000000;assert.equal(isStudentOnline(time,time,true),true);
  for(const seen of [null,undefined,'1800000000000',NaN,Infinity,-1,time+1,time-90001])assert.equal(isStudentOnline(seen,time,true),false);
  assert.equal(isStudentOnline(time,time,false),false);
});
