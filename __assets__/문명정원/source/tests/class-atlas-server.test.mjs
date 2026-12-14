import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ensureClassAtlas, CLASS_ATLAS_VERSION } from '../lib/class-atlas.mjs';
import { createGameHandler } from '../lib/game-server.mjs';
import { createNation } from '../public/game/civ-engine.mjs';
import DATA from '../lib/game-data.mjs';

const migrationDir = fileURLToPath(new URL('../drizzle/', import.meta.url));
const migrations = readdirSync(migrationDir).filter(name => name.endsWith('.sql')).sort();
const atlasMigration = readFileSync(`${migrationDir}/0003_class_atlas.sql`, 'utf8');

class SQLiteD1 {
  constructor({ migrated = true } = {}) {
    this.sql = new DatabaseSync(':memory:');
    this.sql.exec('PRAGMA foreign_keys = ON');
    for (const file of migrations) if (migrated || file !== '0003_class_atlas.sql') this.sql.exec(readFileSync(`${migrationDir}/${file}`, 'utf8'));
  }
  prepare(sql) {
    const owner = this;
    return { sql, args: [], bind(...args) { this.args = args; return this; },
      async first() { return owner.sql.prepare(sql).get(...this.args) || null; },
      async all() { return { results: owner.sql.prepare(sql).all(...this.args) }; },
      async run() { const result = owner.sql.prepare(sql).run(...this.args); return { success: true, meta: { changes: Number(result.changes) } }; },
    };
  }
  async batch(statements) {
    if (this.beforeBatch) { const hook = this.beforeBatch; this.beforeBatch = null; await hook(statements); }
    this.sql.exec('BEGIN IMMEDIATE');
    try {
      const results = statements.map(statement => {
        const result = this.sql.prepare(statement.sql).run(...statement.args);
        return { success: true, meta: { changes: Number(result.changes) } };
      });
      this.sql.exec('COMMIT'); return results;
    } catch (error) { this.sql.exec('ROLLBACK'); throw error; }
  }
}

