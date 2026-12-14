import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createGameHandler } from '../lib/game-server.mjs';
import * as engine from '../public/game/civ-engine.mjs';

const fixture = {
  eras: [{ id: 0, name: '첫 시대', currency: 'wood', requiredCorrect: 2 }, { id: 1, name: '다음 시대', currency: 'stone', requiredCorrect: 2 }],
  resources: {},
  questions: Array.from({ length: 10 }, (_, index) => ({ id: `test-q${index}`, era: index < 8 ? 0 : 1, prompt: `시험용 역사 문제 ${index}`, choices: ['정답', '다른 답', '또 다른 답', '마지막 답'], answer: 0, explanation: '시험용 해설입니다.', source: { label: '테스트 자료', url: 'https://example.org/history' } })),
  treasures: [0, 1].flatMap(era => Array.from({ length: 3 }, (_, i) => ({ id: `test-treasure${era}-${i}`, name: `시대 ${era} 보물 ${i}`, era, equipSlot: ['hand', 'head', null][i], source: { label: '테스트 자료', url: 'https://example.org/history' } }))),
  characters: ['common', 'rare', 'epic', 'legendary'].map((rarity) => ({ id: `test-${rarity}`, name: `시험 인물 ${rarity}`, era: 0, rarity, skills: { build: 5, farm: 5, trade: 5, culture: 5, research: 5 } })),
  buildings: [
    { id: 'hut', name: '움집', era: 0, kind: 'hut', cost: { wood: 18, grain: 8 }, ability: 'build', requirement: 2, culture: 2 },
    { id: 'farm', name: '곡식밭', era: 0, kind: 'farm', cost: { wood: 12, grain: 12 }, ability: 'farm', requirement: 2, culture: 2 },
  ],
};

// A small D1-compatible adapter over actual SQLite. When generated migrations
// are available, tests exercise those exact SQL files rather than this bootstrap.
const fallbackSchema = `
PRAGMA foreign_keys = ON;
CREATE TABLE rooms (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, teacher_name TEXT NOT NULL DEFAULT '선생님', teacher_pin_hash TEXT NOT NULL, teacher_pin_salt TEXT NOT NULL, is_open INTEGER NOT NULL DEFAULT 1, play_enabled INTEGER NOT NULL DEFAULT 1, start_era INTEGER NOT NULL DEFAULT 0, teacher_failed_attempts INTEGER NOT NULL DEFAULT 0, teacher_locked_until INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE players (id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE, nickname TEXT NOT NULL, nickname_key TEXT NOT NULL, nation_name TEXT NOT NULL, pin_hash TEXT NOT NULL, pin_salt TEXT NOT NULL, nation_json TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0, last_mutation TEXT NOT NULL DEFAULT '', failed_attempts INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(room_id,nickname_key));
CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE, player_id TEXT REFERENCES players(id) ON DELETE CASCADE, role TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE challenges (id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE, player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE, question_id TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used_at INTEGER);
CREATE TABLE reactions (id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE, from_player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE, to_player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE, kind TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE(from_player_id,to_player_id,kind));
`;

class SQLiteD1 {
  constructor() {
    this.sql = new DatabaseSync(':memory:');
    this.sql.exec('PRAGMA foreign_keys = ON');
    const migrationDir = fileURLToPath(new URL('../drizzle', import.meta.url));
    const migrations = existsSync(migrationDir) ? readdirSync(migrationDir).filter((name) => name.endsWith('.sql')).sort() : [];
    if (migrations.length) for (const file of migrations) this.sql.exec(readFileSync(`${migrationDir}/${file}`, 'utf8'));
    else this.sql.exec(fallbackSchema);
  }
  prepare(sql) {
    const owner = this;
    const prepared = { sql, args: [], bind(...args) { this.args = args; return this; },
      async first() { return owner.execute(() => owner.sql.prepare(sql).get(...this.args)) || null; },
      async all() { return { results: owner.execute(() => owner.sql.prepare(sql).all(...this.args)) }; },
      async run() {
        if (owner.beforeRun) { const hook = owner.beforeRun; owner.beforeRun = null; hook(this); }
        return owner.execute(() => { const row = owner.sql.prepare(sql).run(...this.args); return { success: true, meta: { changes: Number(row.changes) } }; });
      },
    };
    return prepared;
  }
  execute(operation) { try { return operation(); } catch (error) { this.lastError = error; throw error; } }
  async batch(statements) {
    if (this.beforeBatch) { const hook = this.beforeBatch; this.beforeBatch = null; hook(statements); }
    this.sql.exec('BEGIN IMMEDIATE');
    try {
      const results = statements.map((statement) => {
        const result = this.sql.prepare(statement.sql).run(...statement.args);
        return { success: true, meta: { changes: Number(result.changes) } };
      });
      this.sql.exec('COMMIT'); return results;
    } catch (error) { this.sql.exec('ROLLBACK'); this.lastError = error; throw error; }
  }
  close() { this.sql.close(); }
}

