import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createGameHandler} from '../lib/game-server.mjs';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';

// Isolated SQLite only. Every test applies the actual append-only migrations;
// no network, deployment credentials or copied pupil data are involved.
class TestD1 {
  constructor() {
    this.sql = new DatabaseSync(':memory:');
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
        if (owner.beforeRun) {const hook = owner.beforeRun; owner.beforeRun = null; await hook(this);}
        const result = owner.sql.prepare(sql).run(...this.args); return {success: true, meta: {changes: Number(result.changes)}};
      }
    };
  }
  async batch(statements) {
    if (this.beforeBatch) {const hook = this.beforeBatch; this.beforeBatch = null; await hook(statements);}
    this.sql.exec('BEGIN IMMEDIATE');
    try {
      const result = statements.map(statement => ({success: true, meta: {changes: Number(this.sql.prepare(statement.sql).run(...statement.args).changes)}}));
      this.sql.exec('COMMIT'); return result;
    } catch (error) {this.sql.exec('ROLLBACK'); this.lastError = error; throw error;}
  }
}

function setup(t) {
  const db = new TestD1(); t.after(() => db.sql.close());
  let sequence = 0;
  const handle = createGameHandler({db, data: DATA, now: () => 1800000000000});
  const room = () => {
    const id = `test-room-${++sequence}`;
    db.sql.prepare('INSERT INTO rooms (id,code,name,teacher_pin_hash,teacher_pin_salt,created_at) VALUES (?,?,?,?,?,?)').run(id, `ROOM${sequence}`, '가상 학급', 'synthetic-hash', 'synthetic-salt', 1);
    return id;
  };
  const token = async (roomId, playerId = null) => {
    const raw = crypto.randomUUID().replaceAll('-', '').padEnd(64, 'a');
    const hash = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))).toString('hex');
    db.sql.prepare('INSERT INTO sessions VALUES (?,?,?,?,?,?)').run(hash, roomId, playerId, playerId ? 'student' : 'teacher', 1, 1900000000000);
    return raw;
  };
  const player = async (roomId, mature = true) => {
    const id = (++sequence).toString(16).padStart(32, '0');
    const nation = E.createNation({nickname: `가상학생${sequence}`, nationName: `가상나라${sequence}`, startEra: mature ? 7 : 0}, DATA);
    if (mature) {
      const basic = DATA.questions.filter(question => question.learningTrack !== 'playful');
      nation.mastered = [...basic.filter(question => question.era !== 7).slice(0, 126), ...basic.filter(question => question.era === 7 && (question.learningTrack || 'basic') === 'basic').slice(0, 18)].map(question => question.id);
      nation.attempts = Object.fromEntries(nation.mastered.map(id => [id, {count: 1, correct: 1, wrong: 0}]));
      nation.landLevel = 3; nation.xp = 2880;
      for (const key of Object.keys(nation.resources)) nation.resources[key] = 1000;
    }
    assert.equal(E.validateNation(nation, DATA).ok, true);
    db.sql.prepare(`INSERT INTO players (id,room_id,nickname,nickname_key,nation_name,pin_hash,pin_salt,nation_json,created_at,updated_at) VALUES (?,?,?,?,?,'synthetic-hash','synthetic-salt',?,1,1)`)
      .run(id, roomId, nation.nickname, id, nation.nationName, JSON.stringify(nation));
    return {id, token: await token(roomId, id), roomId};
  };
  const call = async (path, payload, auth) => {
    const response = await handle(new Request(`https://local-test.invalid/api/game/${path}`, {method: payload === undefined ? 'GET' : 'POST',
      headers: {...(auth ? {authorization: `Bearer ${auth}`} : {}), ...(payload === undefined ? {} : {'content-type': 'application/json'})},
      ...(payload === undefined ? {} : {body: JSON.stringify(payload)})}));
    return {status: response.status, data: await response.json()};
  };
  const stored = pupil => db.sql.prepare('SELECT * FROM players WHERE id=?').get(pupil.id);
  const state = pupil => JSON.parse(stored(pupil).nation_json);
  const request = overrides => ({requestId: crypto.randomUUID(), expectedCycle: 0, cycle: 0, tradition: 'architect', nationName: '새로운나라', keepFace: false, confirmation: '환생', ...overrides});
  const rebirth = (pupil, payload = request()) => call('rebirth', payload, pupil.token);
  const count = table => Number(db.sql.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count);
  return {db, room, player, token, call, state, stored, request, rebirth, count};
}
function success(response, f) {assert.equal(response.status, 200, `${JSON.stringify(response.data)} ${f.db.lastError?.message || ''}`); return response.data;}
async function question(f, pupil, cycle = 0, questionId = DATA.questions[0].id) {return success(await f.call('question', {questionId, cycle}, pupil.token), f);}
const socialRequest = payload => ({requestId: crypto.randomUUID(), cycle: 0, ...payload});

