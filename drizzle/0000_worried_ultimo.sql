CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`accountId` text NOT NULL,
	`providerId` text NOT NULL,
	`userId` text NOT NULL,
	`accessToken` text,
	`refreshToken` text,
	`idToken` text,
	`expiresAt` integer,
	`password` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `approval_request` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`requested_by` text NOT NULL,
	`request_type` text NOT NULL,
	`justification` text NOT NULL,
	`video_url` text,
	`additional_time_minutes` integer,
	`status` text DEFAULT 'pending' NOT NULL,
	`approved_by` text,
	`client_approval_required` integer DEFAULT false NOT NULL,
	`client_approved_by` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`respondedAt` integer,
	`response_note` text,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requested_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`approved_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `deliverable` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`tech_id` text NOT NULL,
	`type` text NOT NULL,
	`content` text,
	`metadata` text,
	`submitted` integer DEFAULT false NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`submittedAt` integer,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tech_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `diagnostic_repair_iteration` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`tech_id` text NOT NULL,
	`iteration_number` integer NOT NULL,
	`hypothesis` text NOT NULL,
	`hypothesis_video_url` text,
	`hypothesis_photo_urls` text,
	`mode` text NOT NULL,
	`test_description` text,
	`test_outcome` text DEFAULT 'in_progress' NOT NULL,
	`test_notes` text,
	`start_time` integer DEFAULT (unixepoch()) NOT NULL,
	`end_time` integer,
	`duration_minutes` integer,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tech_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `fault_determination` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`fault_party` text NOT NULL,
	`scenario` text NOT NULL,
	`additional_cost_cad` real,
	`additional_time_minutes` integer,
	`evidence_description` text NOT NULL,
	`evidence_video_urls` text,
	`evidence_photo_urls` text,
	`tech_absorbs` integer DEFAULT false NOT NULL,
	`tech_absorbs_amount` real,
	`client_charged` integer DEFAULT false NOT NULL,
	`client_charged_amount` real,
	`mad_absorbs` integer DEFAULT false NOT NULL,
	`mad_absorbs_amount` real,
	`determined_by` text NOT NULL,
	`approved_by` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`notes` text,
	`dispute_reason` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`approvedAt` integer,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`determined_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`approved_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `geofence` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`reference_id` text NOT NULL,
	`center_lat` real NOT NULL,
	`center_lng` real NOT NULL,
	`radius_meters` integer DEFAULT 250 NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`expiresAt` integer
);
--> statement-breakpoint
CREATE TABLE `geofence_event` (
	`id` text PRIMARY KEY NOT NULL,
	`geofence_id` text NOT NULL,
	`tech_id` text NOT NULL,
	`event_type` text NOT NULL,
	`timestamp` integer NOT NULL,
	`gps_point_id` text,
	`auto_action_triggered` text,
	FOREIGN KEY (`geofence_id`) REFERENCES `geofence`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tech_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`gps_point_id`) REFERENCES `gps_tracking_point`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `gps_tracking_point` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`tech_id` text NOT NULL,
	`timestamp` integer NOT NULL,
	`lat` real NOT NULL,
	`lng` real NOT NULL,
	`accuracy_meters` real,
	`source` text NOT NULL,
	`speed_kmh` real,
	`heading_degrees` real,
	`conflict` integer DEFAULT false NOT NULL,
	`conflict_details` text,
	`optimistic` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tech_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `incident` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text DEFAULT 'created' NOT NULL,
	`client_company` text NOT NULL,
	`problem_nature` text NOT NULL,
	`onsite_contact_name` text NOT NULL,
	`onsite_contact_phone` text NOT NULL,
	`responsible_name` text NOT NULL,
	`responsible_phone` text NOT NULL,
	`location_lat` real NOT NULL,
	`location_lng` real NOT NULL,
	`location_address` text NOT NULL,
	`assigned_tech_id` text,
	`tech_position_at_assignment_lat` real,
	`tech_position_at_assignment_lng` real,
	`nearest_service_point_id` text,
	`intervention_type_id` text,
	`approved_inspect_minutes` integer,
	`approved_repair_minutes` integer,
	`km_billable` real,
	`time_billable_minutes` integer,
	`billing_locked` integer DEFAULT false NOT NULL,
	`requires_manual_review` integer DEFAULT false NOT NULL,
	`review_reason` text,
	`state_context` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	`completedAt` integer,
	FOREIGN KEY (`assigned_tech_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nearest_service_point_id`) REFERENCES `service_point`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`intervention_type_id`) REFERENCES `intervention_type`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `incident_event` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`user_id` text,
	`event_type` text NOT NULL,
	`timestamp` integer DEFAULT (unixepoch()) NOT NULL,
	`content_text` text,
	`photo_urls` text,
	`video_url` text,
	`gps_lat` real,
	`gps_lng` real,
	`metadata` text,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `intervention_type` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`assessment_minutes` integer DEFAULT 15 NOT NULL,
	`assessment_tolerance_minutes` integer DEFAULT 5 NOT NULL,
	`diagnostic_minutes` integer DEFAULT 30 NOT NULL,
	`diagnostic_tolerance_minutes` integer DEFAULT 10 NOT NULL,
	`repair_minutes` integer DEFAULT 45 NOT NULL,
	`repair_tolerance_minutes` integer DEFAULT 15 NOT NULL,
	`finalization_minutes` integer DEFAULT 15 NOT NULL,
	`arrival_doc_minutes` integer DEFAULT 15 NOT NULL,
	`arrival_doc_tolerance_minutes` integer DEFAULT 5 NOT NULL,
	`diagnostic_repair_pool_minutes` integer DEFAULT 60 NOT NULL,
	`required_photos` text DEFAULT '[]' NOT NULL,
	`require_diagnostic_video` integer DEFAULT true NOT NULL,
	`allow_partial_deliverable_save` integer DEFAULT true NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `missing_equipment_request` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`problem_cycle_id` text,
	`requested_by` text NOT NULL,
	`requested_at` integer DEFAULT (unixepoch()) NOT NULL,
	`equipment_description` text NOT NULL,
	`equipment_part_number` text,
	`estimated_cost_cad` real,
	`urgency` text DEFAULT 'high' NOT NULL,
	`justification_text` text NOT NULL,
	`justification_video_url` text,
	`reason_missing` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`approved_by` text,
	`approved_at` integer,
	`denial_reason` text,
	`obtained_at` integer,
	`actual_cost_cad` real,
	`supplier_name` text,
	`receipt_photo_url` text,
	`billed_to_client` integer DEFAULT false NOT NULL,
	`absorbed_by_mad` integer DEFAULT false NOT NULL,
	`absorbed_by_tech` integer DEFAULT false NOT NULL,
	`wait_time_minutes` integer,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`problem_cycle_id`) REFERENCES `problem_diagnosis_repair_cycle`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`requested_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`approved_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `problem_diagnosis_repair_cycle` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`tech_id` text NOT NULL,
	`problem_number` integer NOT NULL,
	`problem_description` text NOT NULL,
	`problem_status` text DEFAULT 'identified' NOT NULL,
	`current_cycle_number` integer DEFAULT 1 NOT NULL,
	`last_diagnosis_video_url` text,
	`last_diagnosis_at` integer,
	`last_hypothesis` text,
	`last_repair_video_url` text,
	`last_repair_at` integer,
	`last_repair_action` text,
	`problem_resolved` integer DEFAULT false NOT NULL,
	`resolution_photo_urls` text,
	`total_cycles` integer DEFAULT 0 NOT NULL,
	`total_duration_minutes` integer DEFAULT 0 NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`resolvedAt` integer,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tech_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `punch_clock_event` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`tech_id` text NOT NULL,
	`punch_type` text NOT NULL,
	`start_time` integer NOT NULL,
	`end_time` integer,
	`start_gps_lat` real,
	`start_gps_lng` real,
	`end_gps_lat` real,
	`end_gps_lng` real,
	`km_traveled` real,
	`duration_minutes` integer,
	`billable` integer DEFAULT true NOT NULL,
	`reason` text,
	`approved_by` text,
	`metadata` text,
	`optimistic` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tech_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`approved_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `responsibility_chain` (
	`id` text PRIMARY KEY NOT NULL,
	`incident_id` text NOT NULL,
	`current_holder` text NOT NULL,
	`current_holder_role` text NOT NULL,
	`stage` text NOT NULL,
	`received_at` integer DEFAULT (unixepoch()) NOT NULL,
	`expected_handoff_minutes` integer NOT NULL,
	`overdue_at` integer NOT NULL,
	`is_overdue` integer DEFAULT false NOT NULL,
	`handoff_at` integer,
	`handoff_to_user_id` text,
	`escalated` integer DEFAULT false NOT NULL,
	`escalation_reason` text,
	`escalation_video_url` text,
	`previous_holder` text,
	`previous_holder_duration_minutes` integer,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`incident_id`) REFERENCES `incident`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`current_holder`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`handoff_to_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`previous_holder`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `service_point` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`address` text NOT NULL,
	`lat` real NOT NULL,
	`lng` real NOT NULL,
	`geofence_radius_meters` integer DEFAULT 250 NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expiresAt` integer NOT NULL,
	`token` text NOT NULL,
	`ipAddress` text,
	`userAgent` text,
	`userId` text NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`emailVerified` integer DEFAULT false NOT NULL,
	`image` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	`role` text DEFAULT 'tech' NOT NULL,
	`phone` text,
	`active` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expiresAt` integer NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
