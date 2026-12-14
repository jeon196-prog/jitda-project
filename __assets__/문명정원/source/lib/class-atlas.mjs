/** Classroom map reservations live outside nation_json and its CAS revision.
 * A departed player's immutable ID keeps its slot until an explicit map migration.
 */
export const CLASS_ATLAS_VERSION = 'korea-atlas-1';
export const CLASS_ATLAS_CAPACITY = 21;

function slotOrder(seed) {
  let value = 2166136261;
  for (const character of seed) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  const random = () => {
    value += 0x6D2B79F5;
    let next = Math.imul(value ^ (value >>> 15), value | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
  const slots = Array.from({ length: CLASS_ATLAS_CAPACITY }, (_, index) => index);
  for (let index = slots.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [slots[index], slots[other]] = [slots[other], slots[index]];
  }
  return slots;
}

const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
const metadata = (status, reason) => ({ version: CLASS_ATLAS_VERSION, status, capacity: CLASS_ATLAS_CAPACITY, ...(reason ? { reason } : {}) });
const legacy = reason => ({ atlas: metadata('legacy', reason), slots: new Map() });

/** Called only after the game's existing classroom authentication succeeds.
 * First viewing a map may reserve positions, but never rewrites a saved nation.
 * D1 batches serialize competing first views; UNIQUE keys also make replays safe.
 */
export async function ensureClassAtlas(db, roomId, timestamp = Date.now(), { requirePlayEnabled = false } = {}) {
  const statement = (sql, args = []) => db.prepare(sql).bind(...args);
  const one = (sql, args = []) => statement(sql, args).first();
  const many = async (sql, args = []) => (await statement(sql, args).all()).results || [];
  const members = () => many('SELECT id FROM players WHERE room_id = ? ORDER BY id', [roomId]);
  const reservations = () => many('SELECT player_id, slot FROM class_atlas_slots WHERE room_id = ? ORDER BY slot', [roomId]);
  const playGuard = requirePlayEnabled ? ' AND EXISTS (SELECT 1 FROM rooms WHERE id = ? AND play_enabled = 1)' : '';
  const playGuardArgs = requirePlayEnabled ? [roomId] : [];
  try {
    const current = await members();
    // Preserve the game's 50-pupil classroom limit, using its island view here.
    if (current.length > CLASS_ATLAS_CAPACITY) return legacy('member-limit');
    let map = await one('SELECT map_version, seed FROM class_atlas_maps WHERE room_id = ?', [roomId]);
    if (!map) {
      await db.batch([statement(`INSERT OR IGNORE INTO class_atlas_maps (room_id, map_version, seed, created_at)
        SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM rooms WHERE id = ?)
        AND (SELECT COUNT(*) FROM players WHERE room_id = ?) <= ?${playGuard}`,
      [roomId, CLASS_ATLAS_VERSION, newSeed(), timestamp, roomId, roomId, CLASS_ATLAS_CAPACITY, ...playGuardArgs])]);
      map = await one('SELECT map_version, seed FROM class_atlas_maps WHERE room_id = ?', [roomId]);
    }
    if (!map) return legacy('member-limit');
    if (map.map_version !== CLASS_ATLAS_VERSION) return legacy('version-mismatch');
    const saved = await reservations();
    const slots = new Map(saved.map(row => [row.player_id, row.slot]));
    const pending = current.filter(row => !slots.has(row.id));
    // Departed pupils remain reserved; never recycle a position on a normal read.
    if (saved.length + pending.length > CLASS_ATLAS_CAPACITY) return legacy('reserved-capacity');
    if (pending.length) {
      const preferred = slotOrder(map.seed);
      const values = preferred.map(() => '(?, ?)').join(', ');
      const priorities = preferred.flatMap((slot, priority) => [slot, priority]);
      await db.batch(pending.map(player => statement(`WITH preferred(slot, priority) AS (VALUES ${values})
        INSERT OR IGNORE INTO class_atlas_slots (room_id, player_id, slot, assigned_at)
        SELECT ?, ?, preferred.slot, ? FROM preferred
        WHERE NOT EXISTS (SELECT 1 FROM class_atlas_slots WHERE room_id = ? AND slot = preferred.slot)
        AND NOT EXISTS (SELECT 1 FROM class_atlas_slots WHERE room_id = ? AND player_id = ?)
        AND EXISTS (SELECT 1 FROM players WHERE id = ? AND room_id = ?)
        AND EXISTS (SELECT 1 FROM class_atlas_maps WHERE room_id = ? AND map_version = ?)
        AND (SELECT COUNT(*) FROM players WHERE room_id = ?) <= ?
        ${playGuard}
        ORDER BY preferred.priority LIMIT 1`, [...priorities, roomId, player.id, timestamp,
        roomId, roomId, player.id, player.id, roomId, roomId, CLASS_ATLAS_VERSION, roomId, CLASS_ATLAS_CAPACITY, ...playGuardArgs])));
    }
    const latest = await members();
    if (latest.length > CLASS_ATLAS_CAPACITY) return legacy('member-limit');
    const persisted = new Map((await reservations()).map(row => [row.player_id, row.slot]));
    if (latest.some(row => !persisted.has(row.id))) return legacy('assignment-pending');
    return { atlas: metadata('ready'), slots: persisted };
  } catch (error) {
    // An older local database can still show its existing island map until the
    // additive migration is applied. Other storage errors remain real errors.
    if (/no such table:\s*(?:class_atlas_maps|class_atlas_slots)\b/i.test(String(error?.message))) return legacy('migration-required');
    throw error;
  }
}
