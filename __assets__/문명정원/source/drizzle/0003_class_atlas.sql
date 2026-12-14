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
