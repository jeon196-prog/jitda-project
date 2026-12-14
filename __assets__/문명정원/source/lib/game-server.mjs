import * as defaultEngine from '../public/game/civ-engine.mjs';
import { ensureClassAtlas } from './class-atlas.mjs';
import {SCENARIO_REWARD_IDS} from '../public/game/scenario-data.mjs';
import {STUDENT_HEARTBEAT_INTERVAL_MS, STUDENT_ONLINE_WINDOW_MS, isStudentOnline} from './student-presence.mjs';

const JSON_LIMIT = 16 * 1024;
const SESSION_TTL = 30 * 24 * 60 * 60 * 1000;
const CHALLENGE_TTL = 10 * 60 * 1000;
const PIN_ITERATIONS = 100000;
const PIN_LOCK_MS = 10 * 60 * 1000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SOCIAL_RESOURCES = Object.freeze(['wood', 'grain', 'stone', 'metal', 'celadon', 'coin', 'paper', 'energy']);
const GIFT_AMOUNTS = Object.freeze([10, 20, 30]);
const TRADE_AMOUNTS = Object.freeze([10, 20, 30, 40, 50]);
const kstDay = (timestamp) => new Date(timestamp + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
const encoder = new TextEncoder();

class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
const fail = (status, code, message) => { throw new ApiError(status, code, message); };
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const randomHex = (size = 32) => hex(crypto.getRandomValues(new Uint8Array(size)));
const changes = (result) => Number(result?.meta?.changes ?? 0);
const clone = (value) => JSON.parse(JSON.stringify(value));

function json(payload, status = 200) {
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}
function nameText(value, label, min = 2, max = 16) {
  if (typeof value !== 'string') fail(400, 'INVALID_NAME', `${label}을(를) 입력해 주세요.`);
  const clean = value.normalize('NFKC').trim().replace(/\s+/gu, ' ');
  if (Array.from(clean).length < min || Array.from(clean).length > max || /[\p{C}<>]/u.test(clean)) {
    fail(400, 'INVALID_NAME', `${label}은(는) ${min}~${max}자로 입력해 주세요.`);
  }
  return clean;
}
function pinText(value) {
  if (typeof value !== 'string' || !/^\d{4,8}$/.test(value)) fail(400, 'INVALID_PIN', '비밀 번호는 숫자 4~8자리로 정해 주세요.');
  return value;
}
function roomCode(value) {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) fail(400, 'INVALID_CODE', '교실 코드 6자리를 확인해 주세요.');
  return code;
}
async function sha256(value) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
}
async function derivePin(pin, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: PIN_ITERATIONS, hash: 'SHA-256' }, key, 256);
  return hex(new Uint8Array(bits));
}
function sameHash(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}
async function bodyJson(request) {
  if (Number(request.headers.get('content-length') || 0) > JSON_LIMIT) fail(413, 'BODY_TOO_LARGE', '요청 내용이 너무 큽니다.');
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) fail(415, 'JSON_REQUIRED', 'JSON 형식으로 요청해 주세요.');
  const reader = request.body?.getReader();
  if (!reader) fail(400, 'INVALID_JSON', '요청 내용을 확인해 주세요.');
  const chunks = []; let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > JSON_LIMIT) { await reader.cancel(); fail(413, 'BODY_TOO_LARGE', '요청 내용이 너무 큽니다.'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  let value;
  try { value = JSON.parse(new TextDecoder().decode(bytes)); } catch { fail(400, 'INVALID_JSON', '요청 내용을 확인해 주세요.'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(400, 'INVALID_JSON', '요청 내용을 확인해 주세요.');
  return value;
}

export function createGameHandler({ db, engine = defaultEngine, data, now = () => Date.now() } = {}) {
  const statement = (sql, args = []) => db.prepare(sql).bind(...args);
  const one = (sql, args = []) => statement(sql, args).first();
  const many = async (sql, args = []) => (await statement(sql, args).all()).results || [];
  const run = (sql, args = []) => statement(sql, args).run();
  const playEnabled = (room) => Number(room.play_enabled) === 1;
  const roomPublic = (room) => ({ code: room.code, name: room.name, teacherName: room.teacher_name, startEra: Number(room.start_era || 0), playEnabled: playEnabled(room) });
  const settings = (room) => ({ open: Boolean(room.is_open), isOpen: Boolean(room.is_open), joinOpen: Boolean(room.is_open), playEnabled: playEnabled(room), startEra: Number(room.start_era || 0), maxMembers: 50 });
  const requirePlay = (room) => {
    if (!playEnabled(room)) fail(403, 'PLAY_PAUSED', '선생님이 지금은 게임 사용을 꺼 두셨어요. 수업 시간에 다시 만나요.');
  };
  const requireCurrentPlay = async (roomId) => {
    const room = await one('SELECT play_enabled FROM rooms WHERE id = ?', [roomId]);
    if (!room) fail(401, 'ROOM_UNAVAILABLE', '교실을 찾을 수 없습니다.');
    requirePlay(room);
  };
  const getState = (player) => {
    try {
      // Existing saved nations receive additive collection fields in memory;
      // the next successful CAS mutation persists that exact migrated state.
      const parsed = JSON.parse(player.nation_json);
      const state = engine.normalizeNation(parsed, data);
      if (!engine.validateNation(state, data)?.ok) fail(500, 'STATE_UNAVAILABLE', '나라 기록을 불러올 수 없습니다. 선생님께 알려 주세요.');
      return state;
    } catch { fail(500, 'STATE_UNAVAILABLE', '나라 기록을 불러올 수 없습니다. 선생님께 알려 주세요.'); }
  };
  const cycleOf = state => state.rebirth?.cycle || 0;
  function requireCycle(context, payload) {
    const cycle = cycleOf(getState(requirePlayer(context)));
    if ((payload.cycle !== undefined && (!Number.isSafeInteger(payload.cycle) || payload.cycle !== cycle)) || (cycle > 0 && payload.cycle === undefined)) {
      fail(409, 'CYCLE_CHANGED', '환생으로 새로운 나라가 시작되었어요. 화면을 새로고침해 주세요.');
    }
    context.requestCycle = cycle;
  }
  async function requireUnchangedCycle(context) {
    const player = await one('SELECT * FROM players WHERE id = ? AND room_id = ?', [context.player.id, context.room.id]);
    if (!player) fail(401, 'PLAYER_UNAVAILABLE', '나라를 찾을 수 없습니다.');
    if (cycleOf(getState(player)) !== context.requestCycle) fail(409, 'CYCLE_CHANGED', '환생으로 새로운 나라가 시작되었어요. 화면을 새로고침해 주세요.');
  }

  // Both checks are repeated inside the reset CAS. A concurrently arriving gift
  // must either exist before the reset (and block it), or observe the new nation.
  const settledEscrowSql = `NOT EXISTS (SELECT 1 FROM resource_gifts WHERE room_id = players.room_id AND status = 'pending' AND (from_player_id = players.id OR to_player_id = players.id))
    AND NOT EXISTS (SELECT 1 FROM trade_offers WHERE room_id = players.room_id AND seller_id = players.id AND status IN ('open', 'accepted'))`;
  async function rebirthStatus(context, state = getState(requirePlayer(context))) {
    const player = requirePlayer(context);
    const pending = await one(`SELECT
      (SELECT COUNT(*) FROM resource_gifts WHERE room_id = ? AND status = 'pending' AND (from_player_id = ? OR to_player_id = ?)) AS gifts,
      (SELECT COUNT(*) FROM trade_offers WHERE room_id = ? AND seller_id = ? AND status IN ('open', 'accepted')) AS trades`,
    [context.room.id, player.id, player.id, context.room.id, player.id]);
    pending.gifts = Number(pending.gifts); pending.trades = Number(pending.trades); pending.total = pending.gifts + pending.trades;
    const status = engine.getRebirthStatus(state, data); const blocked = pending.total > 0;
    return { ...status, eligible: Boolean(status.eligible && !blocked), canRebirth: Boolean(status.eligible && !blocked), engineEligible: Boolean(status.eligible), blocked, pending,
      blockingMessage: blocked ? '받거나 보낸 선물과 판매 중이거나 수령할 교역을 먼저 정리해 주세요.' : null };
  }
  const historyPlayerPublic = player => ({ id: player.id, nickname: player.nickname, nationName: player.nation_name });
  const historySummary = row => {
    const record = JSON.parse(row.record_json);
    return { id: row.id, playerId: row.player_id, cycle: row.cycle, nationName: record.nationName, era: record.era,
      summary: record.summary, tradition: record.tradition, createdAt: record.createdAt, completedAt: record.completedAt };
  };
  async function histories(context, url) {
    const playerId = url.searchParams.get('playerId') || context.player?.id;
    const target = await one('SELECT id, nickname, nation_name FROM players WHERE id = ? AND room_id = ?', [String(playerId || ''), context.room.id]);
    if (!target) fail(404, 'HISTORY_NOT_FOUND', '이 교실의 나라 역사를 찾을 수 없습니다.');
    const rawOffset = url.searchParams.get('offset') ?? '0'; const rawLimit = url.searchParams.get('limit') ?? '20';
    if (!/^\d{1,9}$/.test(rawOffset) || !/^\d{1,3}$/.test(rawLimit)) fail(400, 'INVALID_PAGE', '역사관 페이지를 확인해 주세요.');
    const offset = Number(rawOffset); const limit = Math.max(1, Math.min(50, Number(rawLimit)));
    const count = await one('SELECT COUNT(*) AS total FROM nation_histories WHERE room_id = ? AND player_id = ?', [context.room.id, target.id]);
    const records = await many('SELECT * FROM nation_histories WHERE room_id = ? AND player_id = ? ORDER BY cycle DESC LIMIT ? OFFSET ?', [context.room.id, target.id, limit, offset]);
    return { histories: records.map(historySummary), player: historyPlayerPublic(target), pagination: { offset, limit, total: Number(count.total), hasMore: offset + records.length < Number(count.total) } };
  }
  async function history(context, id) {
    const row = await one('SELECT * FROM nation_histories WHERE id = ? AND room_id = ?', [id, context.room.id]);
    if (!row) fail(404, 'HISTORY_NOT_FOUND', '이 교실의 나라 역사를 찾을 수 없습니다.');
    const player = await one('SELECT id, nickname, nation_name FROM players WHERE id = ? AND room_id = ?', [row.player_id, context.room.id]);
    if (!player) fail(404, 'HISTORY_NOT_FOUND', '이 교실의 나라 역사를 찾을 수 없습니다.');
    return { history: { id: row.id, playerId: row.player_id, cycle: row.cycle, createdAt: row.created_at, record: JSON.parse(row.record_json) }, player: historyPlayerPublic(player) };
  }
  async function performRebirth(context, payload) {
    const player = requirePlayer(context);
    if (payload.confirmation !== '환생') fail(400, 'REBIRTH_CONFIRMATION_REQUIRED', '초기화 내용을 확인한 뒤 환생이라고 입력해 주세요.');
    if (typeof payload.requestId !== 'string' || !/^[A-Za-z0-9_-]{8,80}$/.test(payload.requestId)) fail(400, 'INVALID_REQUEST_ID', '요청 번호를 확인해 주세요.');
    if (!Number.isSafeInteger(payload.expectedCycle) || payload.expectedCycle < 0) fail(400, 'INVALID_CYCLE', '현재 회차를 확인해 주세요.');
    if (payload.keepFace !== undefined && typeof payload.keepFace !== 'boolean') fail(400, 'INVALID_FACE_CHOICE', '얼굴 유지 여부를 확인해 주세요.');
    const nationName = nameText(payload.nationName === undefined ? player.nation_name : payload.nationName, '나라 이름');
    const canonical = { expectedCycle: payload.expectedCycle, tradition: payload.tradition ?? null, nationName, keepFace: payload.keepFace === true };
    // An omitted name means "keep it". Hash that request intent rather than a
    // mutable current name, so retries still work after a later ordinary rename.
    const hash = await sha256(JSON.stringify({ ...canonical, nationName: payload.nationName === undefined ? null : nationName }));
    const responseFor = async (row, replayed) => {
      const latest = await one('SELECT * FROM players WHERE id = ? AND room_id = ?', [player.id, context.room.id]);
      const nation = getState(latest);
      return { nation, score: engine.getScore(nation, data), rebirth: await rebirthStatus({ ...context, player: latest }, nation),
        result: { ok: true, cycle: row.cycle + 1, archiveId: row.id, replayed, message: replayed ? '이미 완료된 환생 기록을 확인했어요.' : '지난 나라를 역사관에 남기고 새 문명을 시작했어요.' } };
    };
    const replay = async () => {
      const saved = await one('SELECT * FROM nation_histories WHERE player_id = ? AND room_id = ? AND request_id = ?', [player.id, context.room.id, payload.requestId]);
      if (!saved) return null;
      if (saved.payload_hash !== hash) fail(409, 'REQUEST_REUSED', '같은 요청 번호로 다른 환생을 실행할 수 없어요.');
      return responseFor(saved, true);
    };
    // Retry is deliberately checked before current-cycle validation. Replaying a
    // successful reset must return the latest nation rather than reset it twice.
    const repeated = await replay(); if (repeated) return repeated;
    requireCycle(context, payload);
    const state = getState(player);
    if (payload.expectedCycle !== cycleOf(state)) fail(409, 'CYCLE_CHANGED', '이미 회차가 바뀌었어요. 화면을 새로고침해 주세요.');
    const status = await rebirthStatus(context, state);
    if (status.blocked) fail(409, 'REBIRTH_ESCROW_PENDING', status.blockingMessage);
    if (!status.eligible) fail(400, 'REBIRTH_LOCKED', '최종 시대와 이번 회차의 학습 조건을 먼저 달성해 주세요.');
    const result = engine.rebirth(state, canonical, data);
    if (!result?.ok) fail(400, result?.code || 'REBIRTH_REJECTED', result?.message || '아직 환생할 수 없어요.');
    if (!engine.validateNation(state, data)?.ok) fail(500, 'INVALID_NATION', '새 나라 기록을 확인하지 못했습니다.');
    const timestamp = now(); const id = randomHex(16); const mutation = randomHex(16);
    const saved = await db.batch([
      statement(`UPDATE players SET nation_json = ?, nation_name = ?, version = version + 1, last_mutation = ?, updated_at = ?
        WHERE id = ? AND room_id = ? AND version = ?
        AND EXISTS (SELECT 1 FROM rooms WHERE id = players.room_id AND play_enabled = 1)
        AND NOT EXISTS (SELECT 1 FROM nation_histories WHERE player_id = players.id AND (cycle = ? OR request_id = ?))
        AND ${settledEscrowSql}`,
      [JSON.stringify(state), state.nationName || state.name || nationName, mutation, timestamp, player.id, context.room.id, player.version, payload.expectedCycle, payload.requestId]),
      statement(`INSERT INTO nation_histories (id, room_id, player_id, cycle, request_id, payload_hash, record_json, created_at)
        SELECT ?, ?, ?, ?, ?, ?, ?, ? FROM players WHERE id = ? AND room_id = ? AND last_mutation = ?`,
      [id, context.room.id, player.id, payload.expectedCycle, payload.requestId, hash, JSON.stringify(result.archive), timestamp, player.id, context.room.id, mutation]),
      statement('DELETE FROM challenges WHERE player_id = ? AND room_id = ? AND used_at IS NULL AND EXISTS (SELECT 1 FROM players WHERE id = ? AND last_mutation = ?)', [player.id, context.room.id, player.id, mutation]),
    ]);
    if (!changes(saved[0])) {
      await requireCurrentPlay(context.room.id);
      const repeatedAfterRace = await replay(); if (repeatedAfterRace) return repeatedAfterRace;
      await requireUnchangedCycle(context);
      if ((await rebirthStatus(context)).blocked) fail(409, 'REBIRTH_ESCROW_PENDING', '선물과 교역이 도착했어요. 먼저 정리해 주세요.');
      fail(409, 'STATE_CHANGED', '나라 기록이 먼저 바뀌었어요. 다시 확인해 주세요.');
    }
    if (!changes(saved[1])) fail(500, 'REBIRTH_SAVE_FAILED', '역사관 저장을 확인하지 못했습니다. 같은 요청으로 다시 확인해 주세요.');
    return responseFor({ id, cycle: payload.expectedCycle }, false);
  }

  async function newSession(roomId, role, playerId = null) {
    const token = randomHex();
    const tokenHash = await sha256(token);
    const timestamp = now();
    const studentGuard = role === 'student' ? ' AND EXISTS (SELECT 1 FROM rooms WHERE id = ? AND play_enabled = 1)' : '';
    const guardArgs = role === 'student' ? [roomId] : [];
    const saved = await db.batch([
      statement(`DELETE FROM sessions WHERE room_id = ? AND expires_at <= ?${studentGuard}`, [roomId, timestamp, ...guardArgs]),
      statement(`INSERT INTO sessions (token_hash, room_id, player_id, role, created_at, expires_at) SELECT ?, ?, ?, ?, ?, ? WHERE 1 = 1${studentGuard}`, [tokenHash, roomId, playerId, role, timestamp, timestamp + SESSION_TTL, ...guardArgs]),
    ]);
    if (role === 'student' && !changes(saved[1])) {
      await requireCurrentPlay(roomId);
      // A quick OFF → ON between the guarded INSERT and its recheck must not
      // return a bearer token that was never stored.
      fail(409, 'LOGIN_STATE_CHANGED', '교실 사용 상태가 바뀌었어요. 다시 입장해 주세요.');
    }
    return token;
  }

  async function authenticate(request) {
    const raw = request.headers.get('authorization') || '';
    const match = /^Bearer ([a-f0-9]{64})$/i.exec(raw);
    if (!match) fail(401, 'LOGIN_REQUIRED', '교실에 다시 들어와 주세요.');
    const session = await one('SELECT * FROM sessions WHERE token_hash = ? AND expires_at > ?', [await sha256(match[1]), now()]);
    if (!session) fail(401, 'SESSION_EXPIRED', '입장 시간이 만료되었습니다. 비밀 번호로 다시 들어와 주세요.');
    const room = await one('SELECT * FROM rooms WHERE id = ?', [session.room_id]);
    if (!room) fail(401, 'ROOM_UNAVAILABLE', '교실을 찾을 수 없습니다.');
    const player = session.role === 'student' ? await one('SELECT * FROM players WHERE id = ? AND room_id = ?', [session.player_id, room.id]) : null;
    if (session.role === 'student' && !player) fail(401, 'PLAYER_UNAVAILABLE', '나라를 찾을 수 없습니다. 선생님께 알려 주세요.');
    return { session, room, player };
  }

  async function verifyStudentPin(player, pin) {
    const timestamp = now();
    if (player.locked_until > timestamp) fail(429, 'PIN_LOCKED', '비밀 번호를 여러 번 다르게 입력했어요. 잠시 후 다시 시도하거나 선생님께 요청해 주세요.');
    if (!sameHash(await derivePin(pin, player.pin_salt), player.pin_hash)) {
      await run('UPDATE players SET failed_attempts = CASE WHEN locked_until > 0 AND locked_until <= ? THEN 1 ELSE failed_attempts + 1 END, locked_until = CASE WHEN (CASE WHEN locked_until > 0 AND locked_until <= ? THEN 0 ELSE failed_attempts END) + 1 >= 5 THEN ? ELSE 0 END WHERE id = ? AND EXISTS (SELECT 1 FROM rooms WHERE id = players.room_id AND play_enabled = 1)', [timestamp, timestamp, timestamp + PIN_LOCK_MS, player.id]);
      await requireCurrentPlay(player.room_id);
      fail(401, 'PIN_MISMATCH', '이미 있는 별명이에요. 처음 정한 비밀 번호를 확인해 주세요.');
    }
    await run('UPDATE players SET failed_attempts = 0, locked_until = 0 WHERE id = ? AND EXISTS (SELECT 1 FROM rooms WHERE id = players.room_id AND play_enabled = 1)', [player.id]);
    await requireCurrentPlay(player.room_id);
  }

  async function verifyTeacherPin(room, pin) {
    const timestamp = now();
    if (room.teacher_locked_until > timestamp) fail(429, 'PIN_LOCKED', '비밀 번호를 여러 번 다르게 입력했습니다. 10분 후 다시 시도해 주세요.');
    if (!sameHash(await derivePin(pin, room.teacher_pin_salt), room.teacher_pin_hash)) {
      await run('UPDATE rooms SET teacher_failed_attempts = CASE WHEN teacher_locked_until > 0 AND teacher_locked_until <= ? THEN 1 ELSE teacher_failed_attempts + 1 END, teacher_locked_until = CASE WHEN (CASE WHEN teacher_locked_until > 0 AND teacher_locked_until <= ? THEN 0 ELSE teacher_failed_attempts END) + 1 >= 5 THEN ? ELSE 0 END WHERE id = ?', [timestamp, timestamp, timestamp + PIN_LOCK_MS, room.id]);
      fail(401, 'PIN_MISMATCH', '교실 코드와 교사 비밀 번호를 확인해 주세요.');
    }
    await run('UPDATE rooms SET teacher_failed_attempts = 0, teacher_locked_until = 0 WHERE id = ?', [room.id]);
  }

  async function createRoom(payload) {
    const className = nameText(payload.className, '교실 이름', 2, 32);
    const teacherName = payload.teacherName ? nameText(payload.teacherName, '선생님 별명', 1, 16) : '선생님';
    const pin = pinText(payload.pin);
    const startEra = payload.startEra === undefined ? 0 : payload.startEra;
    if (!Number.isInteger(startEra) || startEra < 0 || startEra > 7 || !data.eras.some((era) => era.id === startEra)) fail(400, 'INVALID_START_ERA', '교실의 시작 시대를 다시 선택해 주세요.');
    const salt = randomHex(16); const pinHash = await derivePin(pin, salt); const id = randomHex(16); const timestamp = now();
    let room;
    for (let attempt = 0; attempt < 8; attempt++) {
      const bytes = crypto.getRandomValues(new Uint8Array(6));
      const code = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
      const created = await run('INSERT OR IGNORE INTO rooms (id, code, name, teacher_name, teacher_pin_hash, teacher_pin_salt, is_open, start_era, teacher_failed_attempts, teacher_locked_until, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, 0, 0, ?)', [id, code, className, teacherName, pinHash, salt, startEra, timestamp]);
      if (changes(created)) { room = await one('SELECT * FROM rooms WHERE id = ?', [id]); break; }
    }
    if (!room) fail(503, 'ROOM_CREATE_FAILED', '교실을 만들지 못했습니다. 다시 눌러 주세요.');
    const token = await newSession(room.id, 'teacher');
    return { room: roomPublic(room), token, role: 'teacher', nickname: teacherName, members: [], settings: settings(room) };
  }

  async function joinRoom(payload) {
    const code = roomCode(payload.code); const nickname = nameText(payload.nickname, '별명'); const nicknameKey = nickname.toLocaleLowerCase('ko-KR'); const pin = pinText(payload.pin);
    const room = await one('SELECT * FROM rooms WHERE code = ?', [code]);
    if (!room) fail(404, 'ROOM_NOT_FOUND', '이 코드의 교실을 찾을 수 없습니다.');
    requirePlay(room);
    let player = await one('SELECT * FROM players WHERE room_id = ? AND nickname_key = ?', [room.id, nicknameKey]);
    if (player) {
      await verifyStudentPin(player, pin);
    } else {
      if (!room.is_open) fail(403, 'ROOM_CLOSED', '새 친구 입장이 잠겨 있어요. 선생님께 알려 주세요.');
      const nationName = nameText(payload.nationName || `${nickname}나라`, '나라 이름');
      const id = randomHex(16); const salt = randomHex(16); const timestamp = now();
      const nation = engine.createNation({ id, playerId: id, nickname, nationName, name: nationName, roomCode: code, startEra: Number(room.start_era || 0), createdAt: timestamp }, data);
      const validation = engine.validateNation(nation, data);
      if (!validation?.ok) fail(500, 'NATION_CREATE_FAILED', '나라를 만들지 못했습니다. 잠시 후 다시 들어와 주세요.');
      const created = await run('INSERT OR IGNORE INTO players (id, room_id, nickname, nickname_key, nation_name, pin_hash, pin_salt, nation_json, version, last_mutation, failed_attempts, locked_until, created_at, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, 0, ?, ? WHERE (SELECT COUNT(*) FROM players WHERE room_id = ?) < 50 AND EXISTS (SELECT 1 FROM rooms WHERE id = ? AND is_open = 1 AND play_enabled = 1)', [id, room.id, nickname, nicknameKey, nationName, await derivePin(pin, salt), salt, JSON.stringify(nation), '', timestamp, timestamp, room.id, room.id]);
      if (!changes(created)) {
        await requireCurrentPlay(room.id);
        player = await one('SELECT * FROM players WHERE room_id = ? AND nickname_key = ?', [room.id, nicknameKey]);
        if (!player) fail(409, 'ROOM_FULL', '이 교실에는 50명까지 함께할 수 있어요.');
        await verifyStudentPin(player, pin);
      } else player = await one('SELECT * FROM players WHERE id = ?', [id]);
    }
    const token = await newSession(room.id, 'student', player.id);
    await requireCurrentPlay(room.id);
    return { room: roomPublic(room), token, role: 'student', playerId: player.id, nickname: player.nickname, nation: getState(player), settings: settings(room) };
  }

  async function teacherLogin(payload) {
    const code = roomCode(payload.code); const pin = pinText(payload.pin);
    const room = await one('SELECT * FROM rooms WHERE code = ?', [code]);
    if (!room) fail(401, 'PIN_MISMATCH', '교실 코드와 교사 비밀 번호를 확인해 주세요.');
    await verifyTeacherPin(room, pin);
    return { room: roomPublic(room), token: await newSession(room.id, 'teacher'), role: 'teacher', nickname: room.teacher_name, settings: settings(room) };
  }

  function requirePlayer(context) {
    if (!context.player) fail(403, 'STUDENT_REQUIRED', '학생 별명으로 들어오면 나라를 꾸밀 수 있어요.');
    return context.player;
  }

  const presenceMetadata = timestamp => ({serverNow: timestamp, onlineWindowMs: STUDENT_ONLINE_WINDOW_MS, heartbeatIntervalMs: STUDENT_HEARTBEAT_INTERVAL_MS});
  async function heartbeat(context) {
    const player = requirePlayer(context); const timestamp = now();
    // A single guarded upsert throttles writes across multiple tabs, sessions and
    // Worker instances. A concurrent reset/paused classroom never edits a nation.
    await run(`INSERT INTO student_presence (player_id, room_id, last_seen_at)
      SELECT p.id, p.room_id, ? FROM players p
      JOIN sessions s ON s.player_id = p.id AND s.room_id = p.room_id
      WHERE p.id = ? AND p.room_id = ? AND s.token_hash = ? AND s.role = 'student' AND s.expires_at > ?
      ON CONFLICT (player_id) DO UPDATE SET last_seen_at = excluded.last_seen_at
      WHERE student_presence.room_id = excluded.room_id AND student_presence.last_seen_at <= ?`,
    [timestamp, player.id, context.room.id, context.session.token_hash, timestamp, timestamp - STUDENT_HEARTBEAT_INTERVAL_MS]);
    const current = await one(`SELECT p.last_seen_at FROM student_presence p
      JOIN sessions s ON s.player_id = p.player_id AND s.room_id = p.room_id
      WHERE p.player_id = ? AND p.room_id = ? AND s.token_hash = ? AND s.role = 'student' AND s.expires_at > ?`,
    [player.id, context.room.id, context.session.token_hash, timestamp]);
    if (!current) fail(401, 'SESSION_EXPIRED', '입장 시간이 만료되었습니다. 비밀 번호로 다시 들어와 주세요.');
    return {presence: {lastSeenAt: Number(current.last_seen_at), ...presenceMetadata(timestamp)}};
  }
  async function classroomPresence(context) {
    if (context.session.role !== 'teacher') fail(403, 'TEACHER_REQUIRED', '선생님 화면에서 학생 접속 상태를 확인할 수 있습니다.');
    const timestamp = now();
    const students = await many(`SELECT p.id AS player_id, sp.last_seen_at,
      EXISTS (SELECT 1 FROM sessions s WHERE s.player_id = p.id AND s.room_id = p.room_id AND s.role = 'student' AND s.expires_at > ?) AS has_active_session
      FROM players p LEFT JOIN student_presence sp ON sp.player_id = p.id AND sp.room_id = p.room_id
      WHERE p.room_id = ? ORDER BY p.nickname_key, p.id`, [timestamp, context.room.id]);
    return {presence: {...presenceMetadata(timestamp), students: students.map(row => {
      const lastSeenAt = row.last_seen_at === null ? null : Number(row.last_seen_at);
      return {playerId: row.player_id, lastSeenAt, online: isStudentOnline(lastSeenAt, timestamp, Number(row.has_active_session) === 1)};
    })}};
  }

  async function reactionSummary(roomId, viewerId = null, targetId = null) {
    const rows = await many(`SELECT to_player_id, kind, COUNT(*) AS count FROM reactions WHERE room_id = ?${targetId ? ' AND to_player_id = ?' : ''} GROUP BY to_player_id, kind`, targetId ? [roomId, targetId] : [roomId]);
    const summary = {};
    for (const row of rows) {
      summary[row.to_player_id] ||= { beautiful: 0, creative: 0, historical: 0, total: 0 };
      summary[row.to_player_id][row.kind] = Number(row.count);
      summary[row.to_player_id].total += Number(row.count);
    }
    const own = viewerId ? await many('SELECT to_player_id, kind FROM reactions WHERE room_id = ? AND from_player_id = ?', [roomId, viewerId]) : [];
    const selected = {};
    for (const row of own) { selected[row.to_player_id] ||= []; selected[row.to_player_id].push(row.kind); }
    return { summary, selected };
  }

  async function board(context) {
    const rows = await many('SELECT id, nickname, nation_name, nation_json, updated_at FROM players WHERE room_id = ? ORDER BY created_at, id LIMIT 50', [context.room.id]);
    const { atlas, slots } = await ensureClassAtlas(db, context.room.id, now(), { requirePlayEnabled: context.session.role === 'student' });
    const { summary, selected } = await reactionSummary(context.room.id, context.player?.id);
    return { room: roomPublic(context.room), settings: settings(context.room), atlas, members: rows.map((row) => {
      const state = getState(row); const reaction = summary[row.id] || { beautiful: 0, creative: 0, historical: 0, total: 0 };
      // Only public scenery is projected onto the class atlas. Higher-era
      // landmarks come first so a developed country retains its distinct look.
      const kinds = new Map();
      for (const building of state.buildings || []) {
        const definition = data.buildings.find(item => item.id === building.id);
        if (!definition) continue;
        const previous = kinds.get(definition.kind);
        if (!previous || building.level > previous.level) kinds.set(definition.kind, { kind: definition.kind, level: building.level, era: definition.era });
      }
      const landmarks = [...kinds.values()].sort((a,b) => b.era-a.era || b.level-a.level || a.kind.localeCompare(b.kind)).slice(0,6).map(({kind,level}) => ({kind,level}));
      return { id: row.id, nickname: row.nickname, nationName: row.nation_name, atlasSlot: atlas.status === 'ready' ? slots.get(row.id) ?? null : null, era: state.era, score: engine.getScore(state, data), developmentVisualLevel: engine.getDevelopmentStatus(state, data).visualLevel, buildingCount: state.buildings?.length || 0, characterCount: state.characters?.length || state.ownedCharacters?.length || 0, treasureCount: state.treasures.length, exhibitCount: state.exhibits.filter(Boolean).length, landLevel: state.landLevel, landSize: engine.getGridSize(state), landmarks, likes: reaction.total, reactions: reaction, myReactions: selected[row.id] || [], updatedAt: row.updated_at };
    }) };
  }

  async function visit(context, targetId) {
    const target = await one('SELECT id, nickname, nation_name, nation_json, updated_at FROM players WHERE id = ? AND room_id = ?', [targetId, context.room.id]);
    if (!target) fail(404, 'NATION_NOT_FOUND', '이 교실에서 나라를 찾을 수 없습니다.');
    const state = getState(target); const { summary, selected } = await reactionSummary(context.room.id, context.player?.id, targetId);
    const reaction = summary[targetId] || { beautiful: 0, creative: 0, historical: 0, total: 0 };
    const nation = clone(state);
    nation.avatarProfile = engine.getAvatarProfile(state, data);
    nation.developmentVisualLevel = engine.getDevelopmentStatus(state, data).visualLevel;
    nation.villageDevelopmentLevels = engine.getVillageIdentity(state, data).developmentLevels;
    nation.publicScenarioRewardIds = (state.scenarioRewards || []).filter(id => SCENARIO_REWARD_IDS.includes(id));
    const visibleCharacterIds = new Set((state.villageCharacterIds || []).filter(id => state.characters.some(character => character.id === id)));
    nation.villageCharacterIds = [...visibleCharacterIds].slice(0, 6);
    nation.characters = state.characters.filter(character => visibleCharacterIds.has(character.id));
    // Friends see the worn appearance, not purchases or learning requirements.
    nation.cosmetics = {equipped:clone(engine.getCosmetics(state).equipped)};
    // Visiting shows the exhibition, not another pupil's answer/attempt history.
    for (const key of ['answerHistory', 'questionHistory', 'attempts', 'answers', 'learningLog', 'mastered', 'activity', 'dailyTasks', 'resources', 'production', 'development', 'hiddenMissions', 'scenarioProgress', 'scenarioRewards', 'scenarioAccess', 'legacyScenarioResearch', 'milestonesClaimed', 'merchantDaily', 'cosmeticStudy']) delete nation[key];
    return { player: { id: target.id, nickname: target.nickname, nationName: target.nation_name, updatedAt: target.updated_at }, nation, score: engine.getScore(state, data), likes: reaction.total, reactions: reaction, myReactions: selected[targetId] || [], room: roomPublic(context.room) };
  }

  async function react(context, payload) {
    const player = requirePlayer(context); const targetId = String(payload.playerId || ''); const kind = payload.kind;
    if (!['beautiful', 'creative', 'historical'].includes(kind)) fail(400, 'INVALID_REACTION', '응원 종류를 확인해 주세요.');
    if (targetId === player.id) fail(400, 'OWN_REACTION', '친구의 나라에 응원을 남겨 주세요.');
    const target = await one('SELECT id FROM players WHERE id = ? AND room_id = ?', [targetId, context.room.id]);
    if (!target) fail(404, 'NATION_NOT_FOUND', '이 교실에서 나라를 찾을 수 없습니다.');
    const id = `${player.id}:${targetId}:${kind}`;
    const existing = await one('SELECT id FROM reactions WHERE id = ?', [id]);
    const cycleGuard = "EXISTS (SELECT 1 FROM players WHERE id = ? AND COALESCE(json_extract(nation_json, '$.rebirth.cycle'), 0) = ?)";
    if (existing) await run(`DELETE FROM reactions WHERE id = ? AND room_id = ? AND from_player_id = ? AND EXISTS (SELECT 1 FROM rooms WHERE id = ? AND play_enabled = 1) AND ${cycleGuard}`, [id, context.room.id, player.id, context.room.id, player.id, context.requestCycle]);
    else await run(`INSERT OR IGNORE INTO reactions (id, room_id, from_player_id, to_player_id, kind, created_at) SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM rooms WHERE id = ? AND play_enabled = 1) AND ${cycleGuard}`, [id, context.room.id, player.id, targetId, kind, now(), context.room.id, player.id, context.requestCycle]);
    await requireCurrentPlay(context.room.id);
    await requireUnchangedCycle(context);
    const { summary, selected } = await reactionSummary(context.room.id, player.id, targetId);
    const reactions = summary[targetId] || { beautiful: 0, creative: 0, historical: 0, total: 0 };
    return { playerId: targetId, active: (selected[targetId] || []).includes(kind), kind, reactions, likes: reactions.total, myReactions: selected[targetId] || [] };
  }

  function unlockedResources(state) {
    const unlocked = new Set(['wood', 'grain', ...data.eras.filter(era => era.id <= state.era).map(era => era.currency)]);
    return SOCIAL_RESOURCES.filter(resource => unlocked.has(resource));
  }

  function requireResource(state, resource) {
    if (!SOCIAL_RESOURCES.includes(resource)) fail(400, 'INVALID_RESOURCE', '나무·곡식 등 게임 자원만 주고받을 수 있어요.');
    if (!unlockedResources(state).includes(resource)) fail(400, 'RESOURCE_LOCKED', '양쪽 친구가 모두 배운 시대의 자원만 주고받을 수 있어요.');
  }

  function requireAmount(amount, allowed) {
    if (!Number.isInteger(amount) || !allowed.includes(amount)) fail(400, 'INVALID_AMOUNT', `${allowed.join('·')}개 중에서 골라 주세요.`);
  }

  function changeResources(state, cost = {}, reward = {}) {
    for (const [resource, amount] of Object.entries(cost)) {
      if (!Number.isSafeInteger(state.resources[resource]) || state.resources[resource] < amount) fail(400, 'NOT_ENOUGH_RESOURCES', '보낼 자원이 부족해요. 역사 문제를 풀거나 장터를 이용해 보세요.');
    }
    for (const [resource, amount] of Object.entries(cost)) state.resources[resource] -= amount;
    for (const [resource, amount] of Object.entries(reward)) state.resources[resource] = (state.resources[resource] || 0) + amount;
  }

  const giftPublic = row => ({
    id: row.id, fromPlayerId: row.from_player_id, toPlayerId: row.to_player_id,
    fromNickname: row.from_nickname, toNickname: row.to_nickname,
    fromNationName: row.from_nation_name, toNationName: row.to_nation_name,
    resource: row.resource, amount: row.amount, status: row.status, day: row.created_day,
    createdAt: row.created_at, claimedAt: row.claimed_at, cancelledAt: row.cancelled_at,
  });
  const tradePublic = row => ({
    id: row.id, sellerId: row.seller_id, sellerNickname: row.seller_nickname, sellerNationName: row.seller_nation_name,
    buyerId: row.buyer_id, buyerNickname: row.buyer_nickname, buyerNationName: row.buyer_nation_name,
    giveResource: row.give_resource, giveAmount: row.give_amount, wantResource: row.want_resource, wantAmount: row.want_amount,
    status: row.status, day: row.created_day, createdAt: row.created_at,
    acceptedAt: row.accepted_at, claimedAt: row.claimed_at, cancelledAt: row.cancelled_at,
  });

  async function social(context) {
    const roomId = context.room.id; const viewerId = context.player?.id || null; const day = kstDay(now());
    const [members, inbox, outbox, all, open, mine, counts, sentTo] = await Promise.all([
      many('SELECT id, nickname, nation_name, nation_json FROM players WHERE room_id = ? ORDER BY created_at, id LIMIT 50', [roomId]),
      // Unclaimed escrow takes priority over completed history. Even after years
      // of play, taking one item reveals the next instead of hiding old deposits.
      viewerId ? many("SELECT * FROM resource_gifts WHERE room_id = ? AND to_player_id = ? ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC, id DESC LIMIT 100", [roomId, viewerId]) : [],
      viewerId ? many("SELECT * FROM resource_gifts WHERE room_id = ? AND from_player_id = ? ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC, id DESC LIMIT 100", [roomId, viewerId]) : [],
      viewerId ? [] : many('SELECT * FROM resource_gifts WHERE room_id = ? ORDER BY created_at DESC, id DESC LIMIT 100', [roomId]),
      many("SELECT t.* FROM trade_offers t WHERE t.room_id = ? AND t.status = 'open' AND EXISTS (SELECT 1 FROM players p WHERE p.id = t.seller_id AND p.room_id = t.room_id) ORDER BY t.created_at DESC, t.id DESC LIMIT 150", [roomId]),
      viewerId ? many("SELECT * FROM trade_offers WHERE room_id = ? AND (seller_id = ? OR buyer_id = ?) ORDER BY CASE WHEN seller_id = ? AND status IN ('open', 'accepted') THEN 0 ELSE 1 END, created_at DESC, id DESC LIMIT 100", [roomId, viewerId, viewerId, viewerId]) : many("SELECT * FROM trade_offers WHERE room_id = ? AND status != 'open' ORDER BY created_at DESC, id DESC LIMIT 100", [roomId]),
      viewerId ? one(`SELECT
        (SELECT COUNT(*) FROM resource_gifts WHERE room_id = ? AND from_player_id = ? AND created_day = ?) AS sent,
        (SELECT COUNT(*) FROM resource_gifts WHERE room_id = ? AND to_player_id = ? AND created_day = ?) AS received,
        (SELECT COUNT(*) FROM trade_offers WHERE room_id = ? AND seller_id = ? AND status = 'open') AS open_count,
        (SELECT COUNT(*) FROM trade_offers WHERE room_id = ? AND seller_id = ? AND created_day = ?) AS created,
        (SELECT COUNT(*) FROM trade_offers WHERE room_id = ? AND buyer_id = ? AND accepted_day = ?) AS accepted`,
      [roomId, viewerId, day, roomId, viewerId, day, roomId, viewerId, roomId, viewerId, day, roomId, viewerId, day]) : { sent: 0, received: 0, open_count: 0, created: 0, accepted: 0 },
      viewerId ? many('SELECT to_player_id FROM resource_gifts WHERE room_id = ? AND from_player_id = ? AND created_day = ?', [roomId, viewerId, day]) : [],
    ]);
    return {
      day, room: roomPublic(context.room), viewerId, readOnly: !viewerId,
      resources: viewerId ? unlockedResources(getState(context.player)) : [...SOCIAL_RESOURCES],
      members: members.map(member => { const state = getState(member); return { id: member.id, nickname: member.nickname, nationName: member.nation_name, era: state.era, resources: unlockedResources(state) }; }),
      gifts: { inbox: inbox.map(giftPublic), outbox: outbox.map(giftPublic), all: all.map(giftPublic),
        sentToToday: sentTo.map(row => row.to_player_id),
        limits: { daily: 3, sentToday: counts.sent, remaining: Math.max(0, 3 - counts.sent), perFriend: 1, receiverDaily: 5, receivedToday: counts.received } },
      trades: { open: open.map(tradePublic), mine: mine.map(tradePublic),
        limits: { open: 3, openCount: counts.open_count, createDaily: 5, createdToday: counts.created, createRemaining: Math.max(0, 5 - counts.created), acceptDaily: 5, acceptedToday: counts.accepted, acceptRemaining: Math.max(0, 5 - counts.accepted) } },
    };
  }

  async function socialResponse(context, result, replayed = false) {
    // A retry always receives the latest nation, never an old cached balance.
    const player = await one('SELECT * FROM players WHERE id = ? AND room_id = ?', [context.player.id, context.room.id]);
    if (!player) fail(401, 'PLAYER_UNAVAILABLE', '나라를 찾을 수 없습니다. 선생님께 알려 주세요.');
    const nation = getState(player);
    return { nation, score: engine.getScore(nation, data), social: await social({ ...context, player }), result: { ...result, replayed } };
  }

  async function replaySocial(context, request) {
    const stored = await one('SELECT operation, payload_hash, result_json FROM social_requests WHERE player_id = ? AND request_id = ?', [context.player.id, request.id]);
    if (!stored) return null;
    if (stored.operation !== request.operation || stored.payload_hash !== request.hash) fail(409, 'REQUEST_REUSED', '같은 요청 번호로 다른 활동을 보낼 수 없어요. 화면을 다시 열어 주세요.');
    return socialResponse(context, JSON.parse(stored.result_json), true);
  }

  async function beginSocial(context, operation, payload, fields) {
    requirePlayer(context);
    if (typeof payload.requestId !== 'string' || !/^[A-Za-z0-9_-]{8,80}$/.test(payload.requestId)) fail(400, 'INVALID_REQUEST_ID', '요청 번호를 확인해 주세요. 화면을 다시 열어 주세요.');
    const canonical = Object.fromEntries(fields.map(field => [field, payload[field] ?? null]));
    const request = { id: payload.requestId, operation, hash: await sha256(JSON.stringify(canonical)) };
    request.replay = await replaySocial(context, request);
    return request;
  }

  async function commitSocial(context, { request, state, timestamp, table, entityId, guard, guardArgs, write, result }) {
    const player = context.player; const mutation = randomHex(16);
    state.lastActive = new Date(timestamp).toISOString();
    if (!engine.validateNation(state, data)?.ok) fail(400, 'INVALID_NATION', '나라 기록을 저장하지 못했어요. 자원 수를 확인해 주세요.');
    // The first CAS includes the escrow status and all daily limits. D1 executes
    // this batch atomically, so another claim/cancel cannot interleave its writes.
    const saved = await db.batch([
      statement(`UPDATE players SET nation_json = ?, nation_name = ?, version = version + 1, last_mutation = ?, updated_at = ?
        WHERE id = ? AND room_id = ? AND version = ?
        AND EXISTS (SELECT 1 FROM rooms WHERE id = players.room_id AND play_enabled = 1)
        AND NOT EXISTS (SELECT 1 FROM social_requests WHERE player_id = ? AND request_id = ?)
        AND (${guard})`, [JSON.stringify(state), state.nationName || player.nation_name, mutation, timestamp, player.id, context.room.id, player.version, player.id, request.id, ...guardArgs]),
      write(mutation),
      // entity_id is NOT NULL: an unexpected missing escrow write aborts and
      // rolls back the whole batch instead of leaving a changed resource balance.
      statement(`INSERT INTO social_requests (id, room_id, player_id, request_id, operation, payload_hash, entity_id, result_json, created_at)
        SELECT ?, ?, ?, ?, ?, ?, CASE WHEN EXISTS (SELECT 1 FROM ${table} WHERE id = ? AND last_mutation = ?) THEN ? ELSE NULL END, ?, ?
        FROM players WHERE id = ? AND room_id = ? AND last_mutation = ?`,
      [randomHex(16), context.room.id, player.id, request.id, request.operation, request.hash, entityId, mutation, entityId, JSON.stringify(result), timestamp, player.id, context.room.id, mutation]),
    ]);
    if (!changes(saved[0])) {
      await requireCurrentPlay(context.room.id);
      await requireUnchangedCycle(context);
      const replay = await replaySocial(context, request);
      if (replay) return replay;
      fail(409, 'STATE_CHANGED', '나라나 장터가 먼저 바뀌었어요. 새로고침하고 다시 확인해 주세요.');
    }
    if (!changes(saved[1]) || !changes(saved[2])) fail(500, 'SOCIAL_SAVE_FAILED', '주고받은 기록을 확인하지 못했어요. 같은 요청으로 다시 확인해 주세요.');
    return socialResponse(context, result);
  }

  async function sendGift(context, payload) {
    const request = await beginSocial(context, 'gift/send', payload, ['toPlayerId', 'resource', 'amount']);
    if (request.replay) return request.replay;
    const player = context.player; const state = getState(player); const timestamp = now(); const day = kstDay(timestamp);
    requireAmount(payload.amount, GIFT_AMOUNTS); requireResource(state, payload.resource);
    if (payload.toPlayerId === player.id) fail(400, 'OWN_GIFT', '선물은 같은 교실 친구에게 보내 주세요.');
    const target = await one('SELECT * FROM players WHERE id = ? AND room_id = ?', [String(payload.toPlayerId || ''), context.room.id]);
    if (!target) fail(404, 'PLAYER_NOT_FOUND', '이 교실의 친구를 찾을 수 없어요.');
    requireResource(getState(target), payload.resource);
    const sent = await one('SELECT COUNT(*) AS count FROM resource_gifts WHERE from_player_id = ? AND created_day = ?', [player.id, day]);
    if (sent.count >= 3) fail(429, 'GIFT_DAILY_LIMIT', '선물은 하루에 세 번까지 보낼 수 있어요. 내일 다시 만나요.');
    if (await one('SELECT id FROM resource_gifts WHERE from_player_id = ? AND to_player_id = ? AND created_day = ?', [player.id, target.id, day])) fail(429, 'GIFT_FRIEND_LIMIT', '이 친구에게는 오늘 이미 선물을 보냈어요.');
    const received = await one('SELECT COUNT(*) AS count FROM resource_gifts WHERE to_player_id = ? AND created_day = ?', [target.id, day]);
    if (received.count >= 5) fail(429, 'GIFT_INBOX_LIMIT', '이 친구는 오늘 선물 다섯 개를 받았어요. 내일 보내 주세요.');
    changeResources(state, { [payload.resource]: payload.amount });
    const id = randomHex(16); const result = { ok: true, id, message: `${target.nickname}에게 선물을 보냈어요. 친구가 받기를 누르면 도착해요.` };
    return commitSocial(context, { request, state, timestamp, table: 'resource_gifts', entityId: id, result,
      guard: `EXISTS (SELECT 1 FROM players WHERE id = ? AND room_id = ? AND version = ?)
        AND (SELECT COUNT(*) FROM resource_gifts WHERE from_player_id = ? AND created_day = ?) < 3
        AND NOT EXISTS (SELECT 1 FROM resource_gifts WHERE from_player_id = ? AND to_player_id = ? AND created_day = ?)
        AND (SELECT COUNT(*) FROM resource_gifts WHERE to_player_id = ? AND created_day = ?) < 5`,
      guardArgs: [target.id, context.room.id, target.version, player.id, day, player.id, target.id, day, target.id, day],
      write: mutation => statement(`INSERT INTO resource_gifts (id, room_id, from_player_id, to_player_id, from_nickname, to_nickname, from_nation_name, to_nation_name, resource, amount, status, created_day, created_at, last_mutation)
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ? FROM players WHERE id = ? AND last_mutation = ?`,
      [id, context.room.id, player.id, target.id, player.nickname, target.nickname, player.nation_name, target.nation_name, payload.resource, payload.amount, day, timestamp, mutation, player.id, mutation]),
    });
  }

  async function resolveGift(context, payload, cancel = false) {
    const operation = cancel ? 'gift/cancel' : 'gift/claim';
    const request = await beginSocial(context, operation, payload, ['giftId']);
    if (request.replay) return request.replay;
    const player = context.player; const state = getState(player); const timestamp = now();
    const gift = await one(`SELECT * FROM resource_gifts WHERE id = ? AND room_id = ? AND ${cancel ? 'from_player_id' : 'to_player_id'} = ?`, [String(payload.giftId || ''), context.room.id, player.id]);
    if (!gift) fail(404, 'GIFT_NOT_FOUND', '내가 주고받는 선물을 찾을 수 없어요.');
    if (gift.status !== 'pending') fail(409, 'GIFT_CLOSED', '이미 받았거나 취소한 선물이에요.');
    requireResource(state, gift.resource); changeResources(state, {}, { [gift.resource]: gift.amount });
    const status = cancel ? 'cancelled' : 'claimed';
    return commitSocial(context, { request, state, timestamp, table: 'resource_gifts', entityId: gift.id,
      result: { ok: true, id: gift.id, message: cancel ? '선물을 취소하고 보관하던 자원을 돌려받았어요.' : '친구의 선물을 받았어요. 나라를 함께 가꾸어 보세요.' },
      guard: `EXISTS (SELECT 1 FROM resource_gifts WHERE id = ? AND room_id = ? AND ${cancel ? 'from_player_id' : 'to_player_id'} = ? AND status = 'pending')`,
      guardArgs: [gift.id, context.room.id, player.id],
      write: mutation => statement(`UPDATE resource_gifts SET status = ?, ${cancel ? 'cancelled_at' : 'claimed_at'} = ?, last_mutation = ? WHERE id = ? AND status = 'pending' AND EXISTS (SELECT 1 FROM players WHERE id = ? AND last_mutation = ?)`,
      [status, timestamp, mutation, gift.id, player.id, mutation]),
    });
  }

  async function createTrade(context, payload) {
    const request = await beginSocial(context, 'trade/create', payload, ['giveResource', 'giveAmount', 'wantResource', 'wantAmount']);
    if (request.replay) return request.replay;
    const player = context.player; const state = getState(player); const timestamp = now(); const day = kstDay(timestamp);
    requireAmount(payload.giveAmount, TRADE_AMOUNTS); requireAmount(payload.wantAmount, TRADE_AMOUNTS);
    requireResource(state, payload.giveResource); requireResource(state, payload.wantResource);
    if (payload.giveResource === payload.wantResource) fail(400, 'SAME_RESOURCE', '서로 다른 자원 두 가지를 골라 주세요.');
    const open = await one("SELECT COUNT(*) AS count FROM trade_offers WHERE seller_id = ? AND status = 'open'", [player.id]);
    if (open.count >= 3) fail(429, 'TRADE_OPEN_LIMIT', '장터에는 한 번에 세 건까지 올릴 수 있어요.');
    const created = await one('SELECT COUNT(*) AS count FROM trade_offers WHERE seller_id = ? AND created_day = ?', [player.id, day]);
    if (created.count >= 5) fail(429, 'TRADE_CREATE_LIMIT', '장터 등록은 하루에 다섯 번까지 할 수 있어요.');
    changeResources(state, { [payload.giveResource]: payload.giveAmount });
    const id = randomHex(16);
    return commitSocial(context, { request, state, timestamp, table: 'trade_offers', entityId: id,
      result: { ok: true, id, message: '교역을 장터에 올렸어요. 보낼 자원은 장터에서 보관해요.' },
      guard: `(SELECT COUNT(*) FROM trade_offers WHERE seller_id = ? AND status = 'open') < 3 AND (SELECT COUNT(*) FROM trade_offers WHERE seller_id = ? AND created_day = ?) < 5`,
      guardArgs: [player.id, player.id, day],
      write: mutation => statement(`INSERT INTO trade_offers (id, room_id, seller_id, seller_nickname, seller_nation_name, give_resource, give_amount, want_resource, want_amount, status, created_day, created_at, last_mutation)
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ? FROM players WHERE id = ? AND last_mutation = ?`,
      [id, context.room.id, player.id, player.nickname, player.nation_name, payload.giveResource, payload.giveAmount, payload.wantResource, payload.wantAmount, day, timestamp, mutation, player.id, mutation]),
    });
  }

  async function resolveTrade(context, payload, operation) {
    const request = await beginSocial(context, `trade/${operation}`, payload, ['tradeId']);
    if (request.replay) return request.replay;
    const player = context.player; const state = getState(player); const timestamp = now(); const day = kstDay(timestamp);
    const offer = await one(`SELECT * FROM trade_offers WHERE id = ? AND room_id = ?${operation === 'accept' ? '' : ' AND seller_id = ?'}`,
      operation === 'accept' ? [String(payload.tradeId || ''), context.room.id] : [String(payload.tradeId || ''), context.room.id, player.id]);
    if (!offer) fail(404, 'TRADE_NOT_FOUND', '이 교실에서 교역을 찾을 수 없어요.');
    const expectedStatus = operation === 'claim' ? 'accepted' : 'open';
    if (offer.status !== expectedStatus) fail(409, 'TRADE_CLOSED', '교역 상태가 바뀌었어요. 새로고침하고 확인해 주세요.');
    requireResource(state, offer.give_resource); requireResource(state, offer.want_resource);
    let guard = 'EXISTS (SELECT 1 FROM trade_offers WHERE id = ? AND room_id = ? AND status = ?)';
    const guardArgs = [offer.id, context.room.id, expectedStatus];
    let write; let message;
    if (operation === 'accept') {
      if (offer.seller_id === player.id) fail(400, 'OWN_TRADE', '친구가 올린 교역을 골라 주세요.');
      const seller = await one('SELECT * FROM players WHERE id = ? AND room_id = ?', [offer.seller_id, context.room.id]);
      if (!seller) fail(404, 'TRADE_NOT_FOUND', '교역을 올린 친구가 교실을 떠났어요.');
      const sellerState = getState(seller); requireResource(sellerState, offer.give_resource); requireResource(sellerState, offer.want_resource);
      const accepted = await one('SELECT COUNT(*) AS count FROM trade_offers WHERE buyer_id = ? AND accepted_day = ?', [player.id, day]);
      if (accepted.count >= 5) fail(429, 'TRADE_ACCEPT_LIMIT', '교역 수락은 하루에 다섯 번까지 할 수 있어요.');
      changeResources(state, { [offer.want_resource]: offer.want_amount }, { [offer.give_resource]: offer.give_amount });
      guard += ' AND EXISTS (SELECT 1 FROM players WHERE id = ? AND room_id = ?) AND (SELECT COUNT(*) FROM trade_offers WHERE buyer_id = ? AND accepted_day = ?) < 5';
      guardArgs.push(offer.seller_id, context.room.id, player.id, day);
      write = mutation => statement(`UPDATE trade_offers SET status = 'accepted', buyer_id = ?, buyer_nickname = ?, buyer_nation_name = ?, accepted_day = ?, accepted_at = ?, last_mutation = ?
        WHERE id = ? AND status = 'open' AND EXISTS (SELECT 1 FROM players WHERE id = ? AND last_mutation = ?)`,
      [player.id, player.nickname, player.nation_name, day, timestamp, mutation, offer.id, player.id, mutation]);
      message = '교역이 이루어졌어요. 바꾼 자원을 받았어요.';
    } else {
      changeResources(state, {}, operation === 'claim' ? { [offer.want_resource]: offer.want_amount } : { [offer.give_resource]: offer.give_amount });
      guard += ' AND EXISTS (SELECT 1 FROM trade_offers WHERE id = ? AND seller_id = ?)';
      guardArgs.push(offer.id, player.id);
      write = mutation => statement(`UPDATE trade_offers SET status = ?, ${operation === 'claim' ? 'claimed_at' : 'cancelled_at'} = ?, last_mutation = ?
        WHERE id = ? AND status = ? AND EXISTS (SELECT 1 FROM players WHERE id = ? AND last_mutation = ?)`,
      [operation === 'claim' ? 'claimed' : 'cancelled', timestamp, mutation, offer.id, expectedStatus, player.id, mutation]);
      message = operation === 'claim' ? '교역 대금을 정산받았어요. 친구와 나눈 자원으로 나라를 꾸며 보세요.' : '교역을 취소하고 장터에서 보관하던 자원을 돌려받았어요.';
    }
    return commitSocial(context, { request, state, timestamp, table: 'trade_offers', entityId: offer.id, guard, guardArgs, write, result: { ok: true, id: offer.id, message } });
  }

  function questionById(id) { return data.questions.find((question) => question.id === id); }
  function questionPublic(question) { return { id: question.id, era: question.era, prompt: question.prompt, choices: [...question.choices], hint:question.hint||'보기의 쓰임과 생활의 변화를 떠올려 보세요.', difficulty:question.difficulty||'basic', learningTrack:question.learningTrack||'basic', rewardProfile:['exploration','playful'].includes(question.rewardProfile)?question.rewardProfile:'standard',questionType:question.questionType||'reasoning' }; }

  async function learningReport(context) {
    if (context.session.role !== 'teacher') fail(403, 'TEACHER_REQUIRED', '학습 현황은 선생님만 볼 수 있습니다.');
    const rows = await many('SELECT id, nickname, nation_name, nation_json, updated_at FROM players WHERE room_id = ? ORDER BY created_at, id LIMIT 50', [context.room.id]);
    const questions = new Map(data.questions.map((question) => [question.id, question]));
    const students = rows.map((row) => {
      const state = getState(row); const mastered = new Set(state.mastered || []); const attempts = Object.entries(state.attempts || {});
      const eraMastery = data.eras.map((era) => {
        const eraAttempts = attempts.filter(([id]) => questions.get(id)?.era === era.id);
        return { era: era.id, totalCorrect: [...mastered].filter((id) => questions.get(id)?.era === era.id).length, attempts: eraAttempts.reduce((total, [, record]) => total + record.count, 0), wrong: eraAttempts.reduce((total, [, record]) => total + record.wrong, 0) };
      });
      const reviewNeeded = attempts.filter(([id, record]) => record.wrong > 0 && questions.has(id)).map(([id, record]) => {
        const question = questions.get(id);
        return { questionId: id, prompt: question.prompt, era: question.era, wrongCount: record.wrong, mastered: mastered.has(id) };
      }).sort((a, b) => b.wrongCount - a.wrongCount || a.era - b.era || a.questionId.localeCompare(b.questionId));
      return { id: row.id, nickname: row.nickname, nationName: row.nation_name, era: state.era, mastered: mastered.size, attempts: attempts.reduce((total, [, record]) => total + record.count, 0), wrong: attempts.reduce((total, [, record]) => total + record.wrong, 0), reviewNeeded, eraMastery, updatedAt: row.updated_at };
    });
    const eraMastery = data.eras.map((era) => ({ era: era.id,
      totalCorrect: students.reduce((total, student) => total + (student.eraMastery.find((item) => item.era === era.id)?.totalCorrect || 0), 0),
      attempts: students.reduce((total, student) => total + (student.eraMastery.find((item) => item.era === era.id)?.attempts || 0), 0),
      wrong: students.reduce((total, student) => total + (student.eraMastery.find((item) => item.era === era.id)?.wrong || 0), 0),
    }));
    return { room: roomPublic(context.room), students, eraMastery, summary: { students: students.length, totalMastered: students.reduce((total, student) => total + student.mastered, 0), totalAttempts: students.reduce((total, student) => total + student.attempts, 0), totalWrong: students.reduce((total, student) => total + student.wrong, 0) }, reviewMeaning: '오답 경험이 있는 문제입니다. 이후에 맞힌 문제도 포함하며 mastered 값으로 구분합니다.' };
  }

  async function issueQuestion(context, payload) {
    const player = requirePlayer(context); const state = getState(player); const timestamp = now();
    const requestedQuestion = payload.questionId === undefined ? null : questionById(payload.questionId);
    if (payload.questionId !== undefined && !requestedQuestion) fail(400, 'QUESTION_UNAVAILABLE', '선택한 복습 문제를 찾을 수 없습니다.');
    const era = payload.era === undefined ? Number(requestedQuestion?.era ?? state.era) : Number(payload.era);
    if (!Number.isInteger(era) || era < 0 || era > Number(state.era)) fail(400, 'ERA_LOCKED', '현재 시대나 이전 시대의 문제를 골라 주세요.');
    if (requestedQuestion && Number(requestedQuestion.era) !== era) fail(400, 'QUESTION_ERA_MISMATCH', '선택한 문제의 시대를 확인해 주세요.');
    const learningTrack=payload.learningTrack??requestedQuestion?.learningTrack??'basic';
    if(!['basic','exploration','playful'].includes(learningTrack))fail(400,'INVALID_LEARNING_TRACK','기본 학습, 추가 탐구 또는 쉬어가기를 골라 주세요.');
    if(requestedQuestion&&(requestedQuestion.learningTrack||'basic')!==learningTrack)fail(400,'QUESTION_TRACK_MISMATCH','선택한 문제의 학습 종류를 확인해 주세요.');
    const questionLevel=payload.questionLevel??(requestedQuestion?(requestedQuestion.difficulty||'basic'):learningTrack!=='basic'?'all':'basic');
    if(!['basic','advanced','all'].includes(questionLevel)||(learningTrack==='basic'&&questionLevel==='all'))fail(400,'INVALID_QUESTION_LEVEL','기본 학습 또는 선택 심화를 골라 주세요.');
    const matchesLevel=q=>questionLevel==='all'||(q.difficulty||'basic')===questionLevel;
    if(requestedQuestion&&!matchesLevel(requestedQuestion))fail(400,'QUESTION_LEVEL_MISMATCH','선택한 문제의 학습 단계를 확인해 주세요.');
    const pool = data.questions.filter((question) => Number(question.era) === era && (question.learningTrack||'basic')===learningTrack&&matchesLevel(question));
    if (!pool.length) fail(404, 'NO_QUESTIONS', '이 시대의 문제를 아직 준비하지 못했어요.');
    const open = await many('SELECT * FROM challenges WHERE player_id = ? AND used_at IS NULL AND expires_at > ? ORDER BY created_at DESC LIMIT 5', [player.id, timestamp]);
    const existing = open.find((challenge) => {const q=questionById(challenge.question_id);return q&&Number(q.era)===era&&(q.learningTrack||'basic')===learningTrack&&matchesLevel(q);});
    if (existing) return { challengeId: existing.id, expiresAt: existing.expires_at, question: questionPublic(questionById(existing.question_id)) };
    const completed = state.mastered || [];
    const freshAll = pool.filter((question) => !completed.includes(question.id));
    const basicFresh=freshAll.filter(question=>question.difficulty!=='advanced');
    const fresh=basicFresh.length?basicFresh:freshAll;
    // Match the learning engine's real Korean day, not any request-supplied
    // timestamp. Review sessions use each remaining daily reward before repeats.
    const review = pool.filter(question => state.attempts?.[question.id]?.lastRewardDay !== kstDay(Date.now()));
    const choices = fresh.length ? fresh : review.length ? review : pool;
    const random = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const question = requestedQuestion || choices[Math.floor(random * choices.length)];
    const id = randomHex();
    await run('DELETE FROM challenges WHERE player_id = ? AND expires_at <= ? AND EXISTS (SELECT 1 FROM rooms WHERE id = challenges.room_id AND play_enabled = 1) AND EXISTS (SELECT 1 FROM players WHERE id = ? AND version = ?)', [player.id, timestamp, player.id, player.version]);
    const created = await run('INSERT INTO challenges (id, room_id, player_id, question_id, created_at, expires_at, used_at) SELECT ?, ?, ?, ?, ?, ?, NULL WHERE (SELECT COUNT(*) FROM challenges WHERE player_id = ? AND used_at IS NULL AND expires_at > ?) < 5 AND EXISTS (SELECT 1 FROM rooms WHERE id = ? AND play_enabled = 1) AND EXISTS (SELECT 1 FROM players WHERE id = ? AND version = ?)', [id, context.room.id, player.id, question.id, timestamp, timestamp + CHALLENGE_TTL, player.id, timestamp, context.room.id, player.id, player.version]);
    if (!changes(created)) {
      await requireCurrentPlay(context.room.id);
      await requireUnchangedCycle(context);
      fail(429, 'TOO_MANY_QUESTIONS', '먼저 열려 있는 문제를 풀어 주세요.');
    }
    return { challengeId: id, expiresAt: timestamp + CHALLENGE_TTL, question: questionPublic(question) };
  }

  async function saveNation(player, state, timestamp = now()) {
    const validation = engine.validateNation(state, data);
    if (!validation?.ok) fail(400, 'INVALID_NATION', '나라 기록이 올바르지 않습니다. 새로고침해 주세요.');
    const mutation = randomHex(16);
    const result = await run('UPDATE players SET nation_json = ?, nation_name = ?, version = version + 1, last_mutation = ?, updated_at = ? WHERE id = ? AND room_id = ? AND version = ? AND EXISTS (SELECT 1 FROM rooms WHERE id = players.room_id AND play_enabled = 1)', [JSON.stringify(state), state.nationName || state.name || player.nation_name, mutation, timestamp, player.id, player.room_id, player.version]);
    if (!changes(result)) {
      await requireCurrentPlay(player.room_id);
      await requireUnchangedCycle({player, room:{id:player.room_id},requestCycle:cycleOf(state)});
      fail(409, 'STATE_CHANGED', '다른 화면에서 나라가 바뀌었어요. 새로고침 후 다시 해 주세요.');
    }
  }

  async function answer(context, payload) {
    const player = requirePlayer(context); const id = String(payload.challengeId || ''); const timestamp = now();
    if (!/^[a-f0-9]{64}$/.test(id) || !Number.isInteger(payload.choice)) fail(400, 'INVALID_ANSWER', '문제와 답을 확인해 주세요.');
    const challenge = await one('SELECT * FROM challenges WHERE id = ? AND player_id = ? AND room_id = ?', [id, player.id, context.room.id]);
    if (!challenge) fail(404, 'CHALLENGE_NOT_FOUND', '이 문제는 나에게 발급된 문제가 아닙니다. 새 문제를 열어 주세요.');
    if (challenge.used_at !== null) fail(409, 'CHALLENGE_USED', '이미 제출한 답이에요. 새 문제를 열어 주세요.');
    if (challenge.expires_at <= timestamp) fail(410, 'CHALLENGE_EXPIRED', '문제 시간이 지났어요. 새 문제를 열어 주세요.');
    const state = getState(player);
    const result = engine.answerQuestion(state, { questionId: challenge.question_id, choice: payload.choice }, data);
    if (!result?.ok) fail(400, 'ANSWER_REJECTED', result?.message || '답을 처리하지 못했습니다.');
    if (!engine.validateNation(state, data)?.ok) fail(500, 'INVALID_NATION', '나라 기록을 저장하지 못했습니다. 다시 시도해 주세요.');
    const mutation = randomHex(16);
    // D1 batch is one transaction. A unique mutation marker ties consumption to
    // this exact successful revision, so stale requests never consume a question.
    const saved = await db.batch([
      statement('UPDATE players SET nation_json = ?, version = version + 1, last_mutation = ?, updated_at = ? WHERE id = ? AND room_id = ? AND version = ? AND EXISTS (SELECT 1 FROM challenges WHERE id = ? AND player_id = ? AND used_at IS NULL AND expires_at > ?) AND EXISTS (SELECT 1 FROM rooms WHERE id = players.room_id AND play_enabled = 1)', [JSON.stringify(state), mutation, timestamp, player.id, context.room.id, player.version, id, player.id, timestamp]),
      statement('UPDATE challenges SET used_at = ? WHERE id = ? AND player_id = ? AND used_at IS NULL AND EXISTS (SELECT 1 FROM players WHERE id = ? AND last_mutation = ?)', [timestamp, id, player.id, player.id, mutation]),
    ]);
    if (!changes(saved[0]) || !changes(saved[1])) {
      await requireCurrentPlay(context.room.id);
      await requireUnchangedCycle(context);
      fail(409, 'STATE_CHANGED', '나라 기록이 먼저 바뀌었어요. 새로고침 후 다시 확인해 주세요.');
    }
    const question = questionById(challenge.question_id);
    return { nation: state, result: { ...result, answer: question?.answer, correctChoice: question?.answer }, score: engine.getScore(state, data) };
  }

  async function action(context, payload) {
    const player = requirePlayer(context); const state = getState(player); let result;
    switch (payload.type) {
      case 'build': result = engine.build(state, { buildingId: payload.buildingId, x: payload.x, y: payload.y, characterId: payload.characterId }, data); break;
      case 'move': result = engine.moveBuilding(state, { uid: payload.uid, x: payload.x, y: payload.y }, data); break;
      case 'remove': result = engine.removeBuilding(state, { uid: payload.uid }, data); break;
      case 'upgrade': result = engine.upgradeBuilding(state, { uid: payload.uid, characterId: payload.characterId }, data); break;
      case 'advance': result = engine.advanceEra(state, data, {confirmation: payload.confirmation}); break;
      case 'summon': result = engine.summon(state, data, { era: payload.era, random: () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 }); break;
      case 'excavate': result = engine.excavate(state, { era: payload.era }, data, { random: () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 }); break;
      case 'exhibit': result = engine.exhibit(state, { treasureId: payload.treasureId, slot: payload.slot }, data); break;
      case 'customizeAvatar': result = engine.customizeAvatar(state, Object.fromEntries(['skin', 'hair', 'hairStyle', 'outfitColor', 'outfitEra'].filter(key => Object.hasOwn(payload, key)).map(key => [key, payload[key]])), data); break;
      case 'setAvatarFace': result = engine.setAvatarFace(state, {face:payload.face}, data); break;
      case 'equipTreasure': result = engine.equipTreasure(state, { treasureId: payload.treasureId, slot: payload.slot }, data); break;
      case 'buyCosmetic': result = engine.buyCosmetic(state, {itemId:payload.itemId}, data); break;
      case 'equipCosmetic': result = engine.equipCosmetic(state, {itemId:payload.itemId,slot:payload.slot}, data); break;
      case 'expandLand': result = engine.expandLand(state, {}, data); break;
      case 'claimDailyTask': result = engine.claimDailyTask(state, { taskId: payload.taskId }, data); break;
      case 'claimMilestone': result = engine.claimMilestone(state, { milestoneId: payload.milestoneId }, data); break;
      case 'tradeMerchant': result = engine.tradeMerchant(state, { offerId: payload.offerId }, data); break;
      case 'investDevelopment': result = engine.investDevelopment(state, {trackId: payload.trackId}, data); break;
      case 'startProduction': result = engine.startProduction(state, {recipeId: payload.recipeId, buildingUid: payload.buildingUid}, data); break;
      case 'claimProduction': result = engine.claimProduction(state, {orderId: payload.orderId}, data); break;
      case 'cancelProduction': result = engine.cancelProduction(state, {orderId: payload.orderId}, data); break;
      case 'claimHiddenMission': result = engine.claimHiddenMission(state, {missionId: payload.missionId}, data); break;
      case 'claimScenarioResearch': result = engine.claimScenarioResearch(state, {scenarioId: payload.scenarioId}, data); break;
      case 'startScenario': result = engine.startScenario(state, { scenarioId: payload.scenarioId }, data); break;
      case 'claimScenario': result = engine.claimScenario(state, { scenarioId: payload.scenarioId }, data); break;
      case 'claimRebirthChallenge': result = engine.claimRebirthChallenge(state, { challengeId: payload.challengeId }, data); break;
      case 'assign': result = engine.setActiveCharacter(state, { characterId: payload.characterId }, data); break;
      case 'setVillageCharacters': result = engine.setVillageCharacters(state, {characterIds: payload.characterIds}, data); break;
      case 'setVillageTheme': result = engine.setVillageTheme(state, {themeId: payload.themeId}, data); break;
      case 'rename': {
        const nationName = nameText(payload.nationName, '나라 이름');
        if ('nationName' in state) state.nationName = nationName;
        else state.name = nationName;
        result = { ok: true, message: '나라 이름을 바꾸었어요.' }; break;
      }
      default: fail(400, 'UNKNOWN_ACTION', '지원하지 않는 활동입니다.');
    }
    if (!result?.ok) fail(400, result?.code || 'ACTION_REJECTED', result?.message || '이 활동을 아직 할 수 없어요.');
    if (!Array.isArray(result.hiddenMissionDiscovered)) {
      const discoveries = engine.discoverHiddenMissions(state, data);
      if (!discoveries.ok) fail(400, 'ACTION_REJECTED', discoveries.message);
      result.hiddenMissionDiscovered = discoveries.newlyDiscovered;
    }
    await saveNation(player, state);
    return { nation: state, result, score: engine.getScore(state, data) };
  }

  async function teacher(context, payload) {
    if (context.session.role !== 'teacher') fail(403, 'TEACHER_REQUIRED', '선생님만 할 수 있는 활동입니다.');
    if (payload.action === 'setPlayEnabled') {
      if (typeof payload.playEnabled !== 'boolean') fail(400, 'INVALID_PLAY_ENABLED', '사용 가능 여부를 켜기 또는 끄기로 선택해 주세요.');
      await run('UPDATE rooms SET play_enabled = ? WHERE id = ?', [payload.playEnabled ? 1 : 0, context.room.id]);
      const room = await one('SELECT * FROM rooms WHERE id = ?', [context.room.id]);
      return { room: roomPublic(room), settings: settings(room), message: payload.playEnabled ? '학생 게임 사용을 켰습니다.' : '학생 게임 사용을 껐습니다. 학생 기록은 그대로 보관됩니다.' };
    }
    if (payload.action === 'toggleRoom') {
      const open = typeof payload.open === 'boolean' ? payload.open : !context.room.is_open;
      await run('UPDATE rooms SET is_open = ? WHERE id = ?', [open ? 1 : 0, context.room.id]);
      return { settings: settings({ ...context.room, is_open: open ? 1 : 0 }), message: open ? '새 친구 입장을 열었습니다.' : '새 친구 입장을 잠갔습니다. 기존 친구는 계속 활동할 수 있습니다.' };
    }
    const target = await one('SELECT id FROM players WHERE id = ? AND room_id = ?', [String(payload.playerId || ''), context.room.id]);
    if (!target) fail(404, 'PLAYER_NOT_FOUND', '이 교실의 학생을 찾을 수 없습니다.');
    if (payload.action === 'resetPin') {
      const pin = pinText(payload.pin); const salt = randomHex(16); const pinHash = await derivePin(pin, salt);
      await db.batch([
        statement('UPDATE players SET pin_hash = ?, pin_salt = ?, failed_attempts = 0, locked_until = 0 WHERE id = ? AND room_id = ?', [pinHash, salt, target.id, context.room.id]),
        statement('DELETE FROM sessions WHERE player_id = ? AND room_id = ?', [target.id, context.room.id]),
        statement('DELETE FROM challenges WHERE player_id = ? AND room_id = ?', [target.id, context.room.id]),
      ]);
      return { playerId: target.id, message: '비밀 번호를 바꾸었습니다. 학생은 새 번호로 다시 들어오면 됩니다.' };
    }
    if (payload.action === 'deleteMember') {
      await db.batch([
        statement("UPDATE resource_gifts SET from_nickname = '떠난 친구', from_nation_name = '' WHERE room_id = ? AND from_player_id = ?", [context.room.id, target.id]),
        statement("UPDATE resource_gifts SET to_nickname = '떠난 친구', to_nation_name = '' WHERE room_id = ? AND to_player_id = ?", [context.room.id, target.id]),
        statement("UPDATE trade_offers SET seller_nickname = '떠난 친구', seller_nation_name = '' WHERE room_id = ? AND seller_id = ?", [context.room.id, target.id]),
        statement("UPDATE trade_offers SET buyer_nickname = '떠난 친구', buyer_nation_name = '' WHERE room_id = ? AND buyer_id = ?", [context.room.id, target.id]),
        statement('DELETE FROM reactions WHERE room_id = ? AND (from_player_id = ? OR to_player_id = ?)', [context.room.id, target.id, target.id]),
        statement('DELETE FROM challenges WHERE player_id = ? AND room_id = ?', [target.id, context.room.id]),
        statement('DELETE FROM sessions WHERE player_id = ? AND room_id = ?', [target.id, context.room.id]),
        statement('DELETE FROM players WHERE id = ? AND room_id = ?', [target.id, context.room.id]),
      ]);
      return { playerId: target.id, message: '이 교실에서 해당 나라를 삭제했습니다.' };
    }
    fail(400, 'UNKNOWN_ACTION', '지원하지 않는 교실 관리 활동입니다.');
  }

  return async function handle(request) {
    try {
      const url = new URL(request.url);
      const origin = request.headers.get('origin');
      if (origin && origin !== url.origin) fail(403, 'ORIGIN_REJECTED', '다른 사이트에서 보낸 요청은 처리할 수 없습니다.');
      if (!db) fail(503, 'DATABASE_UNAVAILABLE', '교실 저장소에 연결하지 못했습니다. 잠시 후 다시 접속해 주세요.');
      const path = url.pathname.replace(/^\/api\/game\/?/, '').replace(/\/$/, '');
      const method = request.method.toUpperCase();
      if (!['GET', 'POST'].includes(method)) fail(405, 'METHOD_NOT_ALLOWED', '지원하지 않는 요청입니다.');
      if (path === 'health' && method === 'GET') {
        await one('SELECT COUNT(*) AS count FROM rooms');
        return json({ ok: true, storage: 'ready' });
      }
      const payload = method === 'POST' ? await bodyJson(request) : {};
      if (method === 'POST' && path === 'rooms') return json({ ok: true, ...await createRoom(payload) }, 201);
      if (method === 'POST' && path === 'join') return json({ ok: true, ...await joinRoom(payload) });
      if (method === 'POST' && path === 'teacher-login') return json({ ok: true, ...await teacherLogin(payload) });
      const context = await authenticate(request);
      if (method === 'GET' && path === 'access') return json({ ok: true, role: context.session.role, playEnabled: playEnabled(context.room), room: roomPublic(context.room), settings: settings(context.room) });
      // Only authenticated liveness is available here: these routes intentionally
      // precede play/cycle gates, but never return or mutate student game state.
      if (method === 'POST' && path === 'presence/heartbeat') return json({ok: true, ...await heartbeat(context)});
      if (method === 'GET' && path === 'presence') return json({ok: true, ...await classroomPresence(context)});
      if (context.session.role === 'student') requirePlay(context.room);
      if (context.session.role === 'student' && method === 'POST' && path !== 'rebirth') requireCycle(context, payload);
      let result;
      if (method === 'GET' && path === 'me') result = { room: roomPublic(context.room), role: context.session.role, playerId: context.player?.id || null, nickname: context.player?.nickname || context.room.teacher_name, nation: context.player ? getState(context.player) : null, settings: settings(context.room) };
      else if (method === 'GET' && path === 'era-departure') result = {departureInfo: engine.getEraDepartureInfo(getState(requirePlayer(context)), data)};
      else if (method === 'GET' && path === 'board') result = await board(context);
      else if (method === 'GET' && path === 'social') result = { social: await social(context) };
      else if (method === 'GET' && path === 'report') result = await learningReport(context);
      else if (method === 'GET' && path === 'rebirth') result = { rebirth: await rebirthStatus(context) };
      else if (method === 'GET' && path === 'histories') result = await histories(context, url);
      else if (method === 'GET' && /^history\/[a-f0-9]{32}$/.test(path)) result = await history(context, path.split('/')[1]);
      else if (method === 'GET' && /^visit\/[a-f0-9]{32}$/.test(path)) result = await visit(context, path.split('/')[1]);
      else if (method === 'POST' && path === 'react') result = await react(context, payload);
      else if (method === 'POST' && path === 'question') result = await issueQuestion(context, payload);
      else if (method === 'POST' && path === 'answer') result = await answer(context, payload);
      else if (method === 'POST' && path === 'action') result = await action(context, payload);
      else if (method === 'POST' && path === 'rebirth') result = await performRebirth(context, payload);
      else if (method === 'POST' && path === 'teacher') result = await teacher(context, payload);
      else if (method === 'POST' && path === 'gift/send') result = await sendGift(context, payload);
      else if (method === 'POST' && path === 'gift/claim') result = await resolveGift(context, payload);
      else if (method === 'POST' && path === 'gift/cancel') result = await resolveGift(context, payload, true);
      else if (method === 'POST' && path === 'trade/create') result = await createTrade(context, payload);
      else if (method === 'POST' && /^trade\/(accept|cancel|claim)$/.test(path)) result = await resolveTrade(context, payload, path.split('/')[1]);
      else fail(404, 'NOT_FOUND', '요청한 활동을 찾을 수 없습니다.');
      // A teacher may pause while a read is in flight. Do not send nation or
      // roster data after that pause; mutations also guard the commit itself.
      if (context.session.role === 'student') await requireCurrentPlay(context.room.id);
      if (context.session.role === 'student' && method === 'POST' && path !== 'rebirth') await requireUnchangedCycle(context);
      return json({ ok: true, ...result });
    } catch (error) {
      if (error instanceof ApiError) return json({ ok: false, error: error.message, code: error.code }, error.status);
      // Never return SQL, credentials, PIN hashes, or stack traces to the browser.
      return json({ ok: false, error: '기록을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.', code: 'SERVER_ERROR' }, 500);
    }
  };
}

export async function handleGameRequest(request, db) {
  const { default: data } = await import('./game-data.mjs');
  return createGameHandler({ db, data })(request);
}
