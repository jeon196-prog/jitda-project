import { check, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const rooms = sqliteTable("rooms", {
  id: text("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  teacherName: text("teacher_name").notNull().default("선생님"),
  teacherPinHash: text("teacher_pin_hash").notNull(),
  teacherPinSalt: text("teacher_pin_salt").notNull(),
  isOpen: integer("is_open", { mode: "boolean" }).notNull().default(true),
  playEnabled: integer("play_enabled", { mode: "boolean" }).notNull().default(true),
  startEra: integer("start_era").notNull().default(0),
  teacherFailedAttempts: integer("teacher_failed_attempts").notNull().default(0),
  teacherLockedUntil: integer("teacher_locked_until").notNull().default(0),
  createdAt: integer("created_at").notNull(),
}, (table) => [uniqueIndex("rooms_code_unique").on(table.code)]);

export const players = sqliteTable("players", {
  id: text("id").primaryKey(),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  nickname: text("nickname").notNull(),
  nicknameKey: text("nickname_key").notNull(),
  nationName: text("nation_name").notNull(),
  pinHash: text("pin_hash").notNull(),
  pinSalt: text("pin_salt").notNull(),
  nationJson: text("nation_json").notNull(),
  version: integer("version").notNull().default(0),
  lastMutation: text("last_mutation").notNull().default(""),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: integer("locked_until").notNull().default(0),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
}, (table) => [
  uniqueIndex("players_room_nickname_unique").on(table.roomId, table.nicknameKey),
  index("players_room_updated_index").on(table.roomId, table.updatedAt),
]);

export const classAtlasMaps = sqliteTable("class_atlas_maps", {
  roomId: text("room_id").primaryKey().references(() => rooms.id, { onDelete: "cascade" }),
  mapVersion: text("map_version").notNull(),
  seed: text("seed").notNull(),
  createdAt: integer("created_at").notNull(),
});

// Keep immutable IDs after a player leaves, so an ordinary map query cannot
// silently recycle their reserved territory. Room deletion removes the map.
export const classAtlasSlots = sqliteTable("class_atlas_slots", {
  roomId: text("room_id").notNull().references(() => classAtlasMaps.roomId, { onDelete: "cascade" }),
  playerId: text("player_id").notNull(),
  slot: integer("slot").notNull(),
  assignedAt: integer("assigned_at").notNull(),
}, (table) => [
  primaryKey({ columns: [table.roomId, table.playerId] }),
  uniqueIndex("class_atlas_slots_room_slot_unique").on(table.roomId, table.slot),
  check("class_atlas_slots_slot_range", sql`${table.slot} >= 0 AND ${table.slot} < 21`),
]);

export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  playerId: text("player_id").references(() => players.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["teacher", "student"] }).notNull(),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, (table) => [index("sessions_expiry_index").on(table.expiresAt)]);

// Short-lived liveness metadata stays outside nation_json and learning revisions.
// Rows disappear with the student or classroom; only teachers can read the list.
export const studentPresence = sqliteTable("student_presence", {
  playerId: text("player_id").primaryKey().references(() => players.id, { onDelete: "cascade" }),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  lastSeenAt: integer("last_seen_at").notNull(),
}, (table) => [
  index("student_presence_room_seen_index").on(table.roomId, table.lastSeenAt),
  check("student_presence_seen_nonnegative", sql`${table.lastSeenAt} >= 0`),
]);

export const challenges = sqliteTable("challenges", {
  id: text("id").primaryKey(),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  playerId: text("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  questionId: text("question_id").notNull(),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
  usedAt: integer("used_at"),
}, (table) => [index("challenges_player_expiry_index").on(table.playerId, table.expiresAt)]);

export const reactions = sqliteTable("reactions", {
  id: text("id").primaryKey(),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  fromPlayerId: text("from_player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  toPlayerId: text("to_player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: ["beautiful", "creative", "historical"] }).notNull(),
  createdAt: integer("created_at").notNull(),
}, (table) => [
  uniqueIndex("reactions_pair_kind_unique").on(table.fromPlayerId, table.toPlayerId, table.kind),
  index("reactions_room_target_index").on(table.roomId, table.toPlayerId),
]);