const tokenHash = async token => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))).toString('hex');
function setup(t, options) {
  const db = new SQLiteD1(options); t.after(() => db.sql.close());
  let sequence = 0;
  const handle = createGameHandler({ db, data: DATA, now: () => 1800000000000 });
  const addRoom = (id = `room-${++sequence}`) => {
    db.sql.prepare('INSERT INTO rooms (id, code, name, teacher_pin_hash, teacher_pin_salt, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, `TEST${String(++sequence).padStart(2, 'A')}`, `${id} 교실`, 'test-hash', 'test-salt', 1);
    return id;
  };
  const addPlayer = (roomId, id = (++sequence).toString(16).padStart(32, '0'), index = sequence) => {
    const state = createNation({ nickname: `학생${index}`, nationName: `나라${index}`, startEra: 7 }, DATA);
    // A developed legacy save with existing world coordinates and reward ledgers.
    delete state.scenarioAccess; // Existing v8 nations predate the access book.
    state.landLevel = index % 4; state.resources.energy = index * 17; state.xp = index * 20;
    state.mastered = [DATA.questions[0].id];
    state.attempts = { [DATA.questions[0].id]: { count: 3, correct: 2, wrong: 1 } };
    state.scenarioProgress['bronze-secrets'] = { startedAt: '2026-01-01T00:00:00.000Z', claimedAt: '2026-01-02T00:00:00.000Z' };
    state.scenarioRewards = ['bronze-keeper'];
    db.sql.prepare(`INSERT INTO players (id, room_id, nickname, nickname_key, nation_name, pin_hash, pin_salt, nation_json, version, last_mutation, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'test-hash', 'test-salt', ?, ?, 'saved-mutation', ?, ?)`)
      .run(id, roomId, state.nickname, id, state.nationName, JSON.stringify(state), index + 3, index, index + 100);
    return id;
  };
  const authenticate = async (roomId, playerId = null) => {
    const token = crypto.randomUUID().replaceAll('-', '').padEnd(64, 'a');
    db.sql.prepare('INSERT INTO sessions (token_hash, room_id, player_id, role, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(await tokenHash(token), roomId, playerId, playerId ? 'student' : 'teacher', 1, 1900000000000);
    return token;
  };
  const board = async token => {
    const response = await handle(new Request('https://classroom.example/api/game/board', { headers: token ? { authorization: `Bearer ${token}` } : {} }));
    return { status: response.status, data: await response.json() };
  };
  const savedPlayers = () => db.sql.prepare('SELECT * FROM players ORDER BY id').all();
  const savedSlots = roomId => db.sql.prepare('SELECT * FROM class_atlas_slots WHERE room_id = ? ORDER BY slot').all(roomId);
  return { db, addRoom, addPlayer, authenticate, board, savedPlayers, savedSlots };
}

test('the additive atlas migration preserves every existing table, row and nation byte', async t => {
  const f = setup(t, { migrated: false }); const room = f.addRoom();
  for (let index = 0; index < 21; index++) f.addPlayer(room);
  const before = f.savedPlayers();
  const schema = f.db.sql.prepare("SELECT name, sql FROM sqlite_master WHERE type IN ('table','index') ORDER BY name").all();
  f.db.sql.exec(atlasMigration);
  assert.deepEqual(f.savedPlayers(), before);
  for (const row of schema) assert.deepEqual(f.db.sql.prepare('SELECT name, sql FROM sqlite_master WHERE name = ?').get(row.name), row);
  assert.equal(f.savedSlots(room).length, 0);
  assert.deepEqual(f.db.sql.prepare('PRAGMA foreign_key_check').all(), []);
});

test('migration metadata extends the previous schema with only the two atlas tables', () => {
  const previous = JSON.parse(readFileSync(`${migrationDir}/meta/0002_snapshot.json`, 'utf8'));
  const current = JSON.parse(readFileSync(`${migrationDir}/meta/0003_snapshot.json`, 'utf8'));
  const journal = JSON.parse(readFileSync(`${migrationDir}/meta/_journal.json`, 'utf8'));
  assert.equal(current.prevId, previous.id); assert.notEqual(current.id, previous.id);
  for (const [name, table] of Object.entries(previous.tables)) assert.deepEqual(current.tables[name], table);
  assert.deepEqual(Object.keys(current.tables).filter(name => !previous.tables[name]).sort(), ['class_atlas_maps', 'class_atlas_slots']);
  const atlasEntry=journal.entries.find(entry=>entry.idx===3);
  assert.equal(atlasEntry.tag, '0003_class_atlas');
  assert.equal(current.tables.class_atlas_slots.indexes.class_atlas_slots_room_slot_unique.isUnique, true);
  assert.equal(current.tables.class_atlas_slots.foreignKeys.class_atlas_slots_room_id_class_atlas_maps_room_id_fk.onDelete, 'cascade');
});

test('21 live nations receive persistent unique slots without changing any player fields', async t => {
  const f = setup(t); const room = f.addRoom();
  const ids = Array.from({ length: 21 }, () => f.addPlayer(room));
  const teacher = await f.authenticate(room); const pupil = await f.authenticate(room, ids[0]);
  const before = f.savedPlayers(); const first = await f.board(teacher);
  assert.equal(first.status, 200); assert.equal(first.data.atlas.status, 'ready');
  assert.equal(first.data.atlas.version, CLASS_ATLAS_VERSION);
  assert.equal(first.data.settings.maxMembers, 50);
  assert.equal(new Set(first.data.members.map(member => member.atlasSlot)).size, 21);
  assert.ok(first.data.members.every(member => Number.isInteger(member.atlasSlot) && member.atlasSlot >= 0 && member.atlasSlot < 21));
  const reserved = f.savedSlots(room); const maps = f.db.sql.prepare('SELECT * FROM class_atlas_maps').all();
  assert.equal(maps.length, 1); assert.match(maps[0].seed, /^[a-f0-9]{32}$/);
  const next = await f.board(pupil);
  assert.equal(next.status, 200); assert.deepEqual(next.data.members, first.data.members);
  assert.equal(JSON.stringify(next.data).includes(maps[0].seed), false, 'map seeds stay on the server');
  assert.deepEqual(f.savedSlots(room), reserved); assert.deepEqual(f.savedPlayers(), before);
});

test('reordering, renamed labels and concurrent re-reads cannot reshuffle existing positions', async t => {
  const f = setup(t); const room = f.addRoom();
  const ids = Array.from({ length: 12 }, () => f.addPlayer(room));
  const initial = await ensureClassAtlas(f.db, room, 1);
  f.db.sql.prepare("UPDATE players SET nickname = '바뀐 이름', updated_at = 900, created_at = -1 WHERE id = ?").run(ids[7]);
  const before = f.savedPlayers();
  const reads = await Promise.all(Array.from({ length: 5 }, () => ensureClassAtlas(f.db, room, 2)));
  for (const result of reads) assert.deepEqual(result.slots, initial.slots);
  assert.deepEqual(f.savedPlayers(), before);
});

test('late arrivals keep old slots and temporarily absent or deleted IDs remain reserved', async t => {
  const f = setup(t); const room = f.addRoom();
  const first = Array.from({ length: 10 }, () => f.addPlayer(room));
  const initial = await ensureClassAtlas(f.db, room, 1);
  f.db.sql.prepare('DELETE FROM players WHERE id = ?').run(first[2]);
  const late = f.addPlayer(room); const before = f.savedPlayers();
  const joined = await ensureClassAtlas(f.db, room, 2);
  assert.equal(joined.atlas.status, 'ready');
  for (const id of first) assert.equal(joined.slots.get(id), initial.slots.get(id));
  assert.notEqual(joined.slots.get(late), initial.slots.get(first[2]));
  assert.deepEqual(f.savedPlayers(), before);
  f.addPlayer(room, first[2]);
  const restored = await ensureClassAtlas(f.db, room, 3);
  assert.equal(restored.slots.get(first[2]), initial.slots.get(first[2]));
});

test('full reservations fall back to islands instead of recycling an old player territory', async t => {
  const f = setup(t); const room = f.addRoom();
  const ids = Array.from({ length: 21 }, () => f.addPlayer(room));
  await ensureClassAtlas(f.db, room, 1); const old = f.savedSlots(room);
  f.db.sql.prepare('DELETE FROM players WHERE id = ?').run(ids[0]); f.addPlayer(room);
  const before = f.savedPlayers(); const result = await f.board(await f.authenticate(room));
  assert.equal(result.status, 200); assert.equal(result.data.atlas.status, 'legacy');
  assert.equal(result.data.atlas.reason, 'reserved-capacity');
  assert.ok(result.data.members.every(member => member.atlasSlot === null));
  assert.deepEqual(f.savedSlots(room), old); assert.deepEqual(f.savedPlayers(), before);
});

test('22 to 50 members retain the original classroom capacity and existing reservations', async t => {
  const f = setup(t); const room = f.addRoom();
  for (let index = 0; index < 21; index++) f.addPlayer(room);
  await ensureClassAtlas(f.db, room, 1); const old = f.savedSlots(room);
  const extra = Array.from({ length: 29 }, () => f.addPlayer(room));
  const before = f.savedPlayers(); const response = await f.board(await f.authenticate(room));
  assert.equal(response.status, 200); assert.equal(response.data.members.length, 50);
  assert.equal(response.data.settings.maxMembers, 50);
  assert.deepEqual(response.data.atlas, { version: CLASS_ATLAS_VERSION, status: 'legacy', capacity: 21, reason: 'member-limit' });
  assert.ok(response.data.members.every(member => member.atlasSlot === null));
  assert.deepEqual(f.savedSlots(room), old); assert.deepEqual(f.savedPlayers(), before);
  for (const id of extra) f.db.sql.prepare('DELETE FROM players WHERE id = ?').run(id);
  assert.equal((await ensureClassAtlas(f.db, room, 2)).atlas.status, 'ready');
  assert.deepEqual(f.savedSlots(room), old);
});

test('authenticated maps and assignments are isolated by classroom; failed access creates nothing', async t => {
  const f = setup(t); const first = f.addRoom(); const second = f.addRoom();
  const alice = f.addPlayer(first), bob = f.addPlayer(second);
  assert.equal((await f.board()).status, 401);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS count FROM class_atlas_maps').get().count, 0);
  const a = await f.board(await f.authenticate(first, alice));
  assert.deepEqual(a.data.members.map(member => member.id), [alice]);
  assert.equal(f.savedSlots(second).length, 0);
  const b = await f.board(await f.authenticate(second, bob));
  assert.deepEqual(b.data.members.map(member => member.id), [bob]);
  assert.deepEqual(f.savedSlots(first).map(row => row.player_id), [alice]);
  assert.deepEqual(f.savedSlots(second).map(row => row.player_id), [bob]);
  assert.notEqual(f.db.sql.prepare('SELECT seed FROM class_atlas_maps WHERE room_id = ?').get(first).seed,
    f.db.sql.prepare('SELECT seed FROM class_atlas_maps WHERE room_id = ?').get(second).seed);
});

test('racing first views use one persisted seed and one assignment per immutable player', async t => {
  const f = setup(t); const room = f.addRoom();
  for (let index = 0; index < 21; index++) f.addPlayer(room);
  const before = f.savedPlayers();
  const results = await Promise.all(Array.from({ length: 6 }, () => ensureClassAtlas(f.db, room, 1)));
  assert.ok(results.every(result => result.atlas.status === 'ready'));
  for (const result of results) assert.deepEqual(result.slots, results[0].slots);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS count FROM class_atlas_maps').get().count, 1);
  assert.equal(f.savedSlots(room).length, 21); assert.deepEqual(f.savedPlayers(), before);
});

test('a roster growing beyond 21 during allocation cannot claim extra territory', async t => {
  const f = setup(t); const room = f.addRoom();
  for (let index = 0; index < 20; index++) f.addPlayer(room);
  await ensureClassAtlas(f.db, room, 1); f.addPlayer(room);
  const old = f.savedSlots(room);
  f.db.beforeBatch = () => { f.addPlayer(room); };
  const result = await ensureClassAtlas(f.db, room, 2);
  assert.equal(result.atlas.reason, 'member-limit'); assert.deepEqual(f.savedSlots(room), old);
});

test('a pupil moved to another room during allocation never receives a foreign-room slot', async t => {
  const f = setup(t); const first = f.addRoom(), second = f.addRoom();
  const alice = f.addPlayer(first); await ensureClassAtlas(f.db, first, 1);
  const bob = f.addPlayer(first);
  f.db.beforeBatch = () => { f.db.sql.prepare('UPDATE players SET room_id = ? WHERE id = ?').run(second, bob); };
  await ensureClassAtlas(f.db, first, 2);
  assert.deepEqual(f.savedSlots(first).map(row => row.player_id), [alice]);
  const other = await ensureClassAtlas(f.db, second, 3);
  assert.equal(other.atlas.status, 'ready'); assert.equal(other.slots.has(bob), true);
  assert.equal(other.slots.has(alice), false);
});

test('an interrupted first allocation resumes the same seed without touching player saves', async t => {
  const f = setup(t); const room = f.addRoom();
  for (let index = 0; index < 21; index++) f.addPlayer(room);
  const before = f.savedPlayers();
  const failSlots = statements => {
    if (statements[0].sql.includes('INSERT OR IGNORE INTO class_atlas_slots')) throw new Error('simulated D1 interruption');
    f.db.beforeBatch = failSlots;
  };
  f.db.beforeBatch = failSlots;
  await assert.rejects(ensureClassAtlas(f.db, room, 1), /simulated D1 interruption/);
  const map = f.db.sql.prepare('SELECT * FROM class_atlas_maps WHERE room_id = ?').get(room);
  assert.ok(map); assert.equal(f.savedSlots(room).length, 0); assert.deepEqual(f.savedPlayers(), before);
  const retried = await ensureClassAtlas(f.db, room, 2);
  assert.equal(retried.atlas.status, 'ready'); assert.equal(retried.slots.size, 21);
  assert.deepEqual(f.db.sql.prepare('SELECT * FROM class_atlas_maps WHERE room_id = ?').get(room), map);
  assert.deepEqual(f.savedPlayers(), before);
});

test('database constraints and D1 batch rollback protect room ownership and unique territory', async t => {
  const f = setup(t); const room = f.addRoom(); const player = f.addPlayer(room);
  await ensureClassAtlas(f.db, room, 1); const old = f.savedSlots(room);
  assert.throws(() => f.db.sql.prepare('INSERT INTO class_atlas_maps VALUES (?, ?, ?, ?)').run('missing-room', CLASS_ATLAS_VERSION, 'seed', 1), /FOREIGN KEY/);
  assert.throws(() => f.db.sql.prepare('INSERT INTO class_atlas_slots VALUES (?, ?, ?, ?)').run('missing-map', 'x', 0, 1), /FOREIGN KEY/);
  assert.throws(() => f.db.sql.prepare('INSERT INTO class_atlas_slots VALUES (?, ?, ?, ?)').run(room, 'x', old[0].slot, 1), /UNIQUE/);
  assert.throws(() => f.db.sql.prepare('INSERT INTO class_atlas_slots VALUES (?, ?, ?, ?)').run(room, player, (old[0].slot + 1) % 21, 1), /UNIQUE/);
  assert.throws(() => f.db.sql.prepare('INSERT INTO class_atlas_slots VALUES (?, ?, ?, ?)').run(room, 'x', 21, 1), /CHECK/);
  const unused = Array.from({ length: 21 }, (_, index) => index).find(slot => slot !== old[0].slot);
  await assert.rejects(f.db.batch([
    f.db.prepare('INSERT INTO class_atlas_slots VALUES (?, ?, ?, ?)').bind(room, 'rollback-player', unused, 1),
    f.db.prepare('INSERT INTO class_atlas_slots VALUES (?, ?, ?, ?)').bind(room, 'invalid-player', -1, 1),
  ]), /CHECK/);
  assert.deepEqual(f.savedSlots(room), old);
  assert.deepEqual(f.db.sql.prepare('PRAGMA foreign_key_check').all(), []);
  f.db.sql.prepare('DELETE FROM rooms WHERE id = ?').run(room);
  assert.equal(f.savedSlots(room).length, 0);
  assert.equal(f.db.sql.prepare('SELECT COUNT(*) AS count FROM class_atlas_maps').get().count, 0);
});

test('an unmigrated database or another map version keeps its legacy view and original records', async t => {
  const f = setup(t, { migrated: false }); const room = f.addRoom(); f.addPlayer(room);
  const before = f.savedPlayers(); const missing = await f.board(await f.authenticate(room));
  assert.equal(missing.status, 200); assert.equal(missing.data.atlas.reason, 'migration-required');
  assert.deepEqual(f.savedPlayers(), before);
  f.db.sql.exec(atlasMigration);
  f.db.sql.prepare('INSERT INTO class_atlas_maps VALUES (?, ?, ?, ?)').run(room, 'future-map-version', 'existing-seed', 1);
  const other = await ensureClassAtlas(f.db, room, 2);
  assert.equal(other.atlas.reason, 'version-mismatch'); assert.equal(f.savedSlots(room).length, 0);
  assert.equal(f.db.sql.prepare('SELECT seed FROM class_atlas_maps WHERE room_id = ?').get(room).seed, 'existing-seed');
  assert.deepEqual(f.savedPlayers(), before);
});
