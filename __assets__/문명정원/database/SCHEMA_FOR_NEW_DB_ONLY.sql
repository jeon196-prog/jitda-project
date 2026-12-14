-- NEW EMPTY TEST DATABASE ONLY. No student data. Never run on the existing live DB.
PRAGMA foreign_keys=ON;

-- 0000_jittery_layla_miller.sql
CREATE TABLE `challenges` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`player_id` text NOT NULL,
	`question_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `challenges_player_expiry_index` ON `challenges` (`player_id`,`expires_at`);--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`nickname` text NOT NULL,
	`nickname_key` text NOT NULL,
	`nation_name` text NOT NULL,
	`pin_hash` text NOT NULL,
	`pin_salt` text NOT NULL,
	`nation_json` text NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`last_mutation` text DEFAULT '' NOT NULL,
	`failed_attempts` integer DEFAULT 0 NOT NULL,
	`locked_until` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `players_room_nickname_unique` ON `players` (`room_id`,`nickname_key`);--> statement-breakpoint
CREATE INDEX `players_room_updated_index` ON `players` (`room_id`,`updated_at`);--> statement-breakpoint
CREATE TABLE `reactions` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`from_player_id` text NOT NULL,
	`to_player_id` text NOT NULL,
	`kind` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`from_player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`to_player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reactions_pair_kind_unique` ON `reactions` (`from_player_id`,`to_player_id`,`kind`);--> statement-breakpoint
CREATE INDEX `reactions_room_target_index` ON `reactions` (`room_id`,`to_player_id`);--> statement-breakpoint
CREATE TABLE `rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`teacher_name` text DEFAULT '선생님' NOT NULL,
	`teacher_pin_hash` text NOT NULL,
	`teacher_pin_salt` text NOT NULL,
	`is_open` integer DEFAULT true NOT NULL,
	`teacher_failed_attempts` integer DEFAULT 0 NOT NULL,
	`teacher_locked_until` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rooms_code_unique` ON `rooms` (`code`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`player_id` text,
	`role` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `sessions_expiry_index` ON `sessions` (`expires_at`);

-- 0001_classy_stingray.sql
ALTER TABLE `rooms` ADD `start_era` integer DEFAULT 0 NOT NULL;

-- 0002_classroom_social.sql
CREATE TABLE `resource_gifts` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`from_player_id` text NOT NULL,
	`to_player_id` text NOT NULL,
	`from_nickname` text NOT NULL,
	`to_nickname` text NOT NULL,
	`from_nation_name` text NOT NULL,
	`to_nation_name` text NOT NULL,
	`resource` text NOT NULL,
	`amount` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_day` text NOT NULL,
	`created_at` integer NOT NULL,
	`claimed_at` integer,
	`cancelled_at` integer,
	`last_mutation` text NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `gifts_room_created_index` ON `resource_gifts` (`room_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `gifts_sender_day_index` ON `resource_gifts` (`from_player_id`,`created_day`);--> statement-breakpoint
CREATE INDEX `gifts_recipient_day_index` ON `resource_gifts` (`to_player_id`,`created_day`);--> statement-breakpoint
CREATE UNIQUE INDEX `gifts_pair_day_unique` ON `resource_gifts` (`from_player_id`,`to_player_id`,`created_day`);--> statement-breakpoint
CREATE TABLE `social_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`player_id` text NOT NULL,
	`request_id` text NOT NULL,
	`operation` text NOT NULL,
	`payload_hash` text NOT NULL,
	`entity_id` text NOT NULL,
	`result_json` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `social_requests_player_request_unique` ON `social_requests` (`player_id`,`request_id`);--> statement-breakpoint
CREATE INDEX `social_requests_room_created_index` ON `social_requests` (`room_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `trade_offers` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`seller_id` text NOT NULL,
	`seller_nickname` text NOT NULL,
	`seller_nation_name` text NOT NULL,
	`buyer_id` text,
	`buyer_nickname` text,
	`buyer_nation_name` text,
	`give_resource` text NOT NULL,
	`give_amount` integer NOT NULL,
	`want_resource` text NOT NULL,
	`want_amount` integer NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`created_day` text NOT NULL,
	`accepted_day` text,
	`created_at` integer NOT NULL,
	`accepted_at` integer,
	`claimed_at` integer,
	`cancelled_at` integer,
	`last_mutation` text NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `trades_room_status_index` ON `trade_offers` (`room_id`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `trades_seller_day_index` ON `trade_offers` (`seller_id`,`created_day`);--> statement-breakpoint
CREATE INDEX `trades_buyer_day_index` ON `trade_offers` (`buyer_id`,`accepted_day`);

-- 0003_class_atlas.sql
CREATE TABLE `class_atlas_maps` (
	`room_id` text PRIMARY KEY NOT NULL,
	`map_version` text NOT NULL,
	`seed` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `class_atlas_slots` (
	`room_id` text NOT NULL,
	`player_id` text NOT NULL,
	`slot` integer NOT NULL,
	`assigned_at` integer NOT NULL,
	PRIMARY KEY(`room_id`, `player_id`),
	FOREIGN KEY (`room_id`) REFERENCES `class_atlas_maps`(`room_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "class_atlas_slots_slot_range" CHECK("class_atlas_slots"."slot" >= 0 AND "class_atlas_slots"."slot" < 21)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `class_atlas_slots_room_slot_unique` ON `class_atlas_slots` (`room_id`,`slot`);


-- 0005_student_play_access.sql
ALTER TABLE `rooms` ADD `play_enabled` integer DEFAULT true NOT NULL;

-- 0006_rebirth_archives.sql
CREATE TABLE `nation_histories` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`player_id` text NOT NULL,
	`cycle` integer NOT NULL,
	`request_id` text NOT NULL,
	`payload_hash` text NOT NULL,
	`record_json` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "nation_histories_cycle_nonnegative" CHECK("nation_histories"."cycle" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `nation_histories_player_cycle_unique` ON `nation_histories` (`player_id`,`cycle`);--> statement-breakpoint
CREATE UNIQUE INDEX `nation_histories_player_request_unique` ON `nation_histories` (`player_id`,`request_id`);--> statement-breakpoint
CREATE INDEX `nation_histories_room_player_created_index` ON `nation_histories` (`room_id`,`player_id`,`created_at`);
--> statement-breakpoint
CREATE TRIGGER `nation_histories_immutable_update` BEFORE UPDATE ON `nation_histories`
BEGIN
  SELECT RAISE(ABORT, 'completed nation history is immutable');
END;


-- 0007_student_presence.sql
CREATE TABLE `student_presence` (
	`player_id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`last_seen_at` integer NOT NULL,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "student_presence_seen_nonnegative" CHECK("student_presence"."last_seen_at" >= 0)
);
--> statement-breakpoint
CREATE INDEX `student_presence_room_seen_index` ON `student_presence` (`room_id`,`last_seen_at`);