// Escrow records keep participant IDs after a pupil leaves. This allows the
// other pupil to reclaim a pending gift or keep an already completed purchase.
// The server anonymizes departed participants; removing a room removes all rows.
export const resourceGifts = sqliteTable("resource_gifts", {
  id: text("id").primaryKey(),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  fromPlayerId: text("from_player_id").notNull(),
  toPlayerId: text("to_player_id").notNull(),
  fromNickname: text("from_nickname").notNull(),
  toNickname: text("to_nickname").notNull(),
  fromNationName: text("from_nation_name").notNull(),
  toNationName: text("to_nation_name").notNull(),
  resource: text("resource").notNull(),
  amount: integer("amount").notNull(),
  status: text("status", { enum: ["pending", "claimed", "cancelled"] }).notNull().default("pending"),
  createdDay: text("created_day").notNull(),
  createdAt: integer("created_at").notNull(),
  claimedAt: integer("claimed_at"),
  cancelledAt: integer("cancelled_at"),
  lastMutation: text("last_mutation").notNull(),
}, (table) => [
  index("gifts_room_created_index").on(table.roomId, table.createdAt),
  index("gifts_sender_day_index").on(table.fromPlayerId, table.createdDay),
  index("gifts_recipient_day_index").on(table.toPlayerId, table.createdDay),
  uniqueIndex("gifts_pair_day_unique").on(table.fromPlayerId, table.toPlayerId, table.createdDay),
]);

export const tradeOffers = sqliteTable("trade_offers", {
  id: text("id").primaryKey(),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull(),
  sellerNickname: text("seller_nickname").notNull(),
  sellerNationName: text("seller_nation_name").notNull(),
  buyerId: text("buyer_id"),
  buyerNickname: text("buyer_nickname"),
  buyerNationName: text("buyer_nation_name"),
  giveResource: text("give_resource").notNull(),
  giveAmount: integer("give_amount").notNull(),
  wantResource: text("want_resource").notNull(),
  wantAmount: integer("want_amount").notNull(),
  status: text("status", { enum: ["open", "accepted", "claimed", "cancelled"] }).notNull().default("open"),
  createdDay: text("created_day").notNull(),
  acceptedDay: text("accepted_day"),
  createdAt: integer("created_at").notNull(),
  acceptedAt: integer("accepted_at"),
  claimedAt: integer("claimed_at"),
  cancelledAt: integer("cancelled_at"),
  lastMutation: text("last_mutation").notNull(),
}, (table) => [
  index("trades_room_status_index").on(table.roomId, table.status, table.createdAt),
  index("trades_seller_day_index").on(table.sellerId, table.createdDay),
  index("trades_buyer_day_index").on(table.buyerId, table.acceptedDay),
]);

export const socialRequests = sqliteTable("social_requests", {
  id: text("id").primaryKey(),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  playerId: text("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  requestId: text("request_id").notNull(),
  operation: text("operation").notNull(),
  payloadHash: text("payload_hash").notNull(),
  entityId: text("entity_id").notNull(),
  resultJson: text("result_json").notNull(),
  createdAt: integer("created_at").notNull(),
}, (table) => [
  uniqueIndex("social_requests_player_request_unique").on(table.playerId, table.requestId),
  index("social_requests_room_created_index").on(table.roomId, table.createdAt),
]);

// Completed lives are committed atomically with each new nation. Uploaded faces,
// authentication data and private answer records never enter this public record.
export const nationHistories = sqliteTable("nation_histories", {
  id: text("id").primaryKey(),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  playerId: text("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  cycle: integer("cycle").notNull(),
  requestId: text("request_id").notNull(),
  payloadHash: text("payload_hash").notNull(),
  recordJson: text("record_json").notNull(),
  createdAt: integer("created_at").notNull(),
}, (table) => [
  uniqueIndex("nation_histories_player_cycle_unique").on(table.playerId, table.cycle),
  uniqueIndex("nation_histories_player_request_unique").on(table.playerId, table.requestId),
  index("nation_histories_room_player_created_index").on(table.roomId, table.playerId, table.createdAt),
  check("nation_histories_cycle_nonnegative", sql`${table.cycle} >= 0`),
]);
