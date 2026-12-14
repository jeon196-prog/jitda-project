import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {createGameHandler} from '../lib/game-server.mjs';
import {LocalD1} from '../scripts/local-sqlite.mjs';
import {ensureVirtualClassroom} from '../scripts/local-preview-seed.mjs';

const migrationDirectory=fileURLToPath(new URL('../drizzle',import.meta.url));
test('the real local preview persists virtual nations, sessions and 21 map positions across a SQLite reopen',async t=>{
  const temporaryBase=realpathSync(tmpdir());
  const folder=mkdtempSync(path.join(temporaryBase,'munmyeong-local-map-test-'));
  const file=path.join(folder,'virtual.sqlite');
  let db;
  t.after(()=>{
    db?.close();
    const resolved=realpathSync(folder);
    assert.ok(resolved.startsWith(temporaryBase+path.sep)&&path.basename(resolved).startsWith('munmyeong-local-map-test-'));
    rmSync(resolved,{recursive:true});
  });
  db=new LocalD1(file,migrationDirectory);
  const session=await ensureVirtualClassroom(db);
  const state=()=>db.sql.prepare('SELECT id,nation_json,version FROM players ORDER BY id').all();
  const before=state();assert.equal(before.length,21);
  for(const player of before)assert.equal(E.validateNation(JSON.parse(player.nation_json),DATA).ok,true);
  async function board(){
    const handle=createGameHandler({db,data:DATA});
    const response=await handle(new Request('http://127.0.0.1/api/game/board',{headers:{authorization:'Bearer '+session.token}}));
    assert.equal(response.status,200);return response.json();
  }
  const first=await board();
  assert.equal(first.atlas.status,'ready');
  const positions=first.members.map(member=>[member.id,member.atlasSlot]).sort();
  assert.equal(new Set(positions.map(item=>item[1])).size,21);
  assert.deepEqual(state(),before,'map assignment does not rewrite nation JSON or player revisions');
  db.close();db=null;
  db=new LocalD1(file,migrationDirectory);
  assert.deepEqual(await ensureVirtualClassroom(db),session,'restart reuses fixture session without reseeding');
  assert.deepEqual((await board()).members.map(member=>[member.id,member.atlasSlot]).sort(),positions);
  assert.deepEqual(state(),before,'the exact existing virtual saves survive a local database reopen');
  assert.equal(db.sql.prepare('SELECT COUNT(*) AS n FROM rooms').get().n,1);
});

test('the local D1 batch rolls back all earlier writes when a later statement fails',async t=>{
  const db=new LocalD1(':memory:',migrationDirectory);t.after(()=>db.close());
  db.sql.exec('CREATE TABLE local_atomic_probe (id TEXT PRIMARY KEY)');
  await assert.rejects(db.batch([
    db.prepare('INSERT INTO local_atomic_probe VALUES (?)').bind('one'),
    db.prepare('INSERT INTO local_atomic_probe VALUES (?)').bind('one')
  ]));
  assert.equal(db.sql.prepare('SELECT COUNT(*) AS n FROM local_atomic_probe').get().n,0);
});