test('rebirth atomically archives a life and resets only the nation; accounts, sessions, atlas and social history remain', async t => {
  const f = setup(t), room = f.room(), pupil = await f.player(room), friend = await f.player(room);
  success(await f.call('board', undefined, pupil.token), f);
  const sent = success(await f.call('gift/send', socialRequest({toPlayerId: friend.id, resource: 'wood', amount: 10}), pupil.token), f);
  success(await f.call('gift/claim', socialRequest({giftId: sent.result.id}), friend.token), f);
  const oldQuestion = await question(f, pupil);
  success(await f.call('answer', {challengeId: oldQuestion.challengeId, choice: DATA.questions[0].answer, cycle: 0}, pupil.token), f);
  const unused = await question(f, pupil, 0, DATA.questions[1].id);
  const before = f.stored(pupil), nation = f.state(pupil);
  const slots = f.db.sql.prepare('SELECT * FROM class_atlas_slots ORDER BY player_id').all();
  const sessions = f.db.sql.prepare('SELECT * FROM sessions ORDER BY token_hash').all();
  const gifts = f.db.sql.prepare('SELECT * FROM resource_gifts').all();
  const requests = f.db.sql.prepare('SELECT * FROM social_requests ORDER BY id').all();
  const result = success(await f.rebirth(pupil), f);
  assert.equal(result.nation.rebirth.cycle, 1); assert.equal(result.nation.era, 0); assert.equal(result.nation.landLevel, 0);
  assert.deepEqual(result.nation.mastered, []); assert.deepEqual(result.nation.attempts, {}); assert.equal(result.nation.buildings.length, 2);
  const starter = E.createNation({nickname: nation.nickname, nationName: '새로운나라', startEra: 0}, DATA);
  assert.deepEqual(result.nation.treasures, starter.treasures); assert.deepEqual(result.nation.characters, starter.characters); assert.deepEqual(result.nation.cosmetics.owned, starter.cosmetics.owned);
  assert.equal(f.stored(pupil).nation_name, '새로운나라');
  for (const key of ['id','room_id','nickname','nickname_key','pin_hash','pin_salt','created_at']) assert.equal(f.stored(pupil)[key], before[key]);
  assert.deepEqual(f.db.sql.prepare('SELECT * FROM class_atlas_slots ORDER BY player_id').all(), slots);
  assert.deepEqual(f.db.sql.prepare('SELECT * FROM sessions ORDER BY token_hash').all(), sessions);
  assert.deepEqual(f.db.sql.prepare('SELECT * FROM resource_gifts').all(), gifts);
  assert.deepEqual(f.db.sql.prepare('SELECT * FROM social_requests ORDER BY id').all(), requests);
  assert.equal(f.db.sql.prepare('SELECT used_at FROM challenges WHERE id=?').get(oldQuestion.challengeId).used_at, 1800000000000);
  assert.equal(f.db.sql.prepare('SELECT id FROM challenges WHERE id=?').get(unused.challengeId), undefined);
  const history = success(await f.call(`history/${result.result.archiveId}`, undefined, pupil.token), f).history.record;
  assert.equal(history.cycle, 0); assert.equal(history.summary.masteredCount, nation.mastered.length);
  assert.deepEqual(history.snapshot.buildings, nation.buildings.map(({uid,id,x,y,level}) => ({uid,id,x,y,level})));
  assert.equal(history.snapshot.resources, undefined); assert.equal(history.snapshot.attempts, undefined);
  assert.equal(f.db.sql.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  assert.deepEqual(f.db.sql.prepare('PRAGMA foreign_key_check').all(), []);
});

test('duplicate and simultaneous identical requests create exactly one immutable archive', async t => {
  const f = setup(t), pupil = await f.player(f.room()), payload = f.request();
  const results = await Promise.all([f.rebirth(pupil, payload), f.rebirth(pupil, payload)]);
  results.forEach(result => success(result, f)); assert.equal(f.count('nation_histories'), 1);
  assert.equal(results.filter(result => result.data.result.replayed).length, 1);
  const record = f.stored(pupil);
  const retry = success(await f.rebirth(pupil, payload), f);
  assert.equal(retry.result.replayed, true); assert.equal(f.stored(pupil).nation_json, record.nation_json); assert.equal(f.stored(pupil).version, record.version);
  assert.throws(() => f.db.sql.prepare('UPDATE nation_histories SET record_json=?').run('{}'), /immutable/);
  const conflict = await f.rebirth(pupil, {...payload, tradition: 'collector'});
  assert.equal(conflict.status, 409); assert.equal(conflict.data.code, 'REQUEST_REUSED');
});

test('two distinct simultaneous rebirths cannot reset the same life twice', async t => {
  const f = setup(t), pupil = await f.player(f.room());
  const results = await Promise.all([f.rebirth(pupil), f.rebirth(pupil)]);
  assert.deepEqual(results.map(result => result.status).sort(), [200,409]);
  assert.equal(results.find(result => result.status === 409).data.code, 'CYCLE_CHANGED');
  assert.equal(f.count('nation_histories'), 1); assert.equal(f.state(pupil).rebirth.cycle, 1);
});

test('a retry with an omitted nation name remains idempotent after the new nation is renamed',async t=>{
  const f=setup(t),pupil=await f.player(f.room()),payload=f.request();delete payload.nationName;
  success(await f.rebirth(pupil,payload),f);
  success(await f.call('action',{type:'rename',nationName:'다시바꾼나라',cycle:1},pupil.token),f);
  const before=f.stored(pupil);const result=success(await f.rebirth(pupil,payload),f);
  assert.equal(result.result.replayed,true);assert.equal(result.nation.nationName,'다시바꾼나라');assert.deepEqual(f.stored(pupil),before);assert.equal(f.count('nation_histories'),1);
});

test('confirmation, cycle, choice and progression requirements reject without changing any save', async t => {
  const f = setup(t), pupil = await f.player(f.room()), original = f.stored(pupil).nation_json;
  for (const extra of [{confirmation:''}, {expectedCycle:-1}, {expectedCycle:1}, {tradition:'unknown'}, {keepFace:'true'}, {requestId:'bad'}, {nationName:'<script>'}]) {
    const result = await f.rebirth(pupil, f.request(extra)); assert.ok(result.status >= 400); assert.equal(f.stored(pupil).nation_json, original);
  }
  const beginner = await f.player(pupil.roomId, false);
  assert.equal((await f.rebirth(beginner)).data.code, 'REBIRTH_LOCKED'); assert.equal(f.count('nation_histories'), 0);
});

test('old or missing cycles are rejected on every student mutation after rebirth', async t => {
  const f = setup(t), pupil = await f.player(f.room()); success(await f.rebirth(pupil), f);
  const original = f.stored(pupil).nation_json;
  const mutations = [['question', {era:0}], ['answer', {challengeId:'a'.repeat(64),choice:0}], ['action', {type:'move',uid:'b1',x:1,y:1}], ['react',{playerId:pupil.id,kind:'beautiful'}], ['gift/send',{requestId:crypto.randomUUID(),toPlayerId:pupil.id,resource:'wood',amount:10}], ['gift/claim',{giftId:'x',requestId:crypto.randomUUID()}], ['gift/cancel',{giftId:'x',requestId:crypto.randomUUID()}], ['trade/create',{requestId:crypto.randomUUID()}], ['trade/accept',{requestId:crypto.randomUUID(),tradeId:'x'}], ['trade/claim',{requestId:crypto.randomUUID(),tradeId:'x'}], ['trade/cancel',{requestId:crypto.randomUUID(),tradeId:'x'}]];
  for (const [path, payload] of mutations) for (const extra of [{},{cycle:0},{cycle:'1'}]) {
    const result = await f.call(path, {...payload,...extra}, pupil.token); assert.equal(result.data.code, 'CYCLE_CHANGED', path);
  }
  assert.equal(f.stored(pupil).nation_json, original);
  success(await f.call('action',{type:'move',uid:'b1',x:1,y:1,cycle:1},pupil.token),f);
});

test('a new life may earn the first-answer reward again; retries within that life cannot duplicate it', async t => {
  const f = setup(t), pupil = await f.player(f.room()); success(await f.rebirth(pupil),f);
  const challenge = await question(f,pupil,1), before=f.state(pupil).resources.wood;
  const answer={challengeId:challenge.challengeId,choice:DATA.questions[0].answer,cycle:1};
  const first=success(await f.call('answer',answer,pupil.token),f);
  assert.ok(first.nation.resources.wood>before); assert.equal(first.nation.attempts[DATA.questions[0].id].count,1);
  const saved=f.stored(pupil).nation_json;
  assert.equal((await f.call('answer',answer,pupil.token)).data.code,'CHALLENGE_USED'); assert.equal(f.stored(pupil).nation_json,saved);
});

test('pending incoming/outgoing gifts block rebirth until claim or cancellation',async t=>{
  const f=setup(t),room=f.room(),sender=await f.player(room),receiver=await f.player(room);
  const gift=success(await f.call('gift/send',socialRequest({toPlayerId:receiver.id,resource:'wood',amount:10}),sender.token),f);
  for(const pupil of [sender,receiver]){
    const status=success(await f.call('rebirth',undefined,pupil.token),f).rebirth;
    assert.equal(status.pending.gifts,1);assert.equal(status.eligible,false);assert.equal(status.canRebirth,false);
    assert.equal((await f.rebirth(pupil)).data.code,'REBIRTH_ESCROW_PENDING');
  }
  success(await f.call('gift/claim',socialRequest({giftId:gift.result.id}),receiver.token),f);
  success(await f.rebirth(receiver),f);success(await f.rebirth(sender),f);
});

test('open and accepted seller escrow blocks rebirth, while an already-paid buyer may rebirth',async t=>{
  const f=setup(t),room=f.room(),seller=await f.player(room),buyer=await f.player(room);
  const trade=success(await f.call('trade/create',socialRequest({giveResource:'wood',giveAmount:10,wantResource:'grain',wantAmount:10}),seller.token),f);
  assert.equal((await f.rebirth(seller)).data.code,'REBIRTH_ESCROW_PENDING');
  success(await f.call('trade/accept',socialRequest({tradeId:trade.result.id}),buyer.token),f);
  assert.equal((await f.rebirth(seller)).data.code,'REBIRTH_ESCROW_PENDING');
  success(await f.rebirth(buyer),f);
  success(await f.call('trade/claim',socialRequest({tradeId:trade.result.id}),seller.token),f);
  success(await f.rebirth(seller),f);assert.equal(f.db.sql.prepare('SELECT status FROM trade_offers').get().status,'claimed');
});

test('an answer paused before commit cannot mutate or consume a new life after rebirth',async t=>{
  const f=setup(t),pupil=await f.player(f.room()),challenge=await question(f,pupil);
  let reborn;
  f.db.beforeBatch=async()=>{reborn=success(await f.rebirth(pupil),f);};
  const result=await f.call('answer',{challengeId:challenge.challengeId,choice:DATA.questions[0].answer,cycle:0},pupil.token);
  assert.equal(result.data.code,'CYCLE_CHANGED');assert.deepEqual(f.state(pupil),reborn.nation);assert.equal(f.count('challenges'),0);
});

test('an answer that commits first makes the stale rebirth lose CAS and preserves the answer',async t=>{
  const f=setup(t),pupil=await f.player(f.room()),challenge=await question(f,pupil);
  f.db.beforeBatch=async()=>{success(await f.call('answer',{challengeId:challenge.challengeId,choice:DATA.questions[0].answer,cycle:0},pupil.token),f);};
  const result=await f.rebirth(pupil);assert.equal(result.data.code,'STATE_CHANGED');assert.equal(f.count('nation_histories'),0);
  assert.equal(f.state(pupil).attempts[DATA.questions[0].id].count,2);assert.equal(f.state(pupil).rebirth,undefined);
});

test('incoming gift winning the race blocks reset even though recipient revision did not change',async t=>{
  const f=setup(t),room=f.room(),sender=await f.player(room),receiver=await f.player(room),before=f.stored(receiver).nation_json;
  f.db.beforeBatch=async()=>{success(await f.call('gift/send',socialRequest({toPlayerId:receiver.id,resource:'wood',amount:10}),sender.token),f);};
  assert.equal((await f.rebirth(receiver)).data.code,'REBIRTH_ESCROW_PENDING');
  assert.equal(f.stored(receiver).nation_json,before);assert.equal(f.count('nation_histories'),0);assert.equal(f.count('resource_gifts'),1);
});

test('receiver rebirth winning the race prevents an old-era gift and preserves sender balance',async t=>{
  const f=setup(t),room=f.room(),sender=await f.player(room),receiver=await f.player(room),before=f.stored(sender).nation_json;
  f.db.beforeBatch=async()=>{success(await f.rebirth(receiver),f);};
  const result=await f.call('gift/send',socialRequest({toPlayerId:receiver.id,resource:'energy',amount:10}),sender.token);
  assert.equal(result.data.code,'STATE_CHANGED');assert.equal(f.stored(sender).nation_json,before);assert.equal(f.count('resource_gifts'),0);
});

test('question issuance racing rebirth cannot leave a previous-life unused challenge',async t=>{
  const f=setup(t),pupil=await f.player(f.room());
  f.db.beforeRun=async()=>{success(await f.rebirth(pupil),f);};
  const result=await f.call('question',{questionId:DATA.questions[0].id,cycle:0},pupil.token);
  assert.equal(result.data.code,'CYCLE_CHANGED');assert.equal(f.count('challenges'),0);
});

test('teacher pause before reset commit preserves old nation and produces no archive',async t=>{
  const f=setup(t),room=f.room(),pupil=await f.player(room),teacher=await f.token(room),before=f.stored(pupil).nation_json;
  f.db.beforeBatch=async()=>{success(await f.call('teacher',{action:'setPlayEnabled',playEnabled:false},teacher),f);};
  const result=await f.rebirth(pupil);assert.equal(result.data.code,'PLAY_PAUSED');assert.equal(f.stored(pupil).nation_json,before);assert.equal(f.count('nation_histories'),0);
});

test('archive insertion failure rolls back reset and unused-challenge deletion together',async t=>{
  const f=setup(t),pupil=await f.player(f.room()),challenge=await question(f,pupil),before=f.stored(pupil);
  f.db.sql.exec("CREATE TRIGGER test_rebirth_failure BEFORE INSERT ON nation_histories BEGIN SELECT RAISE(ABORT,'synthetic failure'); END");
  const result=await f.rebirth(pupil);assert.equal(result.status,500);assert.deepEqual(f.stored(pupil),before);assert.equal(f.count('nation_histories'),0);
  assert.equal(f.db.sql.prepare('SELECT id FROM challenges WHERE id=?').get(challenge.challengeId).id,challenge.challengeId);
});

test('history is visible only to authenticated classmates/teacher, with bounded paging and no private state',async t=>{
  const f=setup(t),room=f.room(),pupil=await f.player(room),friend=await f.player(room),other=await f.player(f.room()),teacher=await f.token(room);
  const result=success(await f.rebirth(pupil),f),id=result.result.archiveId;
  assert.equal((await f.call(`history/${id}`)).status,401);
  for(const token of [pupil.token,friend.token,teacher])success(await f.call(`history/${id}`,undefined,token),f);
  assert.equal((await f.call(`history/${id}`,undefined,other.token)).status,404);
  assert.equal((await f.call(`histories?playerId=${pupil.id}`,undefined,other.token)).status,404);
  const list=success(await f.call(`histories?playerId=${pupil.id}&limit=100&offset=0`,undefined,friend.token),f);
  assert.equal(list.pagination.limit,50);assert.equal(list.pagination.total,1);assert.equal(list.histories.length,1);assert.equal(list.histories[0].snapshot,undefined);
  assert.equal((await f.call('histories?offset=-1',undefined,pupil.token)).status,400);
  const detail=success(await f.call(`history/${id}`,undefined,friend.token),f).history;
  for(const key of ['resources','attempts','mastered','pin_hash','pin_salt','photoFace','scenarioProgress'])assert.equal(detail.record.snapshot[key],undefined);
  assert.equal(detail.request_id,undefined);assert.equal(detail.payload_hash,undefined);
});

test('teacher student deletion cascades history while reserved atlas location remains',async t=>{
  const f=setup(t),room=f.room(),pupil=await f.player(room),teacher=await f.token(room);
  success(await f.call('board',undefined,pupil.token),f);success(await f.rebirth(pupil),f);
  const slot=f.db.sql.prepare('SELECT * FROM class_atlas_slots WHERE player_id=?').get(pupil.id);
  success(await f.call('teacher',{action:'deleteMember',playerId:pupil.id},teacher),f);
  assert.equal(f.count('nation_histories'),0);assert.deepEqual(f.db.sql.prepare('SELECT * FROM class_atlas_slots WHERE player_id=?').get(pupil.id),slot);
});

test('additive rebirth migration preserves all pre-existing tables and saved nation bytes',t=>{
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());db.exec('PRAGMA foreign_keys=ON');
  const directory=fileURLToPath(new URL('../drizzle/',import.meta.url));
  for(const file of readdirSync(directory).filter(file=>file.endsWith('.sql')&&!file.startsWith('0006_')).sort())db.exec(readFileSync(`${directory}/${file}`,'utf8'));
  db.prepare("INSERT INTO rooms(id,code,name,teacher_pin_hash,teacher_pin_salt,created_at) VALUES('legacy-room','LEGACY','가상교실','hash','salt',1)").run();
  const nation=JSON.stringify(E.createNation({nickname:'가상학생',nationName:'기존나라'},DATA));
  db.prepare("INSERT INTO players(id,room_id,nickname,nickname_key,nation_name,pin_hash,pin_salt,nation_json,created_at,updated_at) VALUES('legacy-player','legacy-room','가상학생','가상학생','기존나라','hash','salt',?,1,1)").run(nation);
  const tables=db.prepare("SELECT name,sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
  const before=tables.map(table=>({schema:table,rows:db.prepare(`SELECT * FROM ${table.name}`).all()}));
  db.exec(readFileSync(`${directory}/0006_rebirth_archives.sql`,'utf8'));
  for(const saved of before){assert.equal(db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name=?").get(saved.schema.name).sql,saved.schema.sql);assert.deepEqual(db.prepare(`SELECT * FROM ${saved.schema.name}`).all(),saved.rows);}
  assert.equal(db.prepare("SELECT nation_json FROM players WHERE id='legacy-player'").get().nation_json,nation);
  assert.equal(db.prepare("SELECT COUNT(*) AS total FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").get().total,tables.length+1);
  const snapshot=JSON.parse(readFileSync(`${directory}/meta/0006_snapshot.json`,'utf8'));
  assert.deepEqual(Object.keys(snapshot.tables.nation_histories.columns).sort(),['id','room_id','player_id','cycle','request_id','payload_hash','record_json','created_at'].sort());
});

test('an optional face may survive locally in the new nation but never enters the archive; client snapshots are ignored',async t=>{
  const f=setup(t),pupil=await f.player(f.room()),old=f.state(pupil);
  const face={version:1,width:64,height:64,palette:['#a77455','#ecc39a'],pixels:Buffer.from(Array.from({length:4096},(_,i)=>i%2)).toString('base64')};
  old.avatar.photoFace=face;assert.equal(E.validateNation(old,DATA).ok,true);
  f.db.sql.prepare('UPDATE players SET nation_json=? WHERE id=?').run(JSON.stringify(old),pupil.id);
  const result=success(await f.rebirth(pupil,f.request({keepFace:true,archive:{nationName:'위조된나라',snapshot:{resources:{wood:999999}}},record:{nationName:'위조'}})),f);
  assert.deepEqual(result.nation.avatar.photoFace,face);
  const detail=success(await f.call(`history/${result.result.archiveId}`,undefined,pupil.token),f).history.record;
  assert.equal(detail.nationName,old.nationName);assert.equal(detail.snapshot.avatar.photoFace,undefined);
  assert.equal(JSON.stringify(detail).includes(face.pixels),false);assert.equal(JSON.stringify(detail).includes('photoFace'),false);
  assert.equal(JSON.stringify(detail).includes('위조'),false);assert.equal(JSON.stringify(detail).includes(pupil.token),false);
});

test('old building UIDs cannot move the freshly created starter buildings when a reset wins the race',async t=>{
  const f=setup(t),pupil=await f.player(f.room());let reborn;
  f.db.beforeRun=async()=>{reborn=success(await f.rebirth(pupil),f);};
  const result=await f.call('action',{type:'move',uid:'b1',x:1,y:1,cycle:0},pupil.token);
  assert.equal(result.data.code,'CYCLE_CHANGED');assert.deepEqual(f.state(pupil),reborn.nation);
});

test('old-tab reactions cannot be written after a concurrent reset',async t=>{
  const f=setup(t),room=f.room(),pupil=await f.player(room),friend=await f.player(room);
  f.db.beforeRun=async()=>{success(await f.rebirth(pupil),f);};
  const result=await f.call('react',{playerId:friend.id,kind:'beautiful',cycle:0},pupil.token);
  assert.equal(result.data.code,'CYCLE_CHANGED');assert.equal(f.count('reactions'),0);
});

test('sender reset winning a gift race prevents stale resource debit and escrow creation',async t=>{
  const f=setup(t),room=f.room(),sender=await f.player(room),receiver=await f.player(room);let reborn;
  f.db.beforeBatch=async()=>{reborn=success(await f.rebirth(sender),f);};
  const result=await f.call('gift/send',socialRequest({toPlayerId:receiver.id,resource:'wood',amount:10}),sender.token);
  assert.equal(result.data.code,'CYCLE_CHANGED');assert.deepEqual(f.state(sender),reborn.nation);assert.equal(f.count('resource_gifts'),0);assert.equal(f.count('social_requests'),0);
});
