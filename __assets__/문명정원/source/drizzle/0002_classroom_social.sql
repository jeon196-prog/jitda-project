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