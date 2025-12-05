CREATE TABLE `billing_snooze_log` (
	`id` text PRIMARY KEY NOT NULL,
	`invoice_id` text,
	`incident_id` text NOT NULL,
	`snoozed_by` text NOT NULL,
	`snoozed_at` integer DEFAULT (unixepoch()) NOT NULL,
	`reason_category` text NOT NULL,
	`reason_detail` text,
	`reason_video_url` text,
	`snooze_hours` integer NOT NULL,
	`original_deadline` integer NOT NULL,
	`new_deadline` integer NOT NULL,
	`needs_support` integer DEFAULT false NOT NULL,
	`support_notified` integer DEFAULT false NOT NULL,
	`escalated_to` text,
	`escalated_to_role` text,
	`resolved_at` integer,
	`resolution_notes` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`invoice_id`) REFERENCES `invoice`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`snoozed_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`escalated_to`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `branch` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`timezone` text DEFAULT 'America/Montreal' NOT NULL,
	`territory` text,
	`notes` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `branch_slug_unique` ON `branch` (`slug`);--> statement-breakpoint
CREATE TABLE `incident_proposal` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`tech_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`responded_at` integer,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tech_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `incident_proposal_incident_idx` ON `incident_proposal` (`incident_id`);--> statement-breakpoint
CREATE INDEX `incident_proposal_tech_idx` ON `incident_proposal` (`tech_id`);--> statement-breakpoint
CREATE TABLE `invoice` (
	`id` text PRIMARY KEY NOT NULL,
	`invoice_number` text NOT NULL,
	`incident_id` text NOT NULL,
	`client_company` text NOT NULL,
	`client_contact` text,
	`client_email` text,
	`client_phone` text,
	`client_address` text,
	`intervention_location` text,
	`unit_number` text,
	`problem_description` text,
	`tech_names` text,
	`intervention_date` integer,
	`status` text DEFAULT 'draft' NOT NULL,
	`subtotal_cents` integer NOT NULL,
	`discount_percent` integer DEFAULT 0,
	`discount_cents` integer DEFAULT 0,
	`tps_cents` integer NOT NULL,
	`tvq_cents` integer NOT NULL,
	`total_cents` integer NOT NULL,
	`line_items` text NOT NULL,
	`adjustments` text,
	`notes` text,
	`terms_net` integer DEFAULT 30 NOT NULL,
	`generated_at` integer,
	`due_date` integer,
	`paid_at` integer,
	`email_sent_at` integer,
	`payment_method` text,
	`payment_reference` text,
	`created_by` text NOT NULL,
	`sent_by` text,
	`approved_by` text,
	`pdf_url` text,
	`quickbooks_id` text,
	`quickbooks_synced_at` integer,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`sent_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`approved_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `invoice_invoice_number_unique` ON `invoice` (`invoice_number`);--> statement-breakpoint
CREATE TABLE `page_metadata` (
	`id` text PRIMARY KEY NOT NULL,
	`route` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`og_title` text,
	`og_description` text,
	`og_image` text,
	`twitter_title` text,
	`twitter_description` text,
	`twitter_image` text,
	`updated_by` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`updated_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `page_metadata_route_unique` ON `page_metadata` (`route`);--> statement-breakpoint
CREATE TABLE `quickbooks_mapping` (
	`id` text PRIMARY KEY NOT NULL,
	`mad_entity_type` text NOT NULL,
	`mad_entity_id` text NOT NULL,
	`qb_entity_id` text NOT NULL,
	`qb_sync_token` text,
	`last_synced_at` integer DEFAULT (unixepoch()) NOT NULL,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	`sync_error` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `staff_shift` (
	`id` text PRIMARY KEY NOT NULL,
	`branch_id` text,
	`user_id` text,
	`role` text NOT NULL,
	`shift_type` text,
	`start_time` integer NOT NULL,
	`end_time` integer NOT NULL,
	`timezone` text DEFAULT 'America/Montreal' NOT NULL,
	`notes` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branch`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
ALTER TABLE `incident` ADD `branch_id` text REFERENCES branch(id);--> statement-breakpoint
ALTER TABLE `incident` ADD `is_test_data` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `media_asset` ADD `deleted_at` integer;--> statement-breakpoint
ALTER TABLE `media_asset` ADD `phase` text;--> statement-breakpoint
ALTER TABLE `media_asset` ADD `label` text;--> statement-breakpoint
ALTER TABLE `media_asset` ADD `display_order` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `media_asset` ADD `reviewed_by` text REFERENCES user(id);--> statement-breakpoint
ALTER TABLE `media_asset` ADD `reviewed_at` integer;--> statement-breakpoint
CREATE INDEX `idx_media_incident_phase` ON `media_asset` (`incident_id`,`phase`,`deleted_at`);--> statement-breakpoint
CREATE INDEX `idx_media_deleted` ON `media_asset` (`deleted_at`);--> statement-breakpoint
ALTER TABLE `service_point` ADD `branch_id` text REFERENCES branch(id);--> statement-breakpoint
ALTER TABLE `user` ADD `branch_id` text REFERENCES branch(id);