function setup(t, data = fixture) {
  const db = new SQLiteD1(); t.after(() => db.close());
  let timestamp = 1800000000000;
  const handle = createGameHandler({ db, engine, data, now: () => timestamp });
  const call = async (path, body, token, extraHeaders = {}) => {
    const response = await handle(new Request(`https://classroom.example/api/game/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(token ? { authorization: `Bearer ${token}` } : {}), ...extraHeaders },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }));
    return { status: response.status, data: await response.json(), headers: response.headers };
  };
  const room = async (name = '햇살 교실', extra = {}) => {
    const result = await call('rooms', { className: name, teacherName: '선생님', pin: '831926', ...extra });
    assert.equal(result.status, 201, db.lastError?.message || JSON.stringify(result.data));
    return result.data;
  };
  const join = async (roomData, nickname = '초록별', pin = '4567') => {
    const result = await call('join', { code: roomData.room.code, nickname, nationName: `${nickname}나라`, pin });
    assert.equal(result.status, 200, db.lastError?.message || JSON.stringify(result.data));
    return result.data;
  };
  return { db, handle, call, room, join, clock: (amount) => { timestamp += amount; } };
}

const socialRequest = fields => ({ requestId: crypto.randomUUID(), ...fields });
const photoDrawing = () => ({version:1,width:64,height:64,palette:['#a77455','#ecc39a'],pixels:Buffer.from(Array.from({length:4096},(_,i)=>i%2)).toString('base64')});
const storedNation = (f, pupil) => JSON.parse(f.db.sql.prepare('SELECT nation_json FROM players WHERE id = ?').get(pupil.playerId).nation_json);
function seedNation(f, pupil, edit, data = fixture) {
  const state = engine.normalizeNation(storedNation(f, pupil)); edit(state);
  assert.equal(engine.validateNation(state, data).ok, true);
  f.db.sql.prepare('UPDATE players SET nation_json = ?, version = version + 1 WHERE id = ?').run(JSON.stringify(state), pupil.playerId);
  return state;
}
function success(response, f) {
  assert.equal(response.status, 200, `${JSON.stringify(response.data)} ${f.db.lastError?.message || ''}`);
  return response.data;
}
async function gift(f, from, to, amount = 10, resource = 'wood') {
  return success(await f.call('gift/send', socialRequest({ toPlayerId: to.playerId, resource, amount }), from.token), f);
}
async function offer(f, seller, options = {}) {
  return success(await f.call('trade/create', socialRequest({ giveResource: 'wood', giveAmount: 10, wantResource: 'grain', wantAmount: 10, ...options }), seller.token), f);
}

test('room creation stores salted PINs and hashed bearer tokens; a second device resumes the same nation', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  assert.match(room.room.code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(pupil.nation.era, 0);
  assert.equal(pupil.nation.buildings.length, 2);
  const moved = await f.call('action', { type: 'move', uid: 'b1', x: 1, y: 1 }, pupil.token);
  assert.equal(moved.status, 200);
  const resumed = await f.join(room);
  assert.equal(resumed.playerId, pupil.playerId);
  assert.notEqual(resumed.token, pupil.token);
  assert.deepEqual(resumed.nation.buildings[0], moved.data.nation.buildings[0]);
  const record = f.db.sql.prepare('SELECT * FROM players').get();
  assert.notEqual(record.pin_hash, '4567'); assert.equal(record.pin_hash.length, 64);
  assert.equal(record.pin_salt.length, 32);
  const tokens = f.db.sql.prepare('SELECT token_hash FROM sessions').all();
  assert.ok(tokens.every((item) => item.token_hash !== pupil.token && item.token_hash !== room.token));
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM players').get().n, 1);
});

test('rooms isolate rosters, nation visits, reactions, and teacher controls', async (t) => {
  const f = setup(t); const roomA = await f.room('첫째 교실'); const roomB = await f.room('둘째 교실');
  const alice = await f.join(roomA, '해님이'); const bob = await f.join(roomB, '달님이');
  const roster = await f.call('board', undefined, alice.token);
  assert.deepEqual(roster.data.members.map((member) => member.id), [alice.playerId]);
  assert.equal((await f.call(`visit/${bob.playerId}`, undefined, alice.token)).status, 404);
  assert.equal((await f.call('react', { playerId: bob.playerId, kind: 'beautiful' }, alice.token)).status, 404);
  assert.equal((await f.call('teacher', { action: 'deleteMember', playerId: bob.playerId }, roomA.token)).status, 404);
  assert.equal((await f.call('teacher', { action: 'toggleRoom' }, alice.token)).status, 403);
  assert.equal((await f.call('me', undefined, bob.token)).status, 200);
});

test('class atlas board projects real land and six distinct upgraded landmarks without sharing private nation state', async (t) => {
  const { default: data } = await import('../lib/game-data.mjs');
  const f = setup(t, data); const room = await f.room('문명 지도 교실'); const otherRoom = await f.room('다른 지도 교실');
  const small = await f.join(room, '작은섬'); const developed = await f.join(room, '넓은섬'); const outsider = await f.join(otherRoom, '다른교실친구');
  const state = seedNation(f, developed, nation => {
    nation.era = 7; nation.landLevel = 3;
    const questionId = data.questions[0].id;
    nation.mastered = [questionId]; nation.attempts = {[questionId]:{count:2,correct:1,wrong:1}}; nation.xp = 20;
    nation.resources.energy = 543210;
    const buildings = [['hut',3],['fort',1],['palace',3],['modern-school',1],['public-library',2],['independence',3],['green-energy',2],['modern-school',3],['hwaseong',2],['hangul',2],['future-water-garden',1]];
    for(const [index,[id,level]] of buildings.entries()) {
      const definition = data.buildings.find(building => building.id === id); assert.ok(definition);
      nation.buildings.push({uid:`b${nation.nextBuildingId++}`,id,level,x:index,y:1,paidCost:{...definition.cost}});
    }
    nation.treasures = data.treasures.slice(0,3).map(treasure => ({id:treasure.id,foundAt:'2026-01-02T03:04:05.000Z'}));
    nation.exhibits = [nation.treasures[0].id,null,nation.treasures[2].id];
  }, data);
  const before = f.db.sql.prepare('SELECT nation_json, version FROM players WHERE id = ?').get(developed.playerId);
  for(const token of [small.token,room.token]) {
    const board = success(await f.call('board', undefined, token), f);
    assert.deepEqual(new Set(board.members.map(member => member.id)),new Set([small.playerId,developed.playerId]));
    assert.equal(board.members.some(member => member.id === outsider.playerId),false);
    const smallIsland = board.members.find(member => member.id === small.playerId);
    assert.equal(smallIsland.landLevel,0); assert.equal(smallIsland.landSize,9); assert.equal(smallIsland.buildingCount,2);
    const island = board.members.find(member => member.id === developed.playerId);
    assert.equal(island.landLevel,3); assert.equal(island.landSize,15); assert.equal(island.era,7);
    assert.equal(island.buildingCount,state.buildings.length); assert.equal(island.treasureCount,3); assert.equal(island.exhibitCount,2);
    assert.deepEqual(island.landmarks,[
      {kind:'modern-school',level:3},{kind:'museum',level:3},{kind:'modern-library',level:2},
      {kind:'solar',level:2},{kind:'fountain',level:1},{kind:'gate',level:2}
    ],'recent-era scenery takes priority, duplicate kinds retain their highest owned level, and the summary ends at six');
    for(const member of board.members) {
      for(const key of ['nation','nation_json','mastered','attempts','resources','buildings','treasures','characters','avatar','dailyTasks','activity','pin','pin_hash','pin_salt']) assert.equal(Object.hasOwn(member,key),false,key);
      for(const landmark of member.landmarks) assert.deepEqual(Object.keys(landmark).sort(),['kind','level']);
    }
  }
  assert.deepEqual(f.db.sql.prepare('SELECT nation_json, version FROM players WHERE id = ?').get(developed.playerId),before,'viewing the atlas cannot rewrite or reset a saved nation');
});

test('class atlas reads a legacy modern-era save additively and never resets progress or owned scenery', async (t) => {
  const { default: data } = await import('../lib/game-data.mjs');
  const f = setup(t, data); const room = await f.room(); const pupil = await f.join(room, '오래된나라');
  const legacy = seedNation(f, pupil, nation => {
    nation.era = 7; nation.resources.energy = 2468; nation.xp = 40;
    nation.mastered = data.questions.slice(0,2).map(question => question.id);
    nation.attempts = Object.fromEntries(nation.mastered.map(id => [id,{count:1,correct:1,wrong:0}]));
    const definition = data.buildings.find(building => building.id === 'modern-school');
    nation.buildings.push({uid:`b${nation.nextBuildingId++}`,id:definition.id,level:2,x:1,y:1,paidCost:{...definition.cost}});
    nation.treasures = [{id:data.treasures[0].id,foundAt:'2026-01-02T03:04:05.000Z'}];
    nation.exhibits = [nation.treasures[0].id,null,null];
    for(const field of ['expansionVersion','landLevel','dailyTasks','milestonesClaimed','merchantDaily']) delete nation[field];
  }, data);
  const before = f.db.sql.prepare('SELECT nation_json, version FROM players WHERE id = ?').get(pupil.playerId);
  const board = success(await f.call('board', undefined, room.token), f);
  assert.equal(board.members.length,1);
  const island = board.members[0];
  assert.equal(island.era,7); assert.equal(island.landLevel,0); assert.equal(island.landSize,9);
  assert.equal(island.buildingCount,3); assert.equal(island.treasureCount,1); assert.equal(island.exhibitCount,1);
  assert.deepEqual(island.landmarks[0],{kind:'modern-school',level:2});
  const resumed = success(await f.call('me', undefined, pupil.token), f).nation;
  assert.equal(resumed.era,7); assert.equal(resumed.landLevel,0); assert.equal(resumed.xp,40);
  for(const field of ['resources','mastered','attempts','buildings','treasures','exhibits','avatar']) assert.deepEqual(resumed[field],legacy[field],field);
  assert.deepEqual(f.db.sql.prepare('SELECT nation_json, version FROM players WHERE id = ?').get(pupil.playerId),before,'read-only compatibility must leave the original database save and its revision untouched');
});

test('scenario server actions award the saved owner once and reject forged progress, another pupil, and teacher claims', async (t) => {
  const { default: data } = await import('../lib/game-data.mjs');
  const { SCENARIOS } = await import('../public/game/scenario-data.mjs');
  const scenario = SCENARIOS.find(item => item.id === 'bronze-secrets'); assert.ok(scenario);
  const f = setup(t, data); const room = await f.room(); const alice = await f.join(room, '원정주인'); const bob = await f.join(room, '다른탐험가');
  const request = type => ({type,scenarioId:scenario.id});
  assert.equal((await f.call('action',request('startScenario'),alice.token)).status,400,'quiz unlock requirements apply at the server');
  const ready = seedNation(f, alice, nation => {
    delete nation.scenarioAccess; // This fixture represents the already-open v8 expedition.
    const quiz = scenario.objectives.find(item => item.kind === 'quiz');
    const treasure = scenario.objectives.find(item => item.kind === 'treasure');
    const exhibit = scenario.objectives.find(item => item.kind === 'exhibit');
    nation.mastered = data.questions.filter(item => item.era === quiz.era).slice(0,quiz.target).map(item => item.id);
    nation.attempts = Object.fromEntries(nation.mastered.map(id => [id,{count:1,correct:1,wrong:0}]));
    nation.xp = nation.mastered.length*20;
    nation.treasures = data.treasures.filter(item => item.era === treasure.era).slice(0,treasure.target).map(item => ({id:item.id,foundAt:'2026-01-02T03:04:05.000Z'}));
    nation.exhibits = [null,null,null];
    for(let index = 0; index < exhibit.target; index++) nation.exhibits[index] = nation.treasures[index].id;
  }, data);
  const bobBefore = storedNation(f,bob);
  const forged = {...request('claimScenario'),playerId:alice.playerId,nation:ready,canClaim:true,scenarioRewards:[scenario.rewardId],rewardId:scenario.rewardId};
  assert.equal((await f.call('action',forged,bob.token)).status,400,'request ownership and counters cannot replace the authenticated pupil’s save');
  assert.equal((await f.call('action',{...forged,type:'startScenario'},bob.token)).status,400);
  assert.equal((await f.call('action',forged,room.token)).status,403,'a teacher session has no personal nation to claim for');
  assert.equal((await f.call('action',forged,alice.token)).status,400,'even completed goals require a recorded scenario start');
  assert.deepEqual(storedNation(f,bob),bobBefore);
  assert.deepEqual(storedNation(f,alice),ready);
  const started = success(await f.call('action',request('startScenario'),alice.token),f);
  assert.equal(started.result.scenarioId,scenario.id); assert.equal(started.result.status,'ready');
  assert.equal(started.nation.scenarioProgress[scenario.id].claimedAt,null);
  assert.deepEqual(started.nation.scenarioRewards,[]);
  const claimed = success(await f.call('action',{...request('claimScenario'),rewardId:'invented-reward',resources:{wood:999999999}},alice.token),f);
  assert.equal(claimed.result.status,'claimed'); assert.equal(claimed.result.rewardId,scenario.rewardId);
  assert.deepEqual(claimed.nation.scenarioRewards,[scenario.rewardId]);
  assert.match(claimed.nation.scenarioProgress[scenario.id].claimedAt,/^\d{4}-\d\d-\d\dT/);
  for(const field of ['resources','xp','mastered','attempts','treasures','exhibits','buildings']) assert.deepEqual(claimed.nation[field],ready[field],field);
  const saved = f.db.sql.prepare('SELECT nation_json, version FROM players WHERE id = ?').get(alice.playerId);
  assert.equal((await f.call('action',request('claimScenario'),alice.token)).status,400,'claim replay cannot award a second flag');
  assert.equal((await f.call('action',request('startScenario'),alice.token)).status,400,'completed scenarios cannot be restarted to farm rewards');
  assert.deepEqual(f.db.sql.prepare('SELECT nation_json, version FROM players WHERE id = ?').get(alice.playerId),saved);
  const resumed = success(await f.call('me',undefined,alice.token),f).nation;
  assert.deepEqual(resumed.scenarioRewards,[scenario.rewardId]);
  assert.deepEqual(resumed.scenarioProgress,claimed.nation.scenarioProgress);
  assert.deepEqual(storedNation(f,bob),bobBefore);
});

test('server issues hidden-answer challenges; a replay cannot award resources twice', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  const challenge = await f.call('question', {}, pupil.token);
  assert.equal(challenge.status, 200);
  assert.equal('answer' in challenge.data.question, false);
  assert.equal('explanation' in challenge.data.question, false);
  const first = await f.call('answer', { challengeId: challenge.data.challengeId, choice: 0 }, pupil.token);
  assert.equal(first.status, 200, f.db.lastError?.message);
  assert.equal(first.data.result.correct, true); assert.equal(first.data.result.firstCorrect, true);
  assert.equal(first.data.nation.xp, 20); assert.equal(first.data.nation.resources.summon, 7);
  assert.equal(first.data.nation.resources.excavation, 4);
  assert.equal(first.data.result.answer, 0); assert.equal(typeof first.data.result.explanation, 'string');
  const replay = await f.call('answer', { challengeId: challenge.data.challengeId, choice: 0 }, pupil.token);
  assert.equal(replay.status, 409);
  const refreshed = await f.call('me', undefined, pupil.token);
  assert.equal(refreshed.data.nation.xp, 20);
  assert.equal(refreshed.data.nation.resources.excavation, 4);
  assert.equal(refreshed.data.nation.mastered.length, 1);
  const next = await f.call('question', {}, pupil.token);
  assert.notEqual(next.data.question.id, challenge.data.question.id);
});

test('simultaneous answer requests commit only one reward and one consumption', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  const challenge = await f.call('question', {}, pupil.token);
  const results = await Promise.all([
    f.call('answer', { challengeId: challenge.data.challengeId, choice: 0 }, pupil.token),
    f.call('answer', { challengeId: challenge.data.challengeId, choice: 0 }, pupil.token),
  ]);
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 409]);
  assert.equal((await f.call('me', undefined, pupil.token)).data.nation.xp, 20);
  assert.equal((await f.call('me', undefined, pupil.token)).data.nation.resources.excavation, 4);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM challenges WHERE used_at IS NOT NULL').get().n, 1);
});

test('a revision conflict leaves the challenge unconsumed so a refreshed retry can succeed', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  const challenge = await f.call('question', {}, pupil.token);
  f.db.beforeBatch = () => f.db.sql.prepare("UPDATE players SET version = version + 1, last_mutation = 'another-action' WHERE id = ?").run(pupil.playerId);
  const stale = await f.call('answer', { challengeId: challenge.data.challengeId, choice: 0 }, pupil.token);
  assert.equal(stale.status, 409);
  assert.equal(f.db.sql.prepare('SELECT used_at FROM challenges WHERE id = ?').get(challenge.data.challengeId).used_at, null);
  assert.equal((await f.call('me', undefined, pupil.token)).data.nation.xp, 0);
  const retry = await f.call('answer', { challengeId: challenge.data.challengeId, choice: 0 }, pupil.token);
  assert.equal(retry.status, 200); assert.equal(retry.data.nation.xp, 20);
});

test('another pupil cannot submit a challenge; expired and future-era challenges are rejected', async (t) => {
  const f = setup(t); const room = await f.room(); const alice = await f.join(room, '해님이'); const bob = await f.join(room, '달님이');
  const challenge = await f.call('question', {}, alice.token);
  assert.equal((await f.call('answer', { challengeId: challenge.data.challengeId, choice: 0 }, bob.token)).status, 404);
  assert.equal((await f.call('question', { era: 1 }, alice.token)).status, 400);
  f.clock(600001);
  assert.equal((await f.call('answer', { challengeId: challenge.data.challengeId, choice: 0 }, alice.token)).status, 410);
  assert.equal((await f.call('me', undefined, alice.token)).data.nation.xp, 0);
});

test('construction is server authoritative and simultaneous mutations use revision checks', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  const injected = await f.call('action', { type: 'rename', nationName: '튼튼한나라', resources: { wood: 9999999 }, era: 7, mastered: ['test-q1'] }, pupil.token);
  assert.equal(injected.status, 200); assert.equal(injected.data.nation.era, 0); assert.equal(injected.data.nation.resources.wood, 100);
  const bad = await f.call('action', { type: 'build', buildingId: 'hut', x: 999, y: 0 }, pupil.token);
  assert.equal(bad.status, 400);
  const results = await Promise.all([
    f.call('action', { type: 'build', buildingId: 'hut', x: 0, y: 0 }, pupil.token),
    f.call('action', { type: 'build', buildingId: 'hut', x: 1, y: 0 }, pupil.token),
  ]);
  assert.ok(results.every((result) => [200, 409].includes(result.status)));
  const current = (await f.call('me', undefined, pupil.token)).data.nation;
  assert.equal(current.buildings.length, 2 + results.filter((result) => result.status === 200).length);
  assert.ok(current.resources.wood < 100); assert.equal(engine.validateNation(current, fixture).ok, true);
  f.db.beforeRun = () => f.db.sql.prepare("UPDATE players SET version = version + 1, last_mutation = 'other-building' WHERE id = ?").run(pupil.playerId);
  const stale = await f.call('action', { type: 'build', buildingId: 'hut', x: 2, y: 0 }, pupil.token);
  assert.equal(stale.status, 409);
  assert.deepEqual((await f.call('me', undefined, pupil.token)).data.nation, current);
});

test('reactions are a reversible single vote per classmate and kind; visits omit answer attempts', async (t) => {
  const f = setup(t); const room = await f.room(); const alice = await f.join(room, '해님이'); const bob = await f.join(room, '달님이');
  const first = await f.call('react', { playerId: bob.playerId, kind: 'beautiful' }, alice.token);
  assert.equal(first.status, 200); assert.equal(first.data.likes, 1); assert.equal(first.data.active, true);
  const undo = await f.call('react', { playerId: bob.playerId, kind: 'beautiful' }, alice.token);
  assert.equal(undo.data.likes, 0); assert.equal(undo.data.active, false);
  assert.equal((await f.call('react', { playerId: alice.playerId, kind: 'creative' }, alice.token)).status, 400);
  const visit = await f.call(`visit/${bob.playerId}`, undefined, alice.token);
  assert.equal('attempts' in visit.data.nation, false);
  assert.equal('mastered' in visit.data.nation, false);
  assert.equal('activity' in visit.data.nation, false);
  const serialized = JSON.stringify(visit.data);
  assert.equal(serialized.includes('pin_hash'), false); assert.equal(serialized.includes('pin_salt'), false); assert.equal(serialized.includes(bob.token), false);
});

test('PIN failures lock entry, teacher reset preserves the nation and revokes old sessions', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  for (let attempt = 0; attempt < 5; attempt++) {
    assert.equal((await f.call('join', { code: room.room.code, nickname: '초록별', nationName: '다른나라', pin: '0000' })).status, 401);
  }
  assert.equal((await f.call('join', { code: room.room.code, nickname: '초록별', pin: '4567' })).status, 429);
  const reset = await f.call('teacher', { action: 'resetPin', playerId: pupil.playerId, pin: '765432' }, room.token);
  assert.equal(reset.status, 200);
  assert.equal((await f.call('me', undefined, pupil.token)).status, 401);
  const resumed = await f.join(room, '초록별', '765432');
  assert.equal(resumed.playerId, pupil.playerId); assert.equal(resumed.nation.nationName, pupil.nation.nationName);
  const teacher = await f.call('teacher-login', { code: room.room.code, pin: '831926' });
  assert.equal(teacher.status, 200); assert.equal(teacher.data.role, 'teacher');
});

test('closing a classroom blocks new joins while existing pupils can resume; deletion removes access', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  const closed = await f.call('teacher', { action: 'toggleRoom', open: false }, room.token);
  assert.equal(closed.data.settings.joinOpen, false);
  const newPupil = await f.call('join', { code: room.room.code, nickname: '새친구', nationName: '새로운나라', pin: '4567' });
  assert.equal(newPupil.status, 403);
  assert.equal((await f.join(room)).playerId, pupil.playerId);
  assert.equal((await f.call('teacher', { action: 'deleteMember', playerId: pupil.playerId }, room.token)).status, 200);
  assert.equal((await f.call('me', undefined, pupil.token)).status, 401);
  assert.equal((await f.call('board', undefined, room.token)).data.members.length, 0);
});

test('body bounds, origins, missing sessions, and cache headers are enforced without leaking internals', async (t) => {
  const f = setup(t);
  assert.equal((await f.call('rooms', { className: '다른나라', pin: '4567' }, undefined, { origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await f.call('rooms', { className: '가'.repeat(20000), pin: '4567' })).status, 413);
  assert.equal((await f.call('rooms', { className: '좋은교실', pin: 4567 })).status, 400);
  const unauthenticated = await f.call('board');
  assert.equal(unauthenticated.status, 401); assert.equal(unauthenticated.headers.get('cache-control'), 'no-store');
  assert.equal((await f.call('health')).data.storage, 'ready');
  const noStorage = createGameHandler({ engine, data: fixture });
  const response = await noStorage(new Request('https://classroom.example/api/game/health'));
  assert.equal(response.status, 503);
  const details = await response.text(); assert.equal(details.includes('SELECT'), false); assert.equal(details.includes('stack'), false);
});

test('a classroom cannot exceed fifty distinct nations even when joining happens concurrently', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  const base = f.db.sql.prepare('SELECT * FROM players WHERE id = ?').get(pupil.playerId);
  const insert = f.db.sql.prepare('INSERT INTO players (id,room_id,nickname,nickname_key,nation_name,pin_hash,pin_salt,nation_json,version,last_mutation,failed_attempts,locked_until,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,0,?,0,0,?,?)');
  for (let index = 1; index < 49; index++) insert.run(`filler-${index}`, base.room_id, `채움${index}`, `채움${index}`, '채움나라', base.pin_hash, base.pin_salt, base.nation_json, '', base.created_at, base.updated_at);
  const results = await Promise.all([
    f.call('join', { code: room.room.code, nickname: '마지막하나', nationName: '한나라', pin: '4567' }),
    f.call('join', { code: room.room.code, nickname: '마지막둘째', nationName: '두나라', pin: '4567' }),
  ]);
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 409]);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM players WHERE room_id = ?').get(base.room_id).n, 50);
});

test('the complete historical catalog supports a saved classroom progression and construction', async (t) => {
  const { default: historicalData } = await import('../lib/game-data.mjs');
  const f = setup(t, historicalData); const room = await f.room(); const pupil = await f.join(room);
  const required = engine.getProgress(pupil.nation, historicalData).required;
  const mastered = new Set();
  for (let index = 0; index < required; index++) {
    const challenge = await f.call('question', {}, pupil.token);
    assert.equal(challenge.status, 200);
    const actual = historicalData.questions.find((question) => question.id === challenge.data.question.id);
    assert.ok(actual); assert.equal(mastered.has(actual.id), false);
    const answer = await f.call('answer', { challengeId: challenge.data.challengeId, choice: actual.answer }, pupil.token);
    assert.equal(answer.status, 200); assert.equal(answer.data.result.firstCorrect, true);
    mastered.add(actual.id);
  }
  assert.equal((await f.call('action', { type: 'advance' }, pupil.token)).status, 400, 'New eras also require varied buildings and discoveries.');
  const current = storedNation(f, pupil); const needed = engine.getProgress(current, historicalData);
  const existing = new Set(current.buildings.map(building => building.id));
  const eraBuildings = historicalData.buildings.filter(building => building.era === 0 && !existing.has(building.id) && building.requirement <= 3);
  for (let index = needed.eraBuildingCount; index < needed.requiredBuildings; index++) {
    const building = eraBuildings[index - needed.eraBuildingCount]; assert.ok(building);
    success(await f.call('action', { type: 'build', buildingId: building.id, x: index, y: 1, characterId: null }, pupil.token), f);
  }
  for (let index = 0; index < needed.requiredTreasures; index++) success(await f.call('action', { type: 'excavate', era: 0 }, pupil.token), f);
  const departure = await f.call('era-departure', undefined, pupil.token);
  assert.equal(departure.status, 200);
  const blocked = await f.call('action', {type: 'advance'}, pupil.token);
  assert.equal(blocked.status, 400);
  assert.equal(blocked.data.code, 'ERA_DEPARTURE_CONFIRMATION_REQUIRED');
  const advanced = await f.call('action', { type: 'advance', confirmation: departure.data.departureInfo.confirmation }, pupil.token);
  assert.equal(advanced.status, 200); assert.equal(advanced.data.nation.era, 1);
  const built = await f.call('action', { type: 'build', buildingId: 'tile-house', x: 1, y: 2, characterId: null }, pupil.token);
  assert.equal(built.status, 200, JSON.stringify(built.data));
  const summoned = await f.call('action', { type: 'summon', random: 0.999999 }, pupil.token);
  assert.equal(summoned.status, 200); assert.equal(summoned.data.nation.drawCount, 1);
  assert.equal(engine.validateNation(summoned.data.nation, historicalData).ok, true);
  const resumed = await f.join(room);
  assert.equal(resumed.nation.era, 1); assert.equal(resumed.nation.buildings.length, 3 + needed.requiredBuildings - needed.eraBuildingCount);
  assert.equal(resumed.nation.mastered.length, required); assert.equal(resumed.nation.drawCount, 1);
});

test('a selected review question must belong to an unlocked era; an outstanding challenge stays stable', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  assert.equal((await f.call('question', { questionId: 'does-not-exist' }, pupil.token)).status, 400);
  assert.equal((await f.call('question', { questionId: 'test-q9' }, pupil.token)).status, 400);
  assert.equal((await f.call('question', { questionId: 'test-q0', era: 1 }, pupil.token)).status, 400);
  const selected = await f.call('question', { questionId: 'test-q0' }, pupil.token);
  assert.equal(selected.status, 200); assert.equal(selected.data.question.id, 'test-q0');
  const kept = await f.call('question', { questionId: 'test-q1', era: 0 }, pupil.token);
  assert.equal(kept.data.challengeId, selected.data.challengeId);
  assert.equal(kept.data.question.id, 'test-q0');
});

test('daily review grants one resource reward per Korean day without repeating XP or trusting a submitted date', async (t) => {
  let rewardTime = Date.parse('2026-10-20T01:00:00+09:00');
  t.mock.method(Date, 'now', () => rewardTime);
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  const respond = async (extra = {}) => {
    const question = await f.call('question', { questionId: 'test-q0' }, pupil.token);
    const result = await f.call('answer', { challengeId: question.data.challengeId, choice: 0, ...extra }, pupil.token);
    assert.equal(result.status, 200); return result.data;
  };
  const first = await respond();
  assert.equal(first.result.rewardType, 'first'); assert.equal(first.nation.xp, 20);
  const again = await respond({ timestamp: rewardTime + 86400000, day: '2099-01-01' });
  assert.equal(again.result.rewardType, 'none');
  assert.deepEqual(again.nation.resources, first.nation.resources);
  rewardTime += 86400000; f.clock(86400000);
  const nextDay = await respond();
  assert.equal(nextDay.result.rewardType, 'review'); assert.equal(nextDay.result.firstCorrect, false);
  assert.equal(nextDay.nation.xp, 20); assert.equal(nextDay.nation.mastered.length, 1);
  assert.equal(nextDay.nation.resources.wood, first.nation.resources.wood + 12);
  assert.equal(nextDay.nation.resources.grain, first.nation.resources.grain + 6);
  assert.equal(nextDay.nation.resources.summon, first.nation.resources.summon + 1);
  assert.equal(nextDay.nation.resources.excavation, first.nation.resources.excavation + 1);
  const twice = await respond(); assert.equal(twice.result.rewardType, 'none');
  assert.deepEqual(twice.nation.resources, nextDay.nation.resources);
});

test('teacher-only learning reports distinguish historical mistakes from later mastery and isolate classrooms', async (t) => {
  const f = setup(t); const room = await f.room(); const otherRoom = await f.room('다른 교실');
  const alice = await f.join(room, '해님이'); await f.join(room, '달님이'); await f.join(otherRoom, '다른친구');
  const wrong = await f.call('question', { questionId: 'test-q0' }, alice.token);
  assert.equal((await f.call('answer', { challengeId: wrong.data.challengeId, choice: 1 }, alice.token)).status, 200);
  const retry = await f.call('question', { questionId: 'test-q0' }, alice.token);
  assert.equal((await f.call('answer', { challengeId: retry.data.challengeId, choice: 0 }, alice.token)).status, 200);
  assert.equal((await f.call('report', undefined, alice.token)).status, 403);
  const report = await f.call('report', undefined, room.token);
  assert.equal(report.status, 200); assert.equal(report.data.students.length, 2);
  const student = report.data.students.find((item) => item.id === alice.playerId);
  assert.equal(student.mastered, 1); assert.equal(student.attempts, 2); assert.equal(student.wrong, 1);
  assert.deepEqual(student.reviewNeeded, [{ questionId: 'test-q0', prompt: fixture.questions[0].prompt, era: 0, wrongCount: 1, mastered: true }]);
  assert.deepEqual(student.eraMastery[0], { era: 0, totalCorrect: 1, attempts: 2, wrong: 1 });
  assert.deepEqual(report.data.eraMastery[0], { era: 0, totalCorrect: 1, attempts: 2, wrong: 1 });
  assert.deepEqual(report.data.summary, { students: 2, totalMastered: 1, totalAttempts: 2, totalWrong: 1 });
  assert.equal((await f.call('report', undefined, otherRoom.token)).data.students.length, 1);
});

test('classroom starting eras reject invalid input and give every new pupil the same saved baseline', async (t) => {
  const { default: historicalData } = await import('../lib/game-data.mjs');
  const f = setup(t, historicalData);
  for (const startEra of [-1, 8, 1.5, '2', null]) {
    const rejected = await f.call('rooms', { className: '시대 선택 교실', pin: '4567', startEra });
    assert.equal(rejected.status, 400); assert.equal(rejected.data.code, 'INVALID_START_ERA');
  }
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM rooms').get().n, 0);
  const room = await f.room('고려부터 탐험', { startEra: 3 });
  assert.equal(room.room.startEra, 3); assert.equal(room.settings.startEra, 3);
  const pupil = await f.join(room);
  assert.equal(pupil.nation.era, 3); assert.equal(pupil.nation.mastered.length, 0);
  assert.equal(pupil.nation.resources.celadon, 20); assert.equal(pupil.settings.startEra, 3);
  const differentRequest = await f.call('join', { code: room.room.code, nickname: '둘째친구', nationName: '다른나라', pin: '4567', startEra: 7 });
  assert.equal(differentRequest.status, 200); assert.equal(differentRequest.data.nation.era, 3);
  const built = await f.call('action', { type: 'build', buildingId: 'kiln', x: 1, y: 2, characterId: null }, pupil.token);
  assert.equal(built.status, 200, JSON.stringify(built.data));
  assert.equal(engine.validateNation(built.data.nation, historicalData).ok, true);
  const resumed = await f.join(room);
  assert.equal(resumed.playerId, pupil.playerId); assert.equal(resumed.nation.era, 3);
  assert.deepEqual(resumed.nation.buildings, built.data.nation.buildings);
  assert.deepEqual(resumed.nation.resources, built.data.nation.resources);
  const me = await f.call('me', undefined, pupil.token);
  const board = await f.call('board', undefined, room.token);
  assert.equal(me.data.room.startEra, 3); assert.equal(me.data.settings.startEra, 3);
  assert.equal(board.data.room.startEra, 3); assert.equal(board.data.settings.startEra, 3);
  assert.ok(board.data.members.every((member) => member.era === 3));
});

test('existing saved classroom nations keep their progress and receive the welcome excavation only once', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  const moved = await f.call('action', { type: 'move', uid: 'b1', x: 0, y: 1 }, pupil.token);
  const legacy = structuredClone(moved.data.nation);
  delete legacy.collectionVersion; delete legacy.treasures; delete legacy.exhibits; delete legacy.lastSummonedId; delete legacy.resources.excavation;
  delete legacy.avatar; delete legacy.avatarVersion;
  f.db.sql.prepare('UPDATE players SET nation_json = ? WHERE id = ?').run(JSON.stringify(legacy), pupil.playerId);
  const loaded = await f.call('me', undefined, pupil.token);
  assert.equal(loaded.status, 200);
  assert.equal(loaded.data.nation.resources.excavation, 3);
  assert.equal(loaded.data.nation.collectionVersion, 1);
  assert.equal(loaded.data.nation.avatarVersion, 1);
  assert.equal(loaded.data.nation.avatar.skin, 'sand');
  assert.deepEqual(loaded.data.nation.buildings, legacy.buildings);
  const resumed = await f.join(room);
  assert.equal(resumed.nation.resources.excavation, 3);
  const dig = await f.call('action', { type: 'excavate', era: 0 }, resumed.token);
  assert.equal(dig.status, 200);
  assert.equal(dig.data.nation.resources.excavation, 0);
  assert.equal(dig.data.nation.treasures.length, 1);
  assert.equal(dig.data.score.growth, 0);
  const persisted = JSON.parse(f.db.sql.prepare('SELECT nation_json FROM players WHERE id = ?').get(pupil.playerId).nation_json);
  assert.equal(persisted.collectionVersion, 1);
  assert.equal(persisted.resources.excavation, 0);
  assert.deepEqual((await f.join(room)).nation, persisted);
  const secondDig = await f.call('action', { type: 'excavate', era: 0, resources: { excavation: 999 }, treasureId: 'test-treasure1-0' }, pupil.token);
  assert.equal(secondDig.status, 400);
  assert.deepEqual((await f.call('me', undefined, pupil.token)).data.nation, persisted);
});

test('server-owned excavation handles concurrent spending, era locks and injected reward fields', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  const locked = await f.call('action', { type: 'excavate', era: 1, resources: { excavation: 999 }, random: 0 }, pupil.token);
  assert.equal(locked.status, 400);
  assert.equal((await f.call('me', undefined, pupil.token)).data.nation.resources.excavation, 3);
  const results = await Promise.all([
    f.call('action', { type: 'excavate', era: 0, treasureId: 'test-treasure1-0', random: 0 }, pupil.token),
    f.call('action', { type: 'excavate', era: 0, treasureId: 'test-treasure1-0', random: 0.99 }, pupil.token),
  ]);
  assert.equal(results.filter(result => result.status === 200).length, 1);
  assert.ok(results.filter(result => result.status !== 200).every(result => [400, 409].includes(result.status)));
  const current = (await f.call('me', undefined, pupil.token)).data.nation;
  assert.equal(current.resources.excavation, 0);
  assert.equal(current.treasures.length, 1);
  assert.ok(current.treasures[0].id.startsWith('test-treasure0-'));
  assert.equal(current.mastered.length, 0);
  assert.equal(engine.validateNation(current, fixture).ok, true);
  assert.equal((await f.call('action', { type: 'excavate', era: 0 }, room.token)).status, 403);
});

test('saved treasure exhibits appear to classmates without exposing learning history or permitting forged ownership', async (t) => {
  const f = setup(t); const room = await f.room(); const alice = await f.join(room, '해님이'); const bob = await f.join(room, '달님이');
  const initialScore = engine.getScore(alice.nation, fixture);
  const dig = await f.call('action', { type: 'excavate', era: 0 }, alice.token);
  const treasureId = dig.data.result.treasureId;
  const shown = await f.call('action', { type: 'exhibit', treasureId, slot: 1 }, alice.token);
  assert.equal(shown.status, 200);
  assert.deepEqual(shown.data.nation.exhibits, [null, treasureId, null]);
  assert.equal(shown.data.score.growth, initialScore.growth);
  assert.equal(shown.data.score.design, initialScore.design + 3);
  const resumed = await f.join(room, '해님이');
  assert.deepEqual(resumed.nation.exhibits, [null, treasureId, null]);
  assert.deepEqual(resumed.nation.treasures, shown.data.nation.treasures);
  const visit = await f.call(`visit/${alice.playerId}`, undefined, bob.token);
  assert.equal(visit.status, 200);
  assert.deepEqual(visit.data.nation.exhibits, [null, treasureId, null]);
  assert.equal(visit.data.nation.treasures[0].id, treasureId);
  assert.equal('attempts' in visit.data.nation, false);
  assert.equal('mastered' in visit.data.nation, false);
  const board = await f.call('board', undefined, bob.token);
  const entry = board.data.members.find(member => member.id === alice.playerId);
  assert.equal(entry.treasureCount, 1); assert.equal(entry.exhibitCount, 1);
  const forged = await f.call('action', { type: 'exhibit', treasureId, slot: 0 }, bob.token);
  assert.equal(forged.status, 400);
  assert.deepEqual((await f.call('me', undefined, bob.token)).data.nation.treasures, []);
  const moved = await f.call('action', { type: 'exhibit', treasureId, slot: 2 }, alice.token);
  assert.equal(moved.status, 200);
  assert.deepEqual(moved.data.nation.exhibits, [null, null, treasureId]);
  const cleared = await f.call('action', { type: 'exhibit', treasureId: null, slot: 2 }, alice.token);
  assert.equal(cleared.status, 200);
  assert.equal(cleared.data.nation.treasures.length, 1);
  assert.equal(cleared.data.score.design, initialScore.design);
});

test('personal avatar customization, equipment and growth persist while visitors receive only a public profile', async (t) => {
  const wearableData = { ...fixture, treasures: [fixture.treasures[0]] };
  const f = setup(t, wearableData); const room = await f.room(); const alice = await f.join(room, '해님이'); const bob = await f.join(room, '달님이');
  const changed = await f.call('action', { type: 'customizeAvatar', skin: 'cocoa', hair: 'chestnut', hairStyle: 'tied', outfitColor: 'lilac', outfitEra: 'auto', xp: 99999, level: 100, equipment: { hand: 'test-treasure0-0' } }, alice.token);
  assert.equal(changed.status, 200);
  assert.equal(changed.data.nation.avatar.skin, 'cocoa');
  assert.equal(changed.data.result.avatarProfile.level, 1);
  assert.equal(changed.data.nation.xp, 0);
  assert.equal(changed.data.nation.avatar.equipment.hand, null);
  const forged = await f.call('action', { type: 'equipTreasure', treasureId: 'test-treasure0-0', slot: 'hand' }, alice.token);
  assert.equal(forged.status, 400);
  assert.equal((await f.call('action', { type: 'customizeAvatar', outfitEra: 1 }, alice.token)).status, 400);
  for (let i = 0; i < 4; i++) {
    const challenge = await f.call('question', { questionId: `test-q${i}` }, alice.token);
    assert.equal((await f.call('answer', { challengeId: challenge.data.challengeId, choice: 0 }, alice.token)).status, 200);
  }
  const dig = await f.call('action', { type: 'excavate', era: 0 }, alice.token);
  assert.equal(dig.status, 200);
  assert.equal(dig.data.result.treasureId, 'test-treasure0-0');
  const equipped = await f.call('action', { type: 'equipTreasure', treasureId: 'test-treasure0-0', slot: 'hand' }, alice.token);
  assert.equal(equipped.status, 200);
  assert.equal(equipped.data.result.avatarProfile.level, 2);
  assert.deepEqual(equipped.data.nation.resources, dig.data.nation.resources);
  assert.deepEqual(equipped.data.score, dig.data.score);
  assert.equal((await f.call('action', { type: 'assign', characterId: 'avatar' }, alice.token)).status, 200);
  const built = await f.call('action', { type: 'build', buildingId: 'hut', x: 1, y: 1, characterId: 'avatar' }, alice.token);
  assert.equal(built.status, 200);
  const resumed = await f.join(room, '해님이');
  assert.equal(resumed.nation.activeCharacterId, 'avatar');
  assert.deepEqual(resumed.nation.avatar, equipped.data.nation.avatar);
  const visit = await f.call(`visit/${alice.playerId}`, undefined, bob.token);
  assert.equal(visit.status, 200);
  assert.equal(visit.data.nation.avatarProfile.level, 2);
  assert.equal(visit.data.nation.avatarProfile.skin, 'cocoa');
  assert.equal(visit.data.nation.avatarProfile.equipment.hand, 'test-treasure0-0');
  assert.equal('mastered' in visit.data.nation, false);
  assert.equal('attempts' in visit.data.nation, false);
  const returned = await f.call('action', { type: 'equipTreasure', treasureId: null, slot: 'hand' }, alice.token);
  assert.equal(returned.status, 200);
  assert.equal(returned.data.nation.treasures.length, 1);
  assert.equal(returned.data.nation.avatar.equipment.hand, null);
});

test('gift escrow is persisted, claimed once, and idempotent retries return the current saved nation', async (t) => {
  const f = setup(t); const room = await f.room(); const alice = await f.join(room, '해님이'); const bob = await f.join(room, '달님이'); const carol = await f.join(room, '별님이');
  const payload = socialRequest({ toPlayerId: bob.playerId, resource: 'wood', amount: 20 });
  const sent = success(await f.call('gift/send', payload, alice.token), f);
  assert.equal(sent.nation.resources.wood, 80); assert.equal(storedNation(f, bob).resources.wood, 100);
  assert.equal(sent.social.gifts.outbox[0].status, 'pending'); assert.equal(sent.social.gifts.limits.sentToday, 1);
  const retry = success(await f.call('gift/send', payload, alice.token), f);
  assert.equal(retry.result.replayed, true); assert.equal(retry.nation.resources.wood, 80);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM resource_gifts').get().n, 1);
  assert.equal((await f.call('gift/send', { ...payload, amount: 30 }, alice.token)).data.code, 'REQUEST_REUSED');
  assert.equal((await f.call('gift/claim', socialRequest({ giftId: sent.result.id }), carol.token)).status, 404);
  const claim = socialRequest({ giftId: sent.result.id });
  const received = success(await f.call('gift/claim', claim, bob.token), f);
  assert.equal(received.nation.resources.wood, 120); assert.equal(received.social.gifts.inbox[0].status, 'claimed');
  assert.equal(success(await f.call('gift/claim', claim, bob.token), f).result.replayed, true);
  assert.equal((await f.call('gift/claim', socialRequest({ giftId: sent.result.id }), bob.token)).data.code, 'GIFT_CLOSED');
  assert.equal((await f.call('gift/cancel', socialRequest({ giftId: sent.result.id }), alice.token)).data.code, 'GIFT_CLOSED');
  assert.equal((await f.join(room, '달님이')).nation.resources.wood, 120);
  assert.equal(received.score.growth, engine.getScore(bob.nation, fixture).growth);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM social_requests').get().n, 2);
});

test('concurrent gift retries, claims, and cancellation cannot duplicate or lose escrow resources', async (t) => {
  const f = setup(t); const room = await f.room(); const alice = await f.join(room, '해님이'); const bob = await f.join(room, '달님이'); const carol = await f.join(room, '별님이');
  const payload = socialRequest({ toPlayerId: bob.playerId, resource: 'wood', amount: 20 });
  const retries = await Promise.all([f.call('gift/send', payload, alice.token), f.call('gift/send', payload, alice.token)]);
  assert.ok(retries.every(result => result.status === 200), JSON.stringify(retries));
  assert.equal(retries.filter(result => result.data.result.replayed).length, 1);
  assert.equal(storedNation(f, alice).resources.wood, 80);
  const giftId = retries[0].data.result.id;
  const raced = await Promise.all([
    f.call('gift/claim', socialRequest({ giftId }), bob.token),
    f.call('gift/cancel', socialRequest({ giftId }), alice.token),
  ]);
  assert.deepEqual(raced.map(result => result.status).sort(), [200, 409]);
  assert.equal(storedNation(f, alice).resources.wood + storedNation(f, bob).resources.wood, 200);
  const status = f.db.sql.prepare('SELECT status FROM resource_gifts WHERE id = ?').get(giftId).status;
  assert.equal(storedNation(f, bob).resources.wood, status === 'claimed' ? 120 : 100);
  const next = await gift(f, alice, carol);
  const claims = await Promise.all([
    f.call('gift/claim', socialRequest({ giftId: next.result.id }), carol.token),
    f.call('gift/claim', socialRequest({ giftId: next.result.id }), carol.token),
  ]);
  assert.deepEqual(claims.map(result => result.status).sort(), [200, 409]);
  assert.equal(storedNation(f, carol).resources.wood, 110);
});

test('gift sender and friend daily limits survive cancellation and reset only at Korean midnight', async (t) => {
  const f = setup(t); const room = await f.room(); const alice = await f.join(room, '해님이');
  const friends = []; for (const nickname of ['첫째친구', '둘째친구', '셋째친구', '넷째친구']) friends.push(await f.join(room, nickname));
  const dayMs = 24 * 60 * 60 * 1000;
  f.clock(dayMs - ((1800000000000 + 9 * 60 * 60 * 1000) % dayMs) - 1);
  const first = await gift(f, alice, friends[0]);
  assert.equal((await f.call('gift/send', socialRequest({ toPlayerId: friends[0].playerId, resource: 'wood', amount: 10 }), alice.token)).data.code, 'GIFT_FRIEND_LIMIT');
  await gift(f, alice, friends[1]); await gift(f, alice, friends[2]);
  success(await f.call('gift/cancel', socialRequest({ giftId: first.result.id }), alice.token), f);
  assert.equal((await f.call('gift/send', socialRequest({ toPlayerId: friends[3].playerId, resource: 'wood', amount: 10, day: '2099-01-01' }), alice.token)).data.code, 'GIFT_DAILY_LIMIT');
  const today = success(await f.call('social', undefined, alice.token), f).social;
  assert.equal(today.gifts.limits.sentToday, 3); assert.equal(today.gifts.limits.remaining, 0);
  f.clock(1);
  const tomorrow = await gift(f, alice, friends[0]);
  assert.notEqual(tomorrow.social.day, today.day); assert.equal(tomorrow.social.gifts.limits.sentToday, 1);
  assert.equal(storedNation(f, alice).resources.wood, 70);
});

test('five-gift recipient limit remains atomic when different senders race for the last place', async (t) => {
  const f = setup(t); const room = await f.room(); const receiver = await f.join(room, '받는친구');
  const senders = []; for (let i = 0; i < 6; i++) senders.push(await f.join(room, `주는친구${i}`));
  for (let i = 0; i < 4; i++) await gift(f, senders[i], receiver);
  const responses = await Promise.all(senders.slice(4).map(sender => f.call('gift/send', socialRequest({ toPlayerId: receiver.playerId, resource: 'wood', amount: 10 }), sender.token)));
  assert.equal(responses.filter(result => result.status === 200).length, 1);
  assert.ok(responses.filter(result => result.status !== 200).every(result => [409, 429].includes(result.status)));
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM resource_gifts WHERE to_player_id = ?').get(receiver.playerId).n, 5);
  const social = success(await f.call('social', undefined, receiver.token), f).social;
  assert.equal(social.gifts.limits.receivedToday, 5); assert.equal(social.gifts.inbox.length, 5);
  assert.equal(senders.reduce((sum, sender) => sum + storedNation(f, sender).resources.wood, 0), 550);
  assert.equal(storedNation(f, receiver).resources.wood, 100);
});

test('gift validation rejects foreign rooms, locked resources, forbidden items and malformed amounts without changing nations', async (t) => {
  const f = setup(t); const room = await f.room(); const otherRoom = await f.room('다른 교실');
  const alice = await f.join(room, '해님이'); const bob = await f.join(room, '달님이'); const stranger = await f.join(otherRoom, '다른친구');
  const base = storedNation(f, alice);
  for (const amount of [-20, 0, 1, 10.5, '10', null, 1000000000]) {
    assert.equal((await f.call('gift/send', socialRequest({ toPlayerId: bob.playerId, resource: 'wood', amount }), alice.token)).data.code, 'INVALID_AMOUNT');
  }
  for (const resource of ['summon', 'excavation', 'treasure', '__proto__', 'stone']) {
    assert.equal((await f.call('gift/send', socialRequest({ toPlayerId: bob.playerId, resource, amount: 10 }), alice.token)).status, 400);
  }
  assert.equal((await f.call('gift/send', socialRequest({ toPlayerId: stranger.playerId, resource: 'wood', amount: 10 }), alice.token)).status, 404);
  assert.equal((await f.call('gift/send', socialRequest({ toPlayerId: alice.playerId, resource: 'wood', amount: 10 }), alice.token)).data.code, 'OWN_GIFT');
  assert.equal((await f.call('gift/send', { toPlayerId: bob.playerId, resource: 'wood', amount: 10 }, alice.token)).data.code, 'INVALID_REQUEST_ID');
  assert.deepEqual(storedNation(f, alice), base);
  seedNation(f, alice, state => { state.era = 1; state.resources.stone = 50; });
  assert.equal((await f.call('gift/send', socialRequest({ toPlayerId: bob.playerId, resource: 'stone', amount: 10 }), alice.token)).data.code, 'RESOURCE_LOCKED');
  seedNation(f, bob, state => { state.era = 1; });
  assert.equal((await gift(f, alice, bob, 10, 'stone')).nation.resources.stone, 40);
  for (const path of ['gift/send', 'gift/claim', 'gift/cancel', 'trade/create', 'trade/accept', 'trade/cancel', 'trade/claim']) {
    assert.equal((await f.call(path, socialRequest({}), room.token)).status, 403);
  }
});

test('trade escrow swaps the buyer resources immediately and credits the seller only on one saved settlement', async (t) => {
  const f = setup(t); const room = await f.room(); const seller = await f.join(room, '파는친구'); const buyer = await f.join(room, '사는친구');
  const payload = socialRequest({ giveResource: 'wood', giveAmount: 20, wantResource: 'grain', wantAmount: 10 });
  const listed = success(await f.call('trade/create', payload, seller.token), f); const tradeId = listed.result.id;
  assert.equal(listed.nation.resources.wood, 80); assert.equal(listed.social.trades.open[0].status, 'open');
  assert.equal((await f.call('trade/accept', socialRequest({ tradeId }), seller.token)).data.code, 'OWN_TRADE');
  assert.equal((await f.call('trade/cancel', socialRequest({ tradeId }), buyer.token)).status, 404);
  assert.equal((await f.call('trade/claim', socialRequest({ tradeId }), buyer.token)).status, 404);
  const acceptPayload = socialRequest({ tradeId });
  const bought = success(await f.call('trade/accept', acceptPayload, buyer.token), f);
  assert.equal(bought.nation.resources.wood, 120); assert.equal(bought.nation.resources.grain, 60);
  assert.equal(storedNation(f, seller).resources.grain, 70);
  assert.equal(bought.social.trades.mine[0].buyerId, buyer.playerId); assert.equal(bought.social.trades.mine[0].status, 'accepted');
  assert.equal(success(await f.call('trade/accept', acceptPayload, buyer.token), f).result.replayed, true);
  const claimPayload = socialRequest({ tradeId });
  const claimed = success(await f.call('trade/claim', claimPayload, seller.token), f);
  assert.equal(claimed.nation.resources.grain, 80); assert.equal(claimed.social.trades.mine[0].status, 'claimed');
  assert.equal(success(await f.call('trade/claim', claimPayload, seller.token), f).result.replayed, true);
  assert.equal((await f.call('trade/claim', socialRequest({ tradeId }), seller.token)).data.code, 'TRADE_CLOSED');
  const oldCreateRetry = success(await f.call('trade/create', payload, seller.token), f);
  assert.equal(oldCreateRetry.result.replayed, true); assert.equal(oldCreateRetry.nation.resources.grain, 80);
  assert.equal((await f.call('trade/create', { ...payload, giveAmount: 30 }, seller.token)).data.code, 'REQUEST_REUSED');
  assert.equal((await f.join(room, '파는친구')).nation.resources.grain, 80);
  assert.equal(storedNation(f, seller).resources.wood + storedNation(f, buyer).resources.wood, 200);
  assert.equal(storedNation(f, seller).resources.grain + storedNation(f, buyer).resources.grain, 140);
  assert.equal(claimed.score.growth, engine.getScore(seller.nation, fixture).growth);
});

test('two buyers racing for one trade debit only the winner and leave one seller settlement', async (t) => {
  const f = setup(t); const room = await f.room(); const seller = await f.join(room, '파는친구'); const bob = await f.join(room, '첫째구매자'); const carol = await f.join(room, '둘째구매자');
  const listed = await offer(f, seller, { giveAmount: 30, wantAmount: 40 }); const tradeId = listed.result.id;
  const responses = await Promise.all([bob, carol].map(buyer => f.call('trade/accept', socialRequest({ tradeId }), buyer.token)));
  assert.deepEqual(responses.map(result => result.status).sort(), [200, 409]);
  const row = f.db.sql.prepare('SELECT * FROM trade_offers WHERE id = ?').get(tradeId);
  const winner = row.buyer_id === bob.playerId ? bob : carol; const loser = winner === bob ? carol : bob;
  assert.equal(storedNation(f, winner).resources.wood, 130); assert.equal(storedNation(f, winner).resources.grain, 30);
  assert.deepEqual(storedNation(f, loser).resources, loser.nation.resources);
  const claims = await Promise.all([
    f.call('trade/claim', socialRequest({ tradeId }), seller.token),
    f.call('trade/claim', socialRequest({ tradeId }), seller.token),
  ]);
  assert.deepEqual(claims.map(result => result.status).sort(), [200, 409]);
  assert.equal(storedNation(f, seller).resources.grain, 110);
  assert.equal([seller, bob, carol].reduce((sum, pupil) => sum + storedNation(f, pupil).resources.wood, 0), 300);
  assert.equal([seller, bob, carol].reduce((sum, pupil) => sum + storedNation(f, pupil).resources.grain, 0), 210);
});

test('trade acceptance and seller cancellation are mutually exclusive and cancellation refunds only once', async (t) => {
  const f = setup(t); const room = await f.room(); const seller = await f.join(room, '파는친구'); const buyer = await f.join(room, '사는친구');
  const listed = await offer(f, seller, { giveAmount: 20 }); const tradeId = listed.result.id;
  const raced = await Promise.all([
    f.call('trade/accept', socialRequest({ tradeId }), buyer.token),
    f.call('trade/cancel', socialRequest({ tradeId }), seller.token),
  ]);
  assert.deepEqual(raced.map(result => result.status).sort(), [200, 409]);
  const row = f.db.sql.prepare('SELECT status FROM trade_offers WHERE id = ?').get(tradeId);
  if (row.status === 'accepted') success(await f.call('trade/claim', socialRequest({ tradeId }), seller.token), f);
  else assert.equal(row.status, 'cancelled');
  assert.equal(storedNation(f, seller).resources.wood + storedNation(f, buyer).resources.wood, 200);
  assert.equal(storedNation(f, seller).resources.grain + storedNation(f, buyer).resources.grain, 140);
  const next = await offer(f, seller); const cancel = socialRequest({ tradeId: next.result.id });
  const before = storedNation(f, seller).resources.wood;
  assert.equal(success(await f.call('trade/cancel', cancel, seller.token), f).nation.resources.wood, before + 10);
  assert.equal(success(await f.call('trade/cancel', cancel, seller.token), f).result.replayed, true);
  assert.equal((await f.call('trade/cancel', socialRequest({ tradeId: next.result.id }), seller.token)).data.code, 'TRADE_CLOSED');
  assert.equal(storedNation(f, seller).resources.wood, before + 10);
});

test('trade creation retries are idempotent and a stale nation CAS never deposits partial escrow', async (t) => {
  const f = setup(t); const room = await f.room(); const seller = await f.join(room, '파는친구');
  const payload = socialRequest({ giveResource: 'wood', giveAmount: 20, wantResource: 'grain', wantAmount: 10 });
  f.db.beforeBatch = () => f.db.sql.prepare('UPDATE players SET version = version + 1 WHERE id = ?').run(seller.playerId);
  const stale = await f.call('trade/create', payload, seller.token);
  assert.equal(stale.status, 409); assert.equal(stale.data.code, 'STATE_CHANGED');
  assert.equal(storedNation(f, seller).resources.wood, 100);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM trade_offers').get().n, 0);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM social_requests').get().n, 0);
  const retries = await Promise.all([f.call('trade/create', payload, seller.token), f.call('trade/create', payload, seller.token)]);
  assert.ok(retries.every(result => result.status === 200), JSON.stringify(retries));
  assert.equal(retries.filter(result => result.data.result.replayed).length, 1);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM trade_offers').get().n, 1);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM social_requests').get().n, 1);
  assert.equal(storedNation(f, seller).resources.wood, 80);
});

test('trade listing limits count cancellations, cap open offers, and reset daily without altering escrow', async (t) => {
  const f = setup(t); const room = await f.room(); const seller = await f.join(room, '파는친구');
  const listings = []; for (let i = 0; i < 3; i++) listings.push(await offer(f, seller));
  const request = () => socialRequest({ giveResource: 'wood', giveAmount: 10, wantResource: 'grain', wantAmount: 10 });
  assert.equal((await f.call('trade/create', request(), seller.token)).data.code, 'TRADE_OPEN_LIMIT');
  for (const item of listings) success(await f.call('trade/cancel', socialRequest({ tradeId: item.result.id }), seller.token), f);
  for (let i = 0; i < 2; i++) { const item = await offer(f, seller); success(await f.call('trade/cancel', socialRequest({ tradeId: item.result.id }), seller.token), f); }
  assert.equal((await f.call('trade/create', request(), seller.token)).data.code, 'TRADE_CREATE_LIMIT');
  const social = success(await f.call('social', undefined, seller.token), f).social;
  assert.equal(social.trades.limits.openCount, 0); assert.equal(social.trades.limits.createdToday, 5); assert.equal(social.trades.limits.createRemaining, 0);
  assert.equal(storedNation(f, seller).resources.wood, 100);
  f.clock(24 * 60 * 60 * 1000);
  assert.equal((await offer(f, seller)).social.trades.limits.createdToday, 1);
});

test('trade buyers can accept five offers per Korean day and cannot bypass the limit with a submitted date', async (t) => {
  const f = setup(t); const room = await f.room(); const alice = await f.join(room, '첫째판매자'); const bob = await f.join(room, '둘째판매자'); const buyer = await f.join(room, '사는친구');
  const listings = []; for (const seller of [alice, bob]) for (let i = 0; i < 3; i++) listings.push(await offer(f, seller));
  for (const item of listings.slice(0, 5)) success(await f.call('trade/accept', socialRequest({ tradeId: item.result.id }), buyer.token), f);
  const sixth = socialRequest({ tradeId: listings[5].result.id, day: '2099-01-01', acceptedToday: 0 });
  assert.equal((await f.call('trade/accept', sixth, buyer.token)).data.code, 'TRADE_ACCEPT_LIMIT');
  assert.equal(storedNation(f, buyer).resources.grain, 20);
  const social = success(await f.call('social', undefined, buyer.token), f).social;
  assert.equal(social.trades.limits.acceptedToday, 5); assert.equal(social.trades.limits.acceptRemaining, 0);
  f.clock(24 * 60 * 60 * 1000);
  const accepted = success(await f.call('trade/accept', sixth, buyer.token), f);
  assert.equal(accepted.nation.resources.grain, 10); assert.equal(accepted.social.trades.limits.acceptedToday, 1);
});

test('trade validation requires both eras, same classroom, distinct material resources and positive fixed amounts', async (t) => {
  const f = setup(t); const room = await f.room(); const otherRoom = await f.room('다른 교실');
  const seller = await f.join(room, '파는친구'); const buyer = await f.join(room, '사는친구'); const stranger = await f.join(otherRoom, '다른친구');
  const normal = { giveResource: 'wood', giveAmount: 10, wantResource: 'grain', wantAmount: 10 };
  for (const fields of [{ giveAmount: -10 }, { wantAmount: 0 }, { wantAmount: '20' }, { giveAmount: 15 }, { wantAmount: 10.1 }, { giveResource: 'summon' }, { wantResource: 'excavation' }, { wantResource: 'wood' }, { wantResource: 'stone' }]) {
    assert.equal((await f.call('trade/create', socialRequest({ ...normal, ...fields }), seller.token)).status, 400);
  }
  assert.deepEqual(storedNation(f, seller).resources, seller.nation.resources);
  seedNation(f, seller, state => { state.era = 1; state.resources.stone = 50; });
  const listed = await offer(f, seller, { giveResource: 'stone', giveAmount: 20, wantResource: 'wood' }); const tradeId = listed.result.id;
  assert.equal((await f.call('trade/accept', socialRequest({ tradeId }), buyer.token)).data.code, 'RESOURCE_LOCKED');
  for (const operation of ['accept', 'cancel', 'claim']) assert.equal((await f.call(`trade/${operation}`, socialRequest({ tradeId }), stranger.token)).status, 404);
  assert.equal(success(await f.call('social', undefined, stranger.token), f).social.trades.open.length, 0);
  seedNation(f, buyer, state => { state.era = 1; state.resources.wood = 0; });
  assert.equal((await f.call('trade/accept', socialRequest({ tradeId, resources: { wood: 9999 } }), buyer.token)).data.code, 'NOT_ENOUGH_RESOURCES');
  seedNation(f, buyer, state => { state.resources.wood = 10; });
  const accepted = success(await f.call('trade/accept', socialRequest({ tradeId }), buyer.token), f);
  assert.equal(accepted.nation.resources.wood, 0); assert.equal(accepted.nation.resources.stone, 20);
});

test('atomic social batches roll back a nation debit if the escrow write unexpectedly fails', async (t) => {
  const f = setup(t); const room = await f.room(); const alice = await f.join(room, '해님이'); const bob = await f.join(room, '달님이');
  const payload = socialRequest({ toPlayerId: bob.playerId, resource: 'wood', amount: 20 });
  // Simulate a database-side write that affects zero rows. The final NOT NULL
  // assertion must abort the whole transaction, including the earlier debit.
  f.db.sql.exec('CREATE TRIGGER skip_gift BEFORE INSERT ON resource_gifts BEGIN SELECT RAISE(IGNORE); END;');
  const rejected = await f.call('gift/send', payload, alice.token);
  assert.equal(rejected.status, 500); assert.equal(rejected.data.code, 'SERVER_ERROR');
  assert.equal(storedNation(f, alice).resources.wood, 100);
  assert.equal(f.db.sql.prepare('SELECT version FROM players WHERE id = ?').get(alice.playerId).version, 0);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM social_requests').get().n, 0);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM resource_gifts').get().n, 0);
  f.db.sql.exec('DROP TRIGGER skip_gift;');
  assert.equal(success(await f.call('gift/send', payload, alice.token), f).nation.resources.wood, 80);
});

test('social lists preserve learning privacy, permit teacher inspection and preserve refundable escrow after a member leaves', async (t) => {
  const f = setup(t); const room = await f.room(); const alice = await f.join(room, '해님이'); const bob = await f.join(room, '달님이'); const carol = await f.join(room, '별님이');
  const question = success(await f.call('question', { questionId: 'test-q0' }, alice.token), f);
  success(await f.call('answer', { challengeId: question.challengeId, choice: 0 }, alice.token), f);
  const sent = await gift(f, alice, bob, 20); const listing = await offer(f, bob);
  const otherGift = await gift(f, carol, alice);
  const friendSocial = success(await f.call('social', undefined, bob.token), f).social;
  assert.equal(friendSocial.readOnly, false); assert.equal(friendSocial.gifts.all.length, 0);
  assert.ok(!friendSocial.gifts.inbox.some(row => row.id === otherGift.result.id));
  for (const member of friendSocial.members) assert.deepEqual(Object.keys(member).sort(), ['era', 'id', 'nationName', 'nickname', 'resources']);
  const visit = success(await f.call(`visit/${alice.playerId}`, undefined, bob.token), f);
  assert.equal('dailyTasks' in visit.nation, false); assert.equal('attempts' in visit.nation, false); assert.equal('mastered' in visit.nation, false);
  const teacherSocial = success(await f.call('social', undefined, room.token), f).social;
  assert.equal(teacherSocial.readOnly, true); assert.equal(teacherSocial.viewerId, null); assert.equal(teacherSocial.gifts.all.length, 2);
  assert.equal(teacherSocial.trades.open.length, 1);
  success(await f.call('teacher', { action: 'deleteMember', playerId: bob.playerId }, room.token), f);
  const after = success(await f.call('social', undefined, alice.token), f).social;
  assert.equal(after.trades.open.length, 0); assert.equal(after.gifts.outbox[0].toNickname, '떠난 친구');
  assert.equal((await f.call('trade/accept', socialRequest({ tradeId: listing.result.id }), alice.token)).data.code, 'TRADE_NOT_FOUND');
  const refunded = success(await f.call('gift/cancel', socialRequest({ giftId: sent.result.id }), alice.token), f);
  assert.equal(refunded.nation.resources.wood, 122);
  success(await f.call('teacher', { action: 'deleteMember', playerId: carol.playerId }, room.token), f);
  const preserved = success(await f.call('gift/claim', socialRequest({ giftId: otherGift.result.id }), alice.token), f);
  assert.equal(preserved.nation.resources.wood, 132); assert.equal(preserved.social.gifts.inbox[0].fromNickname, '떠난 친구');
});

test('server saves earned daily rewards, milestones, expanded land and merchant trades with CAS and no trusted client rewards', async (t) => {
  const data = { ...fixture, questions: [...fixture.questions, ...Array.from({ length: 4 }, (_, i) => ({ ...fixture.questions[0], id: `extra-${i}`, era: 0 }))] };
  const f = setup(t, data); const room = await f.room(); const pupil = await f.join(room);
  for (const payload of [
    { type: 'expandLand', landLevel: 3, resources: { wood: 9999, grain: 9999 } },
    { type: 'claimDailyTask', taskId: 'quiz3', completed: true, reward: { wood: 99999 } },
    { type: 'claimMilestone', milestoneId: 'quiz12', mastered: data.questions.map(question => question.id) },
  ]) assert.equal((await f.call('action', payload, pupil.token)).status, 400);
  const questions = data.questions.filter(question => question.era === 0);
  for (const question of questions) {
    const challenge = success(await f.call('question', { questionId: question.id }, pupil.token), f);
    success(await f.call('answer', { challengeId: challenge.challengeId, choice: 0 }, pupil.token), f);
  }
  const beforeDaily = storedNation(f, pupil);
  const daily = await Promise.all([
    f.call('action', { type: 'claimDailyTask', taskId: 'quiz3', reward: { wood: 9999 }, day: '2099-01-01' }, pupil.token),
    f.call('action', { type: 'claimDailyTask', taskId: 'quiz3' }, pupil.token),
  ]);
  assert.equal(daily.filter(result => result.status === 200).length, 1);
  assert.ok(daily.filter(result => result.status !== 200).every(result => [400, 409].includes(result.status)));
  assert.equal(storedNation(f, pupil).resources.wood, beforeDaily.resources.wood + 24);
  const goalBefore = storedNation(f, pupil);
  const milestone = success(await f.call('action', { type: 'claimMilestone', milestoneId: 'quiz12', reward: { summon: 999 } }, pupil.token), f);
  assert.equal(milestone.nation.resources.summon, goalBefore.resources.summon + 2);
  assert.equal((await f.call('action', { type: 'claimMilestone', milestoneId: 'quiz12' }, pupil.token)).status, 400);
  const landBefore = storedNation(f, pupil);
  const expanded = await Promise.all([
    f.call('action', { type: 'expandLand', landLevel: 3 }, pupil.token),
    f.call('action', { type: 'expandLand' }, pupil.token),
  ]);
  assert.equal(expanded.filter(result => result.status === 200).length, 1);
  assert.equal(storedNation(f, pupil).landLevel, 1);
  assert.equal(storedNation(f, pupil).resources.wood, landBefore.resources.wood - 240);
  assert.equal(storedNation(f, pupil).resources.grain, landBefore.resources.grain - 160);
  const outer = success(await f.call('action', { type: 'build', buildingId: 'hut', x: 10, y: 10 }, pupil.token), f);
  assert.ok(outer.nation.buildings.some(building => building.x === 10 && building.y === 10));
  assert.equal((await f.call('action', { type: 'build', buildingId: 'hut', x: 11, y: 10 }, pupil.token)).status, 400);
  const merchantBefore = storedNation(f, pupil);
  const traded = success(await f.call('action', { type: 'tradeMerchant', offerId: 'wood-grain', give: { wood: 0 }, receive: { grain: 9999 }, count: 0 }, pupil.token), f);
  assert.equal(traded.nation.resources.wood, merchantBefore.resources.wood - 20);
  assert.equal(traded.nation.resources.grain, merchantBefore.resources.grain + 12);
  assert.equal(traded.nation.merchantDaily.count, 1);
  for (let i = 0; i < 4; i++) success(await f.call('action', { type: 'tradeMerchant', offerId: 'wood-grain' }, pupil.token), f);
  assert.equal((await f.call('action', { type: 'tradeMerchant', offerId: 'wood-grain', day: '2099-01-01', count: 0 }, pupil.token)).status, 400);
  const resumed = await f.join(room);
  assert.equal(resumed.nation.landLevel, 1); assert.equal(resumed.nation.merchantDaily.count, 5);
  assert.deepEqual(resumed.nation.dailyTasks.claimed, ['quiz3']); assert.deepEqual(resumed.nation.milestonesClaimed, ['quiz12']);
  assert.equal(resumed.nation.mastered.length, 12); assert.equal(resumed.nation.xp, 240);
  for (const type of ['expandLand', 'claimDailyTask', 'claimMilestone', 'tradeMerchant']) assert.equal((await f.call('action', { type }, room.token)).status, 403);
});

test('a failed response after an escrow commit can be retried with the same request ID without another debit', async (t) => {
  const f = setup(t); const room = await f.room(); const seller = await f.join(room, '파는친구');
  const prepare = f.db.prepare.bind(f.db); let failOnce = true;
  f.db.prepare = sql => {
    const statement = prepare(sql);
    if (sql.startsWith('SELECT t.* FROM trade_offers')) {
      const all = statement.all;
      statement.all = async function () { if (failOnce) { failOnce = false; throw new Error('Fixture response-read failure after commit'); } return all.call(this); };
    }
    return statement;
  };
  const payload = socialRequest({ giveResource: 'wood', giveAmount: 20, wantResource: 'grain', wantAmount: 10 });
  const interrupted = await f.call('trade/create', payload, seller.token);
  assert.equal(interrupted.status, 500);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS n FROM trade_offers').get().n, 1);
  assert.equal(storedNation(f, seller).resources.wood, 80);
  const retried = success(await f.call('trade/create', payload, seller.token), f);
  assert.equal(retried.result.replayed, true); assert.equal(retried.nation.resources.wood, 80);
  assert.equal(retried.social.trades.open.length, 1); assert.equal(retried.social.trades.limits.createdToday, 1);
});

test('unclaimed gifts and seller settlements stay reachable beyond one hundred completed history entries', async (t) => {
  const f = setup(t); const room = await f.room(); const alice = await f.join(room, '해님이'); const bob = await f.join(room, '달님이');
  const sent = await gift(f, alice, bob); const listed = await offer(f, alice);
  success(await f.call('trade/accept', socialRequest({ tradeId: listed.result.id }), bob.token), f);
  const ancient = 1800000000000 - 120 * 86400000;
  f.db.sql.prepare('UPDATE resource_gifts SET created_at = ?, created_day = ? WHERE id = ?').run(ancient, new Date(ancient).toISOString().slice(0, 10), sent.result.id);
  f.db.sql.prepare('UPDATE trade_offers SET created_at = ?, created_day = ? WHERE id = ?').run(ancient, new Date(ancient).toISOString().slice(0, 10), listed.result.id);
  const seedGift = f.db.sql.prepare(`INSERT INTO resource_gifts (id, room_id, from_player_id, to_player_id, from_nickname, to_nickname, from_nation_name, to_nation_name, resource, amount, status, created_day, created_at, claimed_at, last_mutation)
    SELECT ?, room_id, from_player_id, to_player_id, from_nickname, to_nickname, from_nation_name, to_nation_name, resource, amount, 'claimed', ?, ?, ?, ? FROM resource_gifts WHERE id = ?`);
  const seedTrade = f.db.sql.prepare(`INSERT INTO trade_offers (id, room_id, seller_id, seller_nickname, seller_nation_name, give_resource, give_amount, want_resource, want_amount, status, created_day, created_at, cancelled_at, last_mutation)
    SELECT ?, room_id, seller_id, seller_nickname, seller_nation_name, give_resource, give_amount, want_resource, want_amount, 'cancelled', ?, ?, ?, ? FROM trade_offers WHERE id = ?`);
  for (let i = 1; i <= 100; i++) {
    const timestamp = ancient + i * 86400000; const day = new Date(timestamp).toISOString().slice(0, 10);
    seedGift.run(crypto.randomUUID().replaceAll('-', ''), day, timestamp, timestamp, 'fixture', sent.result.id);
    seedTrade.run(crypto.randomUUID().replaceAll('-', ''), day, timestamp, timestamp, 'fixture', listed.result.id);
  }
  const incoming = success(await f.call('social', undefined, bob.token), f).social;
  assert.equal(incoming.gifts.inbox.length, 100); assert.equal(incoming.gifts.inbox[0].id, sent.result.id);
  const outgoing = success(await f.call('social', undefined, alice.token), f).social;
  assert.equal(outgoing.gifts.outbox[0].id, sent.result.id); assert.equal(outgoing.trades.mine[0].id, listed.result.id);
  success(await f.call('gift/claim', socialRequest({ giftId: sent.result.id }), bob.token), f);
  success(await f.call('trade/claim', socialRequest({ tradeId: listed.result.id }), alice.token), f);
});

test('review issuance prioritizes unrewarded Korean-day questions while preserving issued and explicitly requested challenges', async (t) => {
  const f = setup(t); const room = await f.room(); const pupil = await f.join(room);
  const koreaNow = Date.now() + 9 * 60 * 60 * 1000;
  const today = new Date(koreaNow).toISOString().slice(0, 10); const yesterday = new Date(koreaNow - 86400000).toISOString().slice(0, 10);
  seedNation(f, pupil, state => {
    state.mastered = fixture.questions.filter(question => question.era === 0).map(question => question.id); state.xp = state.mastered.length * 20;
    state.attempts = Object.fromEntries(state.mastered.map(id => [id, { count: 1, wrong: 0, correct: 1, lastRewardDay: id === 'test-q0' ? yesterday : today }]));
  });
  const issued = success(await f.call('question', { day: '2099-01-01' }, pupil.token), f);
  assert.equal(issued.question.id, 'test-q0');
  const repeated = success(await f.call('question', { questionId: 'test-q1' }, pupil.token), f);
  assert.equal(repeated.challengeId, issued.challengeId);
  const reviewed = success(await f.call('answer', { challengeId: issued.challengeId, choice: 0 }, pupil.token), f);
  assert.equal(reviewed.result.rewardType, 'review'); assert.equal(reviewed.nation.xp, 160);
  const requested = success(await f.call('question', { questionId: 'test-q1' }, pupil.token), f);
  assert.equal(requested.question.id, 'test-q1');
  assert.equal(success(await f.call('answer', { challengeId: requested.challengeId, choice: 0 }, pupil.token), f).result.rewardType, 'none');
  const available = success(await f.call('question', {}, pupil.token), f);
  assert.ok(fixture.questions.filter(question => question.era === 0).some(question => question.id === available.question.id));
});

test('treasure abilities apply to existing owned gear and exhibits through real server actions without trusting client bonus fields', async (t) => {
  const { default: data } = await import('../lib/game-data.mjs');
  const f = setup(t, data), room = await f.room();
  const alice = await f.join(room, '보물탐험가'), bob = await f.join(room, '이웃탐험가');
  seedNation(f, alice, state => {
    state.treasures = ['treasure-bipa', 'treasure-misongri', 'treasure-stone-knife'].map(id => ({id, foundAt:state.createdAt}));
    state.avatar.equipment.hand = 'treasure-bipa';
    state.exhibits = ['treasure-bipa', 'treasure-misongri', 'treasure-stone-knife'];
  }, data);
  const saved = storedNation(f, alice), originalResources = {...saved.resources};
  const loaded = success(await f.call('me', undefined, alice.token), f);
  assert.deepEqual(loaded.nation, saved, 'loading must not rewrite an existing nation for computed abilities');
  assert.equal(engine.getAvatarProfile(loaded.nation, data).skills.build, 6);
  assert.equal(engine.getScore(loaded.nation, data).exhibitCulture, 21);
  assert.deepEqual(loaded.nation.resources, originalResources, 'display alone cannot generate income');

  const visited = success(await f.call(`visit/${alice.playerId}`, undefined, bob.token), f);
  assert.equal(visited.nation.avatarProfile.skills.build, 6);
  assert.equal(visited.score.exhibitCulture, 21);
  assert.equal(Object.hasOwn(visited.nation, 'attempts'), false);
  assert.equal(Object.hasOwn(visited.nation, 'mastered'), false);
  assert.equal(engine.getAvatarProfile(storedNation(f, bob), data).skills.build, 3, 'visiting does not copy abilities');
  const forgedEquipment = await f.call('action', {type:'equipTreasure', treasureId:'treasure-bipa', slot:'hand', equipmentSkills:{build:99}}, bob.token);
  assert.equal(forgedEquipment.status, 400);

  const question = data.questions.find(q => q.era === 0);
  const challenge = success(await f.call('question', {questionId:question.id}, alice.token), f);
  const answer = success(await f.call('answer', {challengeId:challenge.challengeId, choice:question.answer, treasureReward:{grain:999, xp:999}, bonuses:{grainBonus:999}}, alice.token), f);
  assert.deepEqual(answer.result.treasureReward, {grain:3});
  const baseline = {wood:14, grain:12, summon:1, excavation:1, xp:20};
  const currency = data.eras.find(e => e.id === 0).currency;
  baseline[currency] = (baseline[currency] || 0) + 8;
  assert.equal(answer.result.reward.grain, baseline.grain + 3);
  assert.equal(answer.result.reward.xp, 20);
  assert.equal(answer.result.reward.summon, 1);
  assert.equal(answer.result.reward.excavation, 1);
  assert.equal(answer.nation.xp, 20);
  const replay = await f.call('answer', {challengeId:challenge.challengeId, choice:question.answer}, alice.token);
  assert.equal(replay.status, 409);
  assert.deepEqual(storedNation(f, alice), answer.nation);

  const built = success(await f.call('action', {type:'build',buildingId:'hut',x:1,y:1,characterId:'avatar',cost:{wood:0,grain:0},treasureDiscountPercent:99}, alice.token), f);
  assert.deepEqual(built.result.cost, {wood:15,grain:7});
  assert.equal(built.nation.resources.wood, answer.nation.resources.wood - 15);
  assert.equal(built.nation.resources.grain, answer.nation.resources.grain - 7);
  assert.deepEqual(built.result.building.paidCost, built.result.cost);
  const resumed = await f.join(room, '보물탐험가');
  assert.deepEqual(resumed.nation, storedNation(f, alice));
  assert.equal(engine.getAvatarProfile(resumed.nation, data).skills.build, 6);
  for (const field of ['equipmentSkills','treasureReward','bonuses','treasureEffects']) assert.equal(Object.hasOwn(resumed.nation, field), false);
});

test('displayed trade treasures improve only the NPC merchant and preserve player gift amounts', async (t) => {
  const { default: data } = await import('../lib/game-data.mjs');
  const f = setup(t, data), room = await f.room('보물 교역 교실', {startEra:6});
  const alice = await f.join(room, '교역탐험가'), bob = await f.join(room, '받는탐험가');
  for (const pupil of [alice,bob]) seedNation(f, pupil, state => {
    state.treasures = [{id:'treasure-sangpyeong-coin',foundAt:state.createdAt}];
    state.exhibits = ['treasure-sangpyeong-coin',null,null];
  }, data);
  const before = storedNation(f, alice);
  const traded = success(await f.call('action', {type:'tradeMerchant',offerId:'wood-grain',give:{wood:0},receive:{grain:999},treasureBonus:999}, alice.token), f);
  assert.deepEqual(traded.result.give, {wood:20});
  assert.deepEqual(traded.result.receive, {grain:15});
  assert.equal(traded.nation.resources.wood, before.resources.wood - 20);
  assert.equal(traded.nation.resources.grain, before.resources.grain + 15);
  assert.equal(traded.nation.merchantDaily.count, 1);
  assert.equal(traded.nation.era, 6);
  assert.equal(traded.nation.xp, before.xp);
  const bobBefore = storedNation(f, bob);
  const sent = success(await f.call('gift/send', socialRequest({toPlayerId:bob.playerId,resource:'grain',amount:20,treasureBonus:999}), alice.token), f);
  const received = success(await f.call('gift/claim', socialRequest({giftId:sent.result.id,treasureBonus:999}), bob.token), f);
  assert.equal(received.nation.resources.grain, bobBefore.resources.grain + 20);
});

test('current-era collection rules are enforced on raw HTTP requests and the departure endpoint exposes only aggregate counts', async t => {
  const {default: data} = await import('../lib/game-data.mjs');
  const f = setup(t, data), room = await f.room('현재 시대 탐험', {startEra: 2}), pupil = await f.join(room);
  const before = storedNation(f, pupil);
  for (const type of ['summon', 'excavate']) for (const era of [0, 1, 3, '2']) {
    const rejected = await f.call('action', {type, era}, pupil.token);
    assert.equal(rejected.status, 400);
    assert.deepEqual(storedNation(f, pupil), before);
  }
  const counts = success(await f.call('era-departure', undefined, pupil.token), f).departureInfo;
  assert.equal(counts.era, 2);
  assert.equal(counts.characters.remaining, data.characters.filter(item => item.era === 2).length);
  assert.equal(counts.treasures.remaining, 5);
  assert.equal(JSON.stringify(counts).includes('jangbogo'), false);
  assert.equal((await f.call('era-departure', undefined, room.token)).status, 403);
  const drawn = success(await f.call('action', {type: 'summon', era: 2}, pupil.token), f);
  assert.equal(drawn.result.character.era, 2);
});

test('production uses one selected building and real learning, retains its budget, blocks duplicates and survives login', async t => {
  const f = setup(t), room = await f.room('제작 검증 교실'), pupil = await f.join(room);
  const before = storedNation(f, pupil);
  const started = success(await f.call('action', {type: 'startProduction', recipeId: 'harvest', buildingUid: 'b2', cost: {}, output: {grain: 9999}}, pupil.token), f);
  assert.deepEqual(started.result.cost, {wood: 6, grain: 6});
  const orderId = started.result.orderId;
  assert.equal((await f.call('action', {type: 'claimProduction', orderId}, pupil.token)).status, 400);
  assert.equal((await f.call('action', {type: 'remove', uid: 'b2'}, pupil.token)).status, 400);
  assert.equal((await f.call('action', {type: 'startProduction', recipeId: 'harvest', buildingUid: 'b2'}, pupil.token)).status, 400);
  const rewards = {};
  for (let i = 0; i < 3; i++) {
    const q = fixture.questions[i];
    const challenge = success(await f.call('question', {questionId: q.id}, pupil.token), f);
    const earned = success(await f.call('answer', {challengeId: challenge.challengeId, choice: q.answer, productionProgress: {ready: true}}, pupil.token), f);
    assert.equal(earned.result.productionProgress.progress, i + 1);
    assert.equal(earned.result.productionProgress.deferredWood, 4);
    for (const [key, value] of Object.entries(earned.result.reward)) rewards[key] = (rewards[key] || 0) + value;
    assert.equal((await f.call('answer', {challengeId: challenge.challengeId, choice: q.answer}, pupil.token)).status, 409);
  }
  const ready = storedNation(f, pupil);
  assert.equal(ready.production.order.status, 'ready');
  const replayChallenge = success(await f.call('question', {questionId: fixture.questions[0].id}, pupil.token), f);
  const repeat = success(await f.call('answer', {challengeId: replayChallenge.challengeId, choice: 0}, pupil.token), f);
  assert.equal(repeat.result.rewardType, 'none');
  assert.equal(repeat.result.productionProgress.progressed, false);
  const claimed = success(await f.call('action', {type: 'claimProduction', orderId, reward: {grain: 9999}}, pupil.token), f);
  assert.deepEqual(claimed.result.reward, {grain: 24});
  assert.equal(claimed.nation.resources.wood, before.resources.wood - 6 + rewards.wood);
  assert.equal(claimed.nation.resources.grain, before.resources.grain - 6 + rewards.grain + 24);
  const expectedTotal = before.resources.wood + before.resources.grain + rewards.wood + rewards.grain + 12;
  assert.equal(claimed.nation.resources.wood + claimed.nation.resources.grain, expectedTotal, '12 deferred wood is returned through production, never duplicated');
  const saved = storedNation(f, pupil);
  assert.equal((await f.call('action', {type: 'claimProduction', orderId}, pupil.token)).status, 400);
  assert.equal((await f.call('action', {type: 'cancelProduction', orderId}, pupil.token)).status, 400);
  assert.deepEqual(storedNation(f, pupil), saved);
  assert.deepEqual((await f.join(room)).nation, saved);
});

test('production and development CAS conflicts cannot debit a stale nation or claim twice', async t => {
  const f = setup(t), room = await f.room('동시 작업 검증'), pupil = await f.join(room);
  let before = storedNation(f, pupil);
  f.db.beforeRun = () => f.db.sql.prepare('UPDATE players SET version = version + 1 WHERE id = ?').run(pupil.playerId);
  assert.equal((await f.call('action', {type: 'startProduction', recipeId: 'harvest', buildingUid: 'b2'}, pupil.token)).status, 409);
  assert.deepEqual(storedNation(f, pupil), before);
  f.db.beforeRun = () => f.db.sql.prepare('UPDATE players SET version = version + 1 WHERE id = ?').run(pupil.playerId);
  assert.equal((await f.call('action', {type: 'investDevelopment', trackId: 'culture'}, pupil.token)).status, 409);
  assert.deepEqual(storedNation(f, pupil), before);
  const invested = success(await f.call('action', {type: 'investDevelopment', trackId: 'culture', level: 3, cost: {}}, pupil.token), f);
  assert.equal(invested.nation.development.levels.culture, 1);
  assert.deepEqual(invested.result.cost, {wood: 50, grain: 30});
  assert.equal(invested.nation.resources.wood, before.resources.wood - 50);
  assert.equal(invested.nation.resources.grain, before.resources.grain - 30);
  before = storedNation(f, pupil);
  assert.equal((await f.call('action', {type: 'investDevelopment', trackId: 'culture'}, pupil.token)).status, 400, 'next stage stays era-gated');
  assert.deepEqual(storedNation(f, pupil), before);
});

test('hidden mission discovery is a surprise and manual rewards recheck buildings and commit with a permanent CAS-protected receipt', async t => {
  const {default: data} = await import('../lib/game-data.mjs');
  const f = setup(t, data), room = await f.room('깜짝 마을 교실'), pupil = await f.join(room);
  const missionId = 'hidden-v1-ancient-village';
  assert.deepEqual(engine.getHiddenMissionStatus(storedNation(f, pupil), data), []);
  const before = storedNation(f, pupil);
  assert.equal((await f.call('action', {type: 'claimHiddenMission', missionId, buildings: ['hut', 'farm', 'dolmen', 'bronze'], reward: {wood: 9999}}, pupil.token)).status, 400);
  assert.deepEqual(storedNation(f, pupil), before);
  seedNation(f, pupil, state => {
    state.resources.wood = 1000; state.resources.grain = 1000;
    state.characters.push({id: 'dangun', copies: 1, level: 1});
  }, data);
  const partial = success(await f.call('action', {type: 'build', buildingId: 'dolmen', x: 0, y: 0, characterId: 'dangun'}, pupil.token), f);
  assert.deepEqual(partial.result.hiddenMissionDiscovered, []);
  assert.deepEqual(engine.getHiddenMissionStatus(partial.nation, data), []);
  const last = success(await f.call('action', {type: 'build', buildingId: 'bronze', x: 1, y: 0, characterId: 'dangun'}, pupil.token), f);
  assert.equal(last.result.hiddenMissionDiscovered.length, 1);
  assert.equal(last.result.hiddenMissionDiscovered[0].id, missionId);
  assert.deepEqual(last.nation.resources, {...partial.nation.resources, wood: partial.nation.resources.wood - last.result.cost.wood, grain: partial.nation.resources.grain - last.result.cost.grain}, 'discovery does not automatically credit its gift');
  const removed = success(await f.call('action', {type: 'remove', uid: last.result.building.uid}, pupil.token), f);
  assert.equal((await f.call('action', {type: 'claimHiddenMission', missionId}, pupil.token)).status, 400);
  assert.deepEqual(storedNation(f, pupil), removed.nation);
  const rebuilt = success(await f.call('action', {type: 'build', buildingId: 'bronze', x: 1, y: 0, characterId: 'dangun'}, pupil.token), f);
  assert.deepEqual(rebuilt.result.hiddenMissionDiscovered, [], 'a rebuilt arrangement does not announce a second discovery');
  const winner = structuredClone(rebuilt.nation), receipt = engine.claimHiddenMission(winner, {missionId}, data);
  assert.equal(receipt.ok, true);
  f.db.beforeRun = () => f.db.sql.prepare('UPDATE players SET nation_json = ?, version = version + 1 WHERE id = ?').run(JSON.stringify(winner), pupil.playerId);
  assert.equal((await f.call('action', {type: 'claimHiddenMission', missionId}, pupil.token)).status, 409, 'a racing winner owns the one receipt');
  assert.deepEqual(storedNation(f, pupil), winner);
  assert.equal((await f.call('action', {type: 'claimHiddenMission', missionId, reward: {wood: 9999}}, pupil.token)).status, 400);
  assert.deepEqual(storedNation(f, pupil), winner);
  assert.deepEqual((await f.join(room)).nation, winner);
});

test('walking choices persist through HTTP login and public visits show only the selected owned people and development aggregate', async t => {
  const {default: data} = await import('../lib/game-data.mjs');
  const f = setup(t, data), room = await f.room('산책 교실'), alice = await f.join(room), bob = await f.join(room, '친구');
  seedNation(f, alice, state => {state.characters.push({id: 'wiman', copies: 1, level: 1});}, data);
  const before = storedNation(f, alice);
  const changed = success(await f.call('action', {type: 'setVillageCharacters', characterIds: ['wiman']}, alice.token), f);
  assert.deepEqual(changed.nation.villageCharacterIds, ['wiman']);
  assert.equal(changed.nation.activeCharacterId, before.activeCharacterId);
  assert.deepEqual(changed.nation.resources, before.resources);
  assert.deepEqual((await f.join(room)).nation.villageCharacterIds, ['wiman']);
  const visit = success(await f.call(`visit/${alice.playerId}`, undefined, bob.token), f).nation;
  assert.deepEqual(visit.villageCharacterIds, ['wiman']);
  assert.deepEqual(visit.characters.map(item => item.id), ['wiman']);
  assert.equal(visit.developmentVisualLevel, 0);
  for (const key of ['resources', 'production', 'hiddenMissions', 'development', 'attempts', 'dailyTasks', 'merchantDaily']) assert.equal(Object.hasOwn(visit, key), false, key);
  assert.equal((await f.call('action', {type: 'setVillageCharacters', characterIds: ['sejong']}, alice.token)).status, 400);
  assert.equal((await f.call('action', {type: 'setVillageCharacters', characterIds: ['wiman', 'wiman']}, alice.token)).status, 400);
  assert.deepEqual(storedNation(f, alice), changed.nation);
  const empty = success(await f.call('action', {type: 'setVillageCharacters', characterIds: []}, alice.token), f);
  assert.deepEqual(empty.nation.villageCharacterIds, []);
  assert.equal(empty.nation.activeCharacterId, before.activeCharacterId);
});

test('an old active expedition recovers only its missing past artifact through real learning and CAS-protected stamp consumption', async t => {
  const {default: data} = await import('../lib/game-data.mjs');
  const {SCENARIOS} = await import('../public/game/scenario-data.mjs');
  const f = setup(t, data), room = await f.room('기존 원정 보호', {startEra: 4}), pupil = await f.join(room);
  const old = storedNation(f, pupil);
  delete old.scenarioAccess; // A legacy save predates the permanent access book.
  for (const scenario of SCENARIOS.slice(0, 2)) {
    old.scenarioProgress[scenario.id] = {startedAt: old.createdAt, claimedAt: old.createdAt};
    old.scenarioRewards.push(scenario.rewardId);
  }
  old.scenarioProgress['goryeo-artisans'] = {startedAt: old.createdAt, claimedAt: null};
  old.treasures = data.treasures.filter(item => item.era === 3).slice(0, 2).map(item => ({id: item.id, foundAt: old.createdAt}));
  delete old.legacyScenarioResearch;
  f.db.sql.prepare('UPDATE players SET nation_json = ? WHERE id = ?').run(JSON.stringify(old), pupil.playerId);
  const reloaded = success(await f.call('me', undefined, pupil.token), f).nation;
  assert.deepEqual(reloaded.legacyScenarioResearch.entitlements, ['goryeo-artisans']);
  assert.deepEqual(storedNation(f, pupil), old, 'a read creates no production database mutation');
  assert.equal((await f.call('action', {type: 'excavate', era: 3}, pupil.token)).status, 400);
  for (const q of data.questions.filter(item => item.era === 3).slice(0, 3)) {
    const challenge = success(await f.call('question', {questionId: q.id}, pupil.token), f);
    const result = success(await f.call('answer', {challengeId: challenge.challengeId, choice: q.answer, scenarioResearchProgress: {ready: true}}, pupil.token), f);
    assert.equal(result.result.scenarioResearchProgress.progressed, true);
    assert.equal((await f.call('answer', {challengeId: challenge.challengeId, choice: q.answer}, pupil.token)).status, 409);
  }
  const ready = storedNation(f, pupil), winner = structuredClone(ready);
  const receipt = engine.claimScenarioResearch(winner, {scenarioId: 'goryeo-artisans'}, data);
  assert.equal(receipt.ok, true);
  f.db.beforeRun = () => f.db.sql.prepare('UPDATE players SET nation_json = ?, version = version + 1 WHERE id = ?').run(JSON.stringify(winner), pupil.playerId);
  assert.equal((await f.call('action', {type: 'claimScenarioResearch', scenarioId: 'goryeo-artisans', era: 0, treasureId: 'treasure-hunminjeongeum', cost: {}}, pupil.token)).status, 409);
  assert.deepEqual(storedNation(f, pupil), winner);
  assert.equal(winner.treasures.length, ready.treasures.length + 1);
  assert.equal(winner.resources.excavation, ready.resources.excavation - 3);
  assert.deepEqual(winner.scenarioProgress, old.scenarioProgress);
  assert.deepEqual(winner.scenarioRewards, old.scenarioRewards);
  assert.equal((await f.call('action', {type: 'claimScenarioResearch', scenarioId: 'goryeo-artisans'}, pupil.token)).status, 400);
  assert.deepEqual(storedNation(f, pupil), winner);
  assert.deepEqual((await f.join(room)).nation, winner);
  const friend = await f.join(room, '원정 방문 친구');
  const visit = success(await f.call(`visit/${pupil.playerId}`, undefined, friend.token), f).nation;
  assert.equal(Object.hasOwn(visit, 'scenarioProgress'), false);
  assert.equal(Object.hasOwn(visit, 'scenarioRewards'), false);
  assert.deepEqual(visit.publicScenarioRewardIds, old.scenarioRewards);
  const {worldScenarioFlags,earnedScenarioRewards} = await import('../public/game/scenario-world.mjs');
  assert.equal(earnedScenarioRewards(visit).length, 2);
  assert.match(worldScenarioFlags({originX: 300, height: 600}, visit), /scenario-world-flags/);
});

test('village theme choices require actual owned landmarks, persist after removal, and expose only development aggregates', async t => {
  const {default: data} = await import('../lib/game-data.mjs');
  const f = setup(t, data), room = await f.room('풍경 선택 교실', {startEra: 2}), alice = await f.join(room), bob = await f.join(room, '방문 친구');
  const before = storedNation(f, alice);
  assert.equal((await f.call('action', {type: 'setVillageTheme', themeId: 'goguryeo'}, alice.token)).status, 400);
  assert.deepEqual(storedNation(f, alice), before);
  seedNation(f, alice, state => {
    state.buildings.push({id: 'gwanggaeto-stele', uid: `b${state.nextBuildingId++}`, x: 0, y: 0, level: 1, paidCost: {}});
    state.development.levels = {agriculture: 2, technology: 1, culture: 1};
  }, data);
  const selected = success(await f.call('action', {type: 'setVillageTheme', themeId: 'goguryeo', buildings: ['harbor']}, alice.token), f);
  assert.equal(selected.nation.villageThemeId, 'goguryeo');
  assert.equal(selected.result.villageIdentity.effectiveThemeId, 'goguryeo');
  const visit = success(await f.call(`visit/${alice.playerId}`, undefined, bob.token), f).nation;
  assert.equal(visit.villageThemeId, 'goguryeo');
  assert.deepEqual(visit.villageDevelopmentLevels, {agriculture: 2, technology: 1, culture: 1});
  for (const key of ['resources', 'development', 'production', 'legacyScenarioResearch']) assert.equal(Object.hasOwn(visit, key), false);
  const uid = selected.nation.buildings.find(item => item.id === 'gwanggaeto-stele').uid;
  const removed = success(await f.call('action', {type: 'remove', uid}, alice.token), f);
  assert.equal(removed.nation.villageThemeId, 'goguryeo');
  assert.equal(engine.getVillageIdentity(removed.nation, data).effectiveThemeId, 'base');
  assert.equal(engine.validateNation(removed.nation, data).ok, true);
});

test('learning tracks keep open questions separate and exploration rewards cannot be forged or replayed',async(t)=>{
  const data=structuredClone(fixture);data.questions[0].difficulty='advanced';
  data.questions.push({id:'extra-q',era:0,prompt:'생활 속 까닭을 생각해요.',choices:['맞는 까닭','다른 까닭','다른 쓰임','다른 변화'],answer:0,explanation:'생활의 변화를 살펴요.',hint:'함께 살아가는 모습을 생각해요.',difficulty:'basic',learningTrack:'exploration',rewardProfile:'exploration',source:{label:'시험자료',url:'https://example.org/history'}});
  const f=setup(t,data),room=await f.room(),pupil=await f.join(room);
  const basic=success(await f.call('question',{era:0},pupil.token),f);
  assert.notEqual(basic.question.id,'test-q0','unlearned basic questions take priority over detailed advanced questions');
  assert.notEqual(basic.question.id,'extra-q');assert.equal(basic.question.learningTrack,'basic');
  const extra=success(await f.call('question',{era:0,learningTrack:'exploration'},pupil.token),f);
  assert.equal(extra.question.id,'extra-q');assert.equal(extra.question.hint,data.questions.at(-1).hint);
  assert.equal(Object.hasOwn(extra.question,'answer'),false);assert.equal(Object.hasOwn(extra.question,'explanation'),false);
  const resumed=success(await f.call('question',{era:0},pupil.token),f);assert.equal(resumed.challengeId,basic.challengeId);
  const before=storedNation(f,pupil),answer=success(await f.call('answer',{challengeId:extra.challengeId,choice:0,reward:{wood:99999},rewardProfile:'standard'},pupil.token),f);
  assert.deepEqual(answer.result.reward,{xp:6});assert.deepEqual(answer.nation.resources,before.resources);
  assert.equal(answer.nation.mastered.filter(id=>id==='extra-q').length,1);
  assert.equal((await f.call('answer',{challengeId:extra.challengeId,choice:0},pupil.token)).status,409);
  const repeated=success(await f.call('question',{era:0,learningTrack:'exploration'},pupil.token),f);
  const duplicate=success(await f.call('answer',{challengeId:repeated.challengeId,choice:0},pupil.token),f);
  assert.deepEqual(duplicate.result.reward,{});assert.equal(duplicate.nation.xp,answer.nation.xp);
  assert.equal((await f.call('question',{era:0,learningTrack:'admin'},pupil.token)).status,400);
  const friend=await f.join(room,'가상 친구');const visit=success(await f.call('visit/'+pupil.playerId,undefined,friend.token),f);
  assert.equal(Object.hasOwn(visit.nation,'scenarioAccess'),false);
});

test('unfinished advanced questions never block ordinary spaced review or require an advanced answer for materials',async(t)=>{
  const data=structuredClone(fixture);data.questions[0].difficulty='advanced';
  const f=setup(t,data),room=await f.room(),pupil=await f.join(room);
  seedNation(f,pupil,nation=>{
    nation.mastered=data.questions.filter(q=>q.era===0&&q.difficulty!=='advanced').map(q=>q.id);
    nation.attempts=Object.fromEntries(nation.mastered.map(id=>[id,{count:1,correct:1,wrong:0,lastRewardDay:'2000-01-01'}]));
    nation.xp=nation.mastered.length*20;
  },data);
  const review=success(await f.call('question',{era:0},pupil.token),f);
  assert.notEqual(review.question.id,'test-q0');assert.equal(review.question.difficulty,'basic');
  const advanced=success(await f.call('question',{era:0,questionLevel:'advanced'},pupil.token),f);
  assert.equal(advanced.question.id,'test-q0');assert.equal(advanced.question.difficulty,'advanced');
  const resumed=success(await f.call('question',{era:0},pupil.token),f);assert.equal(resumed.challengeId,review.challengeId);
  const result=success(await f.call('answer',{challengeId:review.challengeId,choice:0},pupil.token),f);
  assert.equal(result.result.rewardType,'review');assert.ok(result.result.reward.wood>0);
});

test('shop HTTP uses server prices, rejects gifted wealth without study, and persists one purchase across retries and login',async(t)=>{
  const {default:data}=await import('../lib/game-data.mjs');
  const f=setup(t,data),room=await f.room(),pupil=await f.join(room);
  seedNation(f,pupil,n=>{n.resources.wood=100000;n.resources.grain=100000;},data);
  assert.equal((await f.call('action',{type:'buyCosmetic',itemId:'e0-accessory',cost:{wood:0}},pupil.token)).status,400);
  seedNation(f,pupil,n=>{
    const questions=data.questions.filter(q=>q.era===0&&q.rewardProfile!=='exploration');
    n.mastered=questions.map(q=>q.id);n.attempts=Object.fromEntries(n.mastered.map(id=>[id,{count:1,correct:1,wrong:0,lastRewardDay:'2026-10-01'}]));
    n.cosmeticStudy={version:1,days:['2026-10-01','2026-10-04','2026-10-07','2026-10-10','2026-10-13','2026-10-16'],today:{day:'2026-10-16',questionIds:n.mastered.slice(0,3)}};
  },data);
  const before=storedNation(f,pupil),results=await Promise.all([
    f.call('action',{type:'buyCosmetic',itemId:'e0-outfit',cost:{wood:0},owned:['e7-pet']},pupil.token),
    f.call('action',{type:'buyCosmetic',itemId:'e0-outfit'},pupil.token),
  ]);
  assert.equal(results.filter(r=>r.status===200).length,1);
  assert.ok(results.every(r=>[200,400,409].includes(r.status)));
  const current=storedNation(f,pupil);assert.equal(current.resources.wood,before.resources.wood-720);assert.equal(current.resources.grain,before.resources.grain-420);assert.deepEqual(current.cosmetics.owned,['e0-outfit']);
  assert.equal((await f.call('action',{type:'buyCosmetic',itemId:'e0-outfit'},pupil.token)).status,400);
  assert.equal((await f.call('action',{type:'equipCosmetic',itemId:'e0-pet',slot:'pet'},pupil.token)).status,400);
  const worn=success(await f.call('action',{type:'equipCosmetic',itemId:'e0-outfit',slot:'outfit'},pupil.token),f);assert.equal(worn.nation.avatarProfile,undefined);assert.equal(worn.result.avatarProfile.cosmetics.outfit,'e0-outfit');
  const again=await f.join(room);assert.deepEqual(again.nation.cosmetics,storedNation(f,pupil).cosmetics);
  const friend=await f.join(room,'가상 친구');const visit=success(await f.call(`visit/${pupil.playerId}`,undefined,friend.token),f).nation;
  assert.deepEqual(visit.cosmetics,{equipped:{outfit:'e0-outfit',accessory:null,pet:null}});assert.equal(Object.hasOwn(visit,'cosmeticStudy'),false);assert.deepEqual(visit.avatarProfile.cosmetics,visit.cosmetics.equipped);
});

test('a stale shop CAS neither subtracts money nor grants an item',async(t)=>{
  const {default:data}=await import('../lib/game-data.mjs');const f=setup(t,data),room=await f.room(),pupil=await f.join(room);
  seedNation(f,pupil,n=>{
    n.resources.wood=100000;n.resources.grain=100000;
    n.mastered=data.questions.filter(q=>q.era===0).slice(0,12).map(q=>q.id);n.attempts=Object.fromEntries(n.mastered.map(id=>[id,{count:1,correct:1,wrong:0,lastRewardDay:'2026-10-01'}]));
    n.cosmeticStudy={version:1,days:['2026-10-01','2026-10-04','2026-10-07'],today:{day:'2026-10-07',questionIds:n.mastered.slice(0,3)}};
  },data);
  const before=storedNation(f,pupil);f.db.beforeRun=()=>f.db.sql.prepare('UPDATE players SET version = version + 1 WHERE id = ?').run(pupil.playerId);
  const stale=await f.call('action',{type:'buyCosmetic',itemId:'e0-accessory'},pupil.token);assert.equal(stale.status,409);assert.deepEqual(storedNation(f,pupil),before);
});

const pausedCode = response => { assert.equal(response.status, 403); assert.equal(response.data.code, 'PLAY_PAUSED'); assert.equal(response.data.nation, undefined); };
const studentRecords = f => Object.fromEntries(['players','sessions','challenges','reactions','resource_gifts','trade_offers','social_requests','class_atlas_maps','class_atlas_slots'].map(table => [table, f.db.sql.prepare(`SELECT * FROM ${table} ORDER BY 1, 2`).all()]));
const pauseInFlight = (f, room) => f.db.sql.prepare('UPDATE rooms SET play_enabled = 0 WHERE code = ?').run(room.room.code);
const setPlay = async (f, room, playEnabled) => success(await f.call('teacher', {action:'setPlayEnabled',playEnabled}, room.token), f);

test('student-use migration adds a default-on field without rewriting existing rooms or nation bytes', t => {
  const sql = new DatabaseSync(':memory:'); t.after(() => sql.close());
  sql.exec('PRAGMA foreign_keys = ON');
  const dir = fileURLToPath(new URL('../drizzle', import.meta.url));
  for (const name of readdirSync(dir).filter(name => /^000[0-4]_.*\.sql$/.test(name)).sort()) sql.exec(readFileSync(`${dir}/${name}`, 'utf8'));
  sql.prepare('INSERT INTO rooms (id,code,name,teacher_pin_hash,teacher_pin_salt,is_open,created_at) VALUES (?,?,?,?,?,?,?)').run('old-room','ABCDEF','기존 학급','hash','salt',0,1);
  const nation = JSON.stringify({ ...engine.createNation({id:'old-player',nickname:'기존 학생',nationName:'기존 나라'}, fixture), untouchedExtra:'이전 긴 기록 '.repeat(4000) });
  sql.prepare('INSERT INTO players (id,room_id,nickname,nickname_key,nation_name,pin_hash,pin_salt,nation_json,version,last_mutation,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run('old-player','old-room','기존 학생','기존 학생','기존 나라','hash','salt',nation,73,'last-marker',10,20);
  sql.prepare('INSERT INTO sessions VALUES (?,?,?,?,?,?)').run('tokenhash','old-room','old-player','student',1,999);
  sql.prepare('INSERT INTO challenges VALUES (?,?,?,?,?,?,?)').run('old-challenge','old-room','old-player','test-q0',1,999,null);
  const before = Object.fromEntries(['rooms','players','sessions','challenges'].map(table => [table,sql.prepare(`SELECT * FROM ${table}`).all()]));
  const schemas = sql.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name != 'rooms' ORDER BY name").all();
  sql.exec(readFileSync(`${dir}/0005_student_play_access.sql`,'utf8'));
  const afterRoom = {...sql.prepare('SELECT * FROM rooms').get()}; assert.equal(afterRoom.play_enabled,1); delete afterRoom.play_enabled;
  assert.deepEqual(afterRoom,{...before.rooms[0]}); assert.equal(afterRoom.is_open,0);
  for (const table of ['players','sessions','challenges']) assert.deepEqual(sql.prepare(`SELECT * FROM ${table}`).all(),before[table]);
  assert.deepEqual(sql.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name != 'rooms' ORDER BY name").all(),schemas);
  assert.deepEqual(sql.prepare('PRAGMA foreign_key_check').all(),[]); assert.equal(sql.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
});

test('teacher play switch is explicit, idempotent, private to its classroom, and independent of join lock', async t => {
  const f=setup(t),room=await f.room(),other=await f.room('다른 교실'),pupil=await f.join(room),outsider=await f.join(other);
  assert.equal(room.settings.playEnabled,true); assert.equal(room.room.playEnabled,true);
  assert.equal((await f.call('teacher',{action:'setPlayEnabled',playEnabled:false})).status,401);
  assert.equal((await f.call('teacher',{action:'setPlayEnabled',playEnabled:false},pupil.token)).data.code,'TEACHER_REQUIRED');
  for(const playEnabled of [undefined,null,0,1,'false']) assert.equal((await f.call('teacher',{action:'setPlayEnabled',playEnabled},room.token)).data.code,'INVALID_PLAY_ENABLED');
  const before=studentRecords(f); const off=await setPlay(f,room,false); assert.equal(off.settings.playEnabled,false); assert.equal(off.settings.joinOpen,true);
  assert.equal((await setPlay(f,room,false)).settings.playEnabled,false); assert.deepEqual(studentRecords(f),before);
  assert.equal(success(await f.call('me',undefined,outsider.token),f).settings.playEnabled,true);
  assert.equal(success(await f.call('me',undefined,room.token),f).settings.playEnabled,false);
  assert.equal((await f.call('report',undefined,room.token)).status,200);
  assert.equal((await f.call('teacher-login',{code:room.room.code,pin:'831926'})).status,200);
  const locked=success(await f.call('teacher',{action:'toggleRoom',open:false},room.token),f); assert.equal(locked.settings.joinOpen,false); assert.equal(locked.settings.playEnabled,false);
  const on=await setPlay(f,room,true); assert.equal(on.settings.joinOpen,false); assert.equal(on.settings.playEnabled,true);
  assert.equal((await f.join(room)).playerId,pupil.playerId);
  assert.equal((await f.call('join',{code:room.room.code,nickname:'새로운 친구',pin:'4567'})).data.code,'ROOM_CLOSED');
});

test('pausing blocks existing sessions, new and returning logins, every student API, and preserves all pending records for resume', async t => {
  const f=setup(t),room=await f.room(),alice=await f.join(room,'가상 해님'),bob=await f.join(room,'가상 달님');
  const pendingGift=await gift(f,alice,bob),pendingTrade=await offer(f,bob);
  const question=success(await f.call('question',{questionId:'test-q0'},alice.token),f);
  success(await f.call('board',undefined,alice.token),f);
  success(await f.call('react',{playerId:bob.playerId,kind:'beautiful'},alice.token),f);
  const before=studentRecords(f); await setPlay(f,room,false);
  for(const [path,payload] of [
    ['me'],['board'],['social'],['era-departure'],['report'],[`visit/${bob.playerId}`],
    ['action',{type:'rename',nationName:'바뀌면 안 되는 나라'}],['question',{era:0}],['answer',{challengeId:question.challengeId,choice:0}],
    ['react',{playerId:bob.playerId,kind:'beautiful'}],['teacher',{action:'setPlayEnabled',playEnabled:true}],
    ['gift/send',socialRequest({toPlayerId:bob.playerId,resource:'wood',amount:10})],
    ['gift/claim',socialRequest({giftId:pendingGift.result.id})],['gift/cancel',socialRequest({giftId:pendingGift.result.id})],
    ['trade/create',socialRequest({giveResource:'wood',giveAmount:10,wantResource:'grain',wantAmount:10})],
    ['trade/accept',socialRequest({tradeId:pendingTrade.result.id})],['trade/claim',socialRequest({tradeId:pendingTrade.result.id})],['trade/cancel',socialRequest({tradeId:pendingTrade.result.id})],
  ]) pausedCode(await f.call(path,payload,alice.token));
  for (const nickname of ['가상 해님','새로운 친구']) pausedCode(await f.call('join',{code:room.room.code,nickname,pin:'4567'}));
  const access=success(await f.call('access',undefined,alice.token),f); assert.equal(access.playEnabled,false); assert.equal(access.role,'student');
  assert.deepEqual(Object.keys(access).sort(),['ok','playEnabled','role','room','settings']);
  for(const key of ['nation','members','playerId','nickname','token','sessions','teacher_pin_hash','pin_hash']) assert.equal(Object.hasOwn(access,key),false,key);
  assert.equal((await f.call('access')).status,401); assert.deepEqual(studentRecords(f),before);
  await setPlay(f,room,true);
  const resumed=success(await f.call('me',undefined,alice.token),f); assert.equal(resumed.playerId,alice.playerId); assert.equal(resumed.settings.playEnabled,true);
  assert.deepEqual(studentRecords(f),before);
  assert.equal(success(await f.call('answer',{challengeId:question.challengeId,choice:0},alice.token),f).result.correct,true);
  success(await f.call('gift/claim',socialRequest({giftId:pendingGift.result.id}),bob.token),f);
  success(await f.call('trade/accept',socialRequest({tradeId:pendingTrade.result.id}),alice.token),f);
  success(await f.call('trade/claim',socialRequest({tradeId:pendingTrade.result.id}),bob.token),f);
});

test('an in-flight pause prevents nation/action and answer commits without consuming the question', async t => {
  const f=setup(t),room=await f.room(),pupil=await f.join(room);
  const question=success(await f.call('question',{questionId:'test-q0'},pupil.token),f),before=studentRecords(f);
  f.db.beforeRun=()=>pauseInFlight(f,room);
  pausedCode(await f.call('action',{type:'rename',nationName:'저장되면 안 되는 이름'},pupil.token)); assert.deepEqual(studentRecords(f),before);
  await setPlay(f,room,true); f.db.beforeBatch=()=>pauseInFlight(f,room);
  pausedCode(await f.call('answer',{challengeId:question.challengeId,choice:0},pupil.token)); assert.deepEqual(studentRecords(f),before);
  await setPlay(f,room,true); success(await f.call('answer',{challengeId:question.challengeId,choice:0},pupil.token),f);
});

test('an in-flight pause preserves challenge issuance, vote insertion/deletion, and existing login sessions', async t => {
  const f=setup(t),room=await f.room(),alice=await f.join(room,'가상 해님'),bob=await f.join(room,'가상 달님');
  const before=studentRecords(f); f.db.beforeRun=()=>pauseInFlight(f,room);
  pausedCode(await f.call('question',{era:0},alice.token)); assert.deepEqual(studentRecords(f),before);
  await setPlay(f,room,true); f.db.beforeRun=()=>pauseInFlight(f,room);
  pausedCode(await f.call('react',{playerId:bob.playerId,kind:'beautiful'},alice.token)); assert.deepEqual(studentRecords(f),before);
  await setPlay(f,room,true); success(await f.call('react',{playerId:bob.playerId,kind:'beautiful'},alice.token),f);
  const withVote=studentRecords(f); f.db.beforeRun=()=>pauseInFlight(f,room);
  pausedCode(await f.call('react',{playerId:bob.playerId,kind:'beautiful'},alice.token)); assert.deepEqual(studentRecords(f),withVote);
  await setPlay(f,room,true); f.db.beforeBatch=()=>pauseInFlight(f,room);
  pausedCode(await f.call('join',{code:room.room.code,nickname:alice.nickname,pin:'4567'})); assert.deepEqual(studentRecords(f),withVote);
  await setPlay(f,room,true); f.db.beforeRun=()=>pauseInFlight(f,room);
  pausedCode(await f.call('join',{code:room.room.code,nickname:'가입 대기 친구',pin:'4567'})); assert.deepEqual(studentRecords(f),withVote);
});

test('an in-flight pause cannot create, claim, cancel, accept or settle gift/trade escrow', async t => {
  const f=setup(t),room=await f.room(),alice=await f.join(room,'가상 해님'),bob=await f.join(room,'가상 달님');
  const sent=await gift(f,alice,bob),listed=await offer(f,bob),accepted=await offer(f,alice);
  success(await f.call('trade/accept',socialRequest({tradeId:accepted.result.id}),bob.token),f);
  const before=studentRecords(f);
  for(const [path,payload,token] of [
    ['gift/send',socialRequest({toPlayerId:alice.playerId,resource:'wood',amount:10}),bob.token],
    ['gift/claim',socialRequest({giftId:sent.result.id}),bob.token],['gift/cancel',socialRequest({giftId:sent.result.id}),alice.token],
    ['trade/create',socialRequest({giveResource:'wood',giveAmount:10,wantResource:'grain',wantAmount:10}),alice.token],
    ['trade/accept',socialRequest({tradeId:listed.result.id}),alice.token],['trade/cancel',socialRequest({tradeId:listed.result.id}),bob.token],
    ['trade/claim',socialRequest({tradeId:accepted.result.id}),alice.token],
  ]) {
    await setPlay(f,room,true); f.db.beforeBatch=()=>pauseInFlight(f,room);
    pausedCode(await f.call(path,payload,token)); assert.deepEqual(studentRecords(f),before,path);
  }
});

test('an in-flight pause cannot allocate the first map or a late-arriving student territory', async t => {
  const f=setup(t),room=await f.room(),alice=await f.join(room),before=studentRecords(f);
  f.db.beforeBatch=()=>pauseInFlight(f,room);
  pausedCode(await f.call('board',undefined,alice.token)); assert.deepEqual(studentRecords(f),before);
  await setPlay(f,room,true); success(await f.call('board',undefined,room.token),f);
  const late=await f.join(room,'늦은 가상 친구'),withLate=studentRecords(f);
  f.db.beforeBatch=()=>pauseInFlight(f,room);
  pausedCode(await f.call('board',undefined,late.token)); assert.deepEqual(studentRecords(f),withLate);
});

test('a rapid OFF/ON during login never returns a bearer token that was not stored', async t => {
  const f=setup(t),room=await f.room(),pupil=await f.join(room),before=studentRecords(f);
  f.db.beforeBatch=()=>{pauseInFlight(f,room);queueMicrotask(()=>f.db.sql.prepare('UPDATE rooms SET play_enabled = 1 WHERE code = ?').run(room.room.code));};
  const retry=await f.call('join',{code:room.room.code,nickname:pupil.nickname,pin:'4567'});
  assert.equal(retry.status,409);assert.equal(retry.data.code,'LOGIN_STATE_CHANGED');assert.equal(retry.data.token,undefined);assert.deepEqual(studentRecords(f),before);
  assert.equal((await f.call('me',undefined,pupil.token)).status,200);
});

test('face drawing persists on the own nation and relogin, is visible on class visits, and stays out of public rosters',async t=>{
  const f=setup(t),room=await f.room(),alice=await f.join(room,'가상 얼굴'),bob=await f.join(room,'가상 친구');
  const other=await f.room('가상 다른 교실'),outsider=await f.join(other,'가상 외부'),face=photoDrawing();
  const before=storedNation(f,alice),bobBefore=storedNation(f,bob);
  assert.ok(Buffer.byteLength(JSON.stringify({type:'setAvatarFace',face}))<16*1024);
  const changed=success(await f.call('action',{type:'setAvatarFace',face,playerId:bob.playerId,resources:{wood:999999}},alice.token),f);
  assert.deepEqual(changed.nation.avatar.photoFace,face);assert.deepEqual(changed.result.avatarProfile.photoFace,face);
  assert.deepEqual(storedNation(f,bob),bobBefore,'another playerId cannot redirect an action');
  for(const key of ['resources','mastered','attempts','buildings','characters','era','xp','cosmetics'])assert.deepEqual(changed.nation[key],before[key],key);
  assert.deepEqual((await f.join(room,'가상 얼굴')).nation.avatar.photoFace,face);
  assert.deepEqual(success(await f.call('me',undefined,alice.token),f).nation.avatar.photoFace,face);
  const visit=success(await f.call(`visit/${alice.playerId}`,undefined,bob.token),f);
  assert.deepEqual(visit.nation.avatar.photoFace,face);assert.deepEqual(visit.nation.avatarProfile.photoFace,face);
  assert.equal((await f.call(`visit/${alice.playerId}`,undefined,outsider.token)).status,404);
  assert.equal((await f.call(`visit/${alice.playerId}`)).status,401);
  const roster=success(await f.call('board',undefined,bob.token),f);
  assert.ok(roster.members.every(member=>!Object.hasOwn(member,'avatar')&&!Object.hasOwn(member,'photoFace')&&!Object.hasOwn(member,'avatarProfile')));
  assert.equal(JSON.stringify(roster).includes(face.pixels),false);
  assert.equal((await f.call('action',{type:'setAvatarFace',face,playerId:alice.playerId},room.token)).data.code,'STUDENT_REQUIRED');
  const removed=success(await f.call('action',{type:'setAvatarFace',face:null},alice.token),f);
  assert.equal(Object.hasOwn(removed.nation.avatar,'photoFace'),false);
  assert.equal(Object.hasOwn((await f.join(room,'가상 얼굴')).nation.avatar,'photoFace'),false);
});

test('face API rejects invalid originals and metadata, and ordinary customization cannot inject a face',async t=>{
  const f=setup(t),room=await f.room(),pupil=await f.join(room),face=photoDrawing();
  const original=f.db.sql.prepare('SELECT nation_json, version FROM players WHERE id = ?').get(pupil.playerId);
  for(const value of [undefined,'data:image/jpeg;base64,/9j/',{},[],{...face,name:'original.jpg'},{...face,pixels:'bad'},{...face,width:640},{...face,exif:{location:'private'}}]){
    const response=await f.call('action',{type:'setAvatarFace',face:value},pupil.token);assert.equal(response.status,400);
    assert.deepEqual(f.db.sql.prepare('SELECT nation_json, version FROM players WHERE id = ?').get(pupil.playerId),original);
  }
  assert.equal((await f.call('action',{type:'customizeAvatar',photoFace:face},pupil.token)).status,400);
  const customized=success(await f.call('action',{type:'customizeAvatar',skin:'cocoa',photoFace:face},pupil.token),f);
  assert.equal(customized.nation.avatar.skin,'cocoa');assert.equal(Object.hasOwn(customized.nation.avatar,'photoFace'),false);
  const saved=success(await f.call('action',{type:'setAvatarFace',face},pupil.token),f);
  const again=success(await f.call('action',{type:'setAvatarFace',face},pupil.token),f);
  assert.deepEqual(again.nation.resources,saved.nation.resources);assert.deepEqual(again.nation.mastered,saved.nation.mastered);
  assert.deepEqual(again.nation.avatar.photoFace,face);
});

test('face saving observes stale-state CAS, class pause, and in-flight pause without changing saved records',async t=>{
  const f=setup(t),room=await f.room(),pupil=await f.join(room),face=photoDrawing();
  const original=f.db.sql.prepare('SELECT nation_json FROM players WHERE id = ?').get(pupil.playerId);
  f.db.beforeRun=()=>f.db.sql.prepare('UPDATE players SET version = version + 1 WHERE id = ?').run(pupil.playerId);
  const conflict=await f.call('action',{type:'setAvatarFace',face},pupil.token);
  assert.equal(conflict.status,409);assert.equal(conflict.data.code,'STATE_CHANGED');
  assert.deepEqual(f.db.sql.prepare('SELECT nation_json FROM players WHERE id = ?').get(pupil.playerId),original);
  const before=studentRecords(f);await setPlay(f,room,false);
  pausedCode(await f.call('action',{type:'setAvatarFace',face},pupil.token));
  pausedCode(await f.call('action',{type:'setAvatarFace',face:null},pupil.token));
  assert.deepEqual(studentRecords(f),before);
  await setPlay(f,room,true);f.db.beforeRun=()=>pauseInFlight(f,room);
  pausedCode(await f.call('action',{type:'setAvatarFace',face},pupil.token));assert.deepEqual(studentRecords(f),before);
  await setPlay(f,room,true);success(await f.call('action',{type:'setAvatarFace',face},pupil.token),f);
  const withFace=studentRecords(f);f.db.beforeRun=()=>pauseInFlight(f,room);
  pausedCode(await f.call('action',{type:'setAvatarFace',face:null},pupil.token));assert.deepEqual(studentRecords(f),withFace);
});

test('optional wordplay uses authenticated one-use challenges with zero learning or economic rewards',async t=>{
  const data=structuredClone(fixture);
  data.questions.push({...data.questions[0],id:'wordplay-q',prompt:'먹지 못하는 감은?',choices:['자신감','단감','곶감','홍시'],hint:'스스로를 믿는 마음이에요.',explanation:'과일 감과 다른 뜻을 이용한 창작 말놀이예요.',source:null,learningTrack:'playful',rewardProfile:'playful',questionType:'playful',difficulty:'basic'});
  const f=setup(t,data),room=await f.room(),pupil=await f.join(room);
  assert.equal((await f.call('question',{learningTrack:'playful'})).status,401);
  assert.equal((await f.call('question',{learningTrack:'playful'},room.token)).status,403);
  assert.equal((await f.call('question',{questionId:'wordplay-q',learningTrack:'basic'},pupil.token)).data.code,'QUESTION_TRACK_MISMATCH');
  const basic=success(await f.call('question',{era:0},pupil.token),f);assert.notEqual(basic.question.id,'wordplay-q');
  const before=storedNation(f,pupil);
  const extra=success(await f.call('question',{era:0,learningTrack:'playful'},pupil.token),f);
  assert.equal(extra.question.id,'wordplay-q');assert.equal(extra.question.learningTrack,'playful');assert.equal(extra.question.rewardProfile,'playful');assert.equal(extra.question.questionType,'playful');
  assert.equal(Object.hasOwn(extra.question,'answer'),false);assert.equal(Object.hasOwn(extra.question,'explanation'),false);
  const result=success(await f.call('answer',{challengeId:extra.challengeId,choice:0,reward:{wood:99999},rewardProfile:'standard'},pupil.token),f);
  assert.equal(result.result.correct,true);assert.deepEqual(result.result.reward,{});assert.equal(result.result.firstCorrect,false);
  const after=storedNation(f,pupil);
  for(const key of ['resources','mastered','attempts','xp','dailyTasks','cosmeticStudy','buildings','scenarioProgress'])assert.deepEqual(after[key],before[key],key);
  assert.equal((await f.call('answer',{challengeId:extra.challengeId,choice:0},pupil.token)).data.code,'CHALLENGE_USED');
  assert.equal(success(await f.call('question',{era:0},pupil.token),f).challengeId,basic.challengeId,'bonus issuance preserves the pending ordinary history challenge');
  const another=success(await f.call('question',{era:0,learningTrack:'playful'},pupil.token),f);
  await setPlay(f,room,false);
  pausedCode(await f.call('question',{learningTrack:'playful'},pupil.token));
  pausedCode(await f.call('answer',{challengeId:another.challengeId,choice:0},pupil.token));
  assert.deepEqual(storedNation(f,pupil),after);
});

test('a new founder question is playable through the real API while prior solved questions keep their reward protection',async t=>{
  const data=(await import('../lib/game-data.mjs')).default;
  const f=setup(t,data),room=await f.room('가상 문항 검증',{startEra:3}),pupil=await f.join(room,'가상 학습자');
  const q=data.questions.find(q=>Number(q.id.split('q')[1])>=37&&q.era===3&&/고려.*세운|고려.*건국/.test(q.prompt)&&q.choices[q.answer].includes('왕건'));
  assert.ok(q);
  const question=success(await f.call('question',{questionId:q.id},pupil.token),f);assert.equal(question.question.id,q.id);assert.equal(Object.hasOwn(question.question,'answer'),false);
  const response=success(await f.call('answer',{challengeId:question.challengeId,choice:q.answer},pupil.token),f);assert.equal(response.result.correct,true);assert.equal(response.result.firstCorrect,true);assert.ok(response.nation.mastered.includes(q.id));
  const before=storedNation(f,pupil),repeat=success(await f.call('question',{questionId:q.id},pupil.token),f);
  const repeated=success(await f.call('answer',{challengeId:repeat.challengeId,choice:q.answer},pupil.token),f);
  assert.equal(repeated.result.rewardType,'none');assert.deepEqual(repeated.nation.resources,before.resources);assert.equal(repeated.nation.mastered.filter(id=>id===q.id).length,1);
});
