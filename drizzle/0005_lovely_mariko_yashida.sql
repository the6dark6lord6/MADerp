CREATE TABLE `incident_feed_entry` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`author_id` text,
	`author_role` text DEFAULT 'system' NOT NULL,
	`entry_type` text NOT NULL,
	`content_text` text,
	`content_json` text,
	`attachments` text,
	`visibility` text DEFAULT '["tech","dispatcher","admin"]' NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `feed_incident_idx` ON `incident_feed_entry` (`incident_id`);--> statement-breakpoint
CREATE INDEX `feed_incident_created_idx` ON `incident_feed_entry` (`incident_id`,`createdAt`);--> statement-breakpoint
CREATE TABLE `intervention_timing_config` (
	`id` text PRIMARY KEY NOT NULL,
	`intervention_type_id` text,
	`pool_total_minutes` integer DEFAULT 90 NOT NULL,
	`diagnostic_minutes` integer DEFAULT 30 NOT NULL,
	`diagnostic_tolerance_minutes` integer DEFAULT 10 NOT NULL,
	`repair_minutes` integer DEFAULT 45 NOT NULL,
	`repair_tolerance_minutes` integer DEFAULT 15 NOT NULL,
	`finalization_minutes` integer DEFAULT 15 NOT NULL,
	`created_by` text,
	`updated_by` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`intervention_type_id`) REFERENCES `intervention_type`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`updated_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `timing_config_type_unique` ON `intervention_timing_config` (`intervention_type_id`);--> statement-breakpoint
CREATE TABLE `media_asset` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`tech_id` text NOT NULL,
	`type` text NOT NULL,
	`category` text,
	`filename` text NOT NULL,
	`mime_type` text,
	`storage_path` text NOT NULL,
	`url` text NOT NULL,
	`size_bytes` integer,
	`metadata` text,
	`uploaded_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tech_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
ALTER TABLE `incident` ADD `client_phone` text NOT NULL;--> statement-breakpoint
ALTER TABLE `incident` ADD `client_email` text NOT NULL;--> statement-breakpoint
ALTER TABLE `user` ADD `banned` integer DEFAULT false NOT NULL;