import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as core from '../public/game/atlas/atlas-core.mjs';

const DATA = JSON.parse(readFileSync(new URL('../public/game/atlas/data/atlas.json', import.meta.url), 'utf8'));
const IDS = Array.from({ length: 21 }, (_, i) => `fixture-player-${String(i).padStart(2, '0')}`);
const layout = core.createLayout(IDS, 'fixture-class-2026');
const countries = (tiles = 225) => IDS.map(id => ({ id, slot: layout[id], tiles, era: 0 }));
const snapshot = value => JSON.stringify(value);

// The source emits only M/L/Z polygon paths. Inspect the actual packaged paths,
// independently of the supplied geometry-validation.json summary.
function rings(path) {
  return [...path.matchAll(/M([^MZ]+)Z/g)].map(match => {
    const points = [...match[1].matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map(p => [Number(p[1]), Number(p[2])]);
    return { points, minX: Math.min(...points.map(p => p[0])), maxX: Math.max(...points.map(p => p[0])), minY: Math.min(...points.map(p => p[1])), maxY: Math.max(...points.map(p => p[1])) };
  });
}

function insideRing(point, ring) {
  const [x, y] = point;
  if (x < ring.minX || x > ring.maxX || y < ring.minY || y > ring.maxY) return false;
  let inside = false;
  for (let i = 0, j = ring.points.length - 1; i < ring.points.length; j = i++) {
    const [ax, ay] = ring.points[i], [bx, by] = ring.points[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function onLand(point, polygons) {
  return polygons.reduce((inside, ring) => inside !== insideRing(point, ring), false);
}

function connected(cellIds) {
  const wanted = new Set(cellIds), visited = new Set([cellIds[0]]), queue = [...visited];
  for (const id of queue) for (const neighbor of DATA.cells[id].neighbors) {
    if (wanted.has(neighbor) && !visited.has(neighbor)) { visited.add(neighbor); queue.push(neighbor); }
  }
  return visited.size === wanted.size;
}

const landRings = rings(DATA.land);
const playRings = rings(DATA.playArea);
const mainland = playRings.reduce((largest, ring) => {
  const area = Math.abs(ring.points.reduce((sum, p, i) => {
    const q = ring.points[(i + 1) % ring.points.length];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0));
  return !largest || area > largest.area ? { ring, area } : largest;
}, null).ring;

const edges = ring => ring.points.slice(1).map((point, index) => [ring.points[index], point]);
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const properlyCross = ([a, b], [c, d]) => cross(a, b, c) * cross(a, b, d) < -1e-9 && cross(c, d, a) * cross(c, d, b) < -1e-9;
const boundaryBuckets = new Map();
const bucketKeys = points => {
  const keys = [];
  for (let x = Math.floor(Math.min(...points.map(p => p[0])) / 30); x <= Math.floor(Math.max(...points.map(p => p[0])) / 30); x++) {
    for (let y = Math.floor(Math.min(...points.map(p => p[1])) / 30); y <= Math.floor(Math.max(...points.map(p => p[1])) / 30); y++) keys.push(`${x},${y}`);
  }
  return keys;
};
for (const ring of [...landRings, ...playRings]) for (const edge of edges(ring)) for (const key of bucketKeys(edge)) {
  if (!boundaryBuckets.has(key)) boundaryBuckets.set(key, []);
  boundaryBuckets.get(key).push(edge);
}

test('packaged atlas keeps the exact version, 21 slots, and 5,021 connected mainland cells', () => {
  assert.equal(DATA.version, 'korea-atlas-1');
  assert.equal(DATA.slots.length, 21);
  assert.equal(DATA.cells.length, 5021);
  assert.equal(DATA.hexPaths.length, DATA.cells.length);
  assert.equal(connected(DATA.cells.map(cell => cell.id)), true);
  assert.ok(landRings.length > 1, 'geographical islands remain part of the background');
  for (const [index, cell] of DATA.cells.entries()) {
    assert.equal(cell.id, index);
    assert.equal(Number.isInteger(cell.slot) && cell.slot >= 0 && cell.slot < 21, true);
    assert.equal(insideRing(cell.center, mainland), true, `cell ${index}: outside the continuous mainland`);
    assert.equal(onLand(cell.center, landRings), true, `cell ${index}: center is at sea or in a lake`);
    assert.equal(onLand(cell.center, playRings), true, `cell ${index}: center is outside the play area`);
    for (const neighbor of cell.neighbors) {
      assert.equal(DATA.cells[neighbor].neighbors.includes(index), true, 'neighbor edges must be symmetric');
    }
  }
});

test('every actual hex polygon stays on the mainland without crossing the coastline or play-area boundary', () => {
  const cellPolygons = DATA.hexPaths.map(path => rings(path)[0]);
  for (const [index, hex] of cellPolygons.entries()) {
    assert.equal(hex.points.length, 7, 'six corners and the closing point');
    for (const point of hex.points) {
      assert.equal(insideRing(point, mainland), true, `cell ${index}: corner outside the mainland`);
      assert.equal(onLand(point, landRings), true, `cell ${index}: corner at sea or in a lake`);
      assert.equal(onLand(point, playRings), true, `cell ${index}: corner outside the play area`);
    }
    const nearby = new Set(bucketKeys(hex.points).flatMap(key => boundaryBuckets.get(key) || []));
    for (const boundary of nearby) {
      assert.equal(insideRing(boundary[0], hex), false, `cell ${index}: enclosed coast or lake boundary`);
      for (const edge of edges(hex)) assert.equal(properlyCross(edge, boundary), false, `cell ${index}: edge crosses land or play boundary`);
    }
    const corners = new Set(hex.points.map(point => point.join(',')));
    for (const neighbor of DATA.cells[index].neighbors) {
      const shared = new Set(cellPolygons[neighbor].points.filter(point => corners.has(point.join(','))).map(point => point.join(',')));
      assert.equal(shared.size, 2, `cells ${index}/${neighbor}: declared neighbors must share a real hex edge`);
    }
  }
});

for (const slot of DATA.slots) for (const [stage, tiles] of core.TILE_STAGES.entries()) {
  test(`mainland slot ${slot.slot + 1}: ${tiles} cells are exact, connected, reserved, and contain earlier growth`, () => {
    const territory = core.territory(DATA, slot.slot, tiles), ids = new Set(territory.cellIds);
    assert.equal(territory.tiles, tiles);
    assert.equal(territory.cellIds.length, tiles);
    assert.equal(ids.size, tiles);
    assert.equal(connected(territory.cellIds), true);
    assert.ok(territory.d.length > 0);
    for (const id of ids) {
      const cell = DATA.cells[id];
      assert.ok(cell, `missing cell ${id}`);
      assert.equal(cell.slot, slot.slot, 'growth stays within its own reserved region');
      assert.equal(insideRing(cell.center, mainland), true);
      assert.equal(onLand(cell.center, landRings), true);
      assert.equal(onLand(cell.center, playRings), true);
    }
    if (stage) for (const id of slot.growth[stage - 1].cellIds) assert.equal(ids.has(id), true, 'growth cannot surrender an existing cell');
  });
}

test('all four shared growth stages have no overlap and the maximum uses exactly 21 × 225 cells', () => {
  for (const tiles of core.TILE_STAGES) assert.equal(core.validate(DATA, countries(tiles)).size, 21 * tiles);
  assert.equal(DATA.cells.length - core.validate(DATA, countries()).size, 296);
});

test('arbitrary mixed growth and different eras cannot move countries or overlap reserved territory', () => {
  for (let seed = 0; seed < 32; seed++) {
    const random = core.random(seed);
    const mixed = countries().map(country => ({ ...country, tiles: core.TILE_STAGES[Math.floor(random() * 4)] }));
    assert.equal(core.validate(DATA, mixed).size, mixed.reduce((sum, country) => sum + country.tiles, 0));
    assert.deepEqual([...core.validate(DATA, mixed)], [...core.validate(DATA, mixed.map(country => ({ ...country, era: 7 })))]);
  }
});

test('maximal countries share exactly 37 genuine neighboring borders without sharing cells', () => {
  const maximum = countries(), owner = core.validate(DATA, maximum), expected = new Map();
  for (const [id, a] of owner) for (const neighbor of DATA.cells[id].neighbors) {
    const b = owner.get(neighbor);
    if (b && a < b) { const key = `${a}|${b}`; expected.set(key, (expected.get(key) || 0) + 1); }
  }
  const contacts = core.contacts(DATA, maximum);
  assert.equal(contacts.length, 37);
  assert.equal(expected.size, 37);
  for (const contact of contacts) assert.equal(contact.edges, expected.get(`${contact.a}|${contact.b}`));
  assert.ok(contacts.every(contact => Number.isInteger(contact.edges) && contact.edges > 0));
  assert.ok(core.contacts(DATA, countries(81)).length < contacts.length);
});

test('assignment is deterministic, independent of list order, and changes with the class seed', () => {
  assert.equal(new Set(Object.values(layout)).size, 21);
  assert.deepEqual(layout, core.createLayout(IDS, 'fixture-class-2026'));
  assert.deepEqual(layout, core.createLayout([...IDS].reverse(), 'fixture-class-2026'));
  assert.notDeepEqual(layout, core.createLayout(IDS, 'another-fixture-class'));
});

test('late joins, reconnects, missing members, and a changed seed retain every reserved slot', () => {
  const early = core.createLayout(IDS.slice(0, 12), 'fixture-class-2026'), before = snapshot(early);
  const grown = core.createLayout(IDS, 'fixture-class-2026', early);
  for (const id of IDS.slice(0, 12)) assert.equal(grown[id], early[id]);
  assert.equal(snapshot(early), before);
  assert.deepEqual(core.createLayout(IDS.slice(0, 3), 'changed-seed', grown), grown);
  assert.deepEqual(core.createLayout([...IDS].reverse(), 'changed-seed', grown), grown);
});

test('student identifiers do not write through object prototypes', () => {
  const result = core.createLayout(['__proto__', 'constructor', 'toString'], 'fixture');
  assert.equal(Object.getPrototypeOf(result), null);
  assert.equal(Object.keys(result).length, 3);
  assert.equal(new Set(Object.values(result)).size, 3);
});

test('invalid member lists and corrupted reservations fail without changing existing assignments', () => {
  for (const ids of [null, 'student', [1], [''], ['same', 'same'], [...IDS, 'extra']]) assert.throws(() => core.createLayout(ids, 'fixture'));
  for (const slot of [-1, 21, 0.5, NaN, Infinity, '1']) assert.throws(() => core.createLayout(['new'], 'fixture', { old: slot }));
  assert.throws(() => core.createLayout(['new'], 'fixture', { a: 1, b: 1 }));
  const before = snapshot(layout);
  assert.throws(() => core.createLayout(['late-extra'], 'fixture', layout), RangeError);
  assert.equal(snapshot(layout), before);
});

test('invalid territories, duplicate identities, duplicate slots, and excess countries are rejected', () => {
  for (const slot of [-1, 21, 0.5, NaN, Infinity, '0']) assert.throws(() => core.territory(DATA, slot, 81), RangeError);
  for (const tiles of [0, 80, 82, 100, 226, NaN, Infinity, '81']) assert.throws(() => core.territory(DATA, 0, tiles), RangeError);
  assert.throws(() => core.validate(DATA, null));
  assert.throws(() => core.validate(DATA, Array(22).fill({ id: 'a', slot: 0, tiles: 81 })));
  assert.throws(() => core.validate(DATA, [{ id: 4, slot: 0, tiles: 81 }]));
  assert.throws(() => core.validate(DATA, [{ id: 'a', slot: 0, tiles: 81 }, { id: 'a', slot: 1, tiles: 81 }]));
  assert.throws(() => core.validate(DATA, [{ id: 'a', slot: 0, tiles: 81 }, { id: 'b', slot: 0, tiles: 225 }]));
});

test('growth returns a new view object and keeps original country, assignment, and atlas data unchanged', () => {
  const country = { id: IDS[0], slot: layout[IDS[0]], tiles: 81, era: 4, internalBuildings: [{ x: 4, y: 4 }] };
  const before = snapshot({ country, layout, DATA });
  const updated = core.growth(DATA, country, 121);
  assert.notEqual(updated, country);
  assert.equal(updated.tiles, 121);
  assert.equal(updated.era, 4);
  assert.equal(updated.internalBuildings, country.internalBuildings);
  assert.equal(snapshot({ country, layout, DATA }), before);
});

test('ESM conversion preserves the original reference hashing, PRNG, shuffle, and slot rules', () => {
  const context = { module: { exports: {} } };
  runInNewContext(readFileSync(new URL('../public/game/atlas/src/atlas-core.js', import.meta.url), 'utf8'), context);
  const original = context.module.exports;
  for (const seed of ['fixture-class-2026', '', '학급-21', 0, 42]) {
    assert.equal(core.hash(seed), original.hash(seed));
    const a = core.random(seed), b = original.random(seed);
    for (let i = 0; i < 32; i++) assert.equal(a(), b());
    assert.equal(snapshot(core.shuffle(IDS, seed)), snapshot(original.shuffle(IDS, seed)));
    assert.equal(snapshot(core.createLayout(IDS, seed)), snapshot(original.createLayout(IDS, seed)));
  }
});
