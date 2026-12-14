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
