ALTER TABLE `media_asset` ADD `job_id` text;
--> statement-breakpoint
ALTER TABLE `media_asset` ADD `step_key` text;
--> statement-breakpoint
ALTER TABLE `media_asset` ADD `variant` text;
--> statement-breakpoint
ALTER TABLE `media_asset` ADD `priority` text DEFAULT 'normal' NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_media_job_step_variant` ON `media_asset` (`job_id`,`step_key`,`variant`);
--> statement-breakpoint
CREATE INDEX `idx_media_job` ON `media_asset` (`job_id`);
--> statement-breakpoint
CREATE TABLE `mission_capture_snapshot` (
	`job_id` text PRIMARY KEY NOT NULL,
	`incident_id` text,
	`submitted_by` text,
	`steps` text DEFAULT '[]' NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`submitted_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `mission_capture_incident_idx` ON `mission_capture_snapshot` (`incident_id`);
--> statement-breakpoint
CREATE INDEX `mission_capture_updated_idx` ON `mission_capture_snapshot` (`updatedAt`);
