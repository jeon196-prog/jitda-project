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
