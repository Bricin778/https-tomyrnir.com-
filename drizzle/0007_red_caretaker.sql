CREATE TABLE `application_players` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`application_id` text NOT NULL,
	`steam_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `application_players_event_steam` ON `application_players` (`event_id`,`steam_key`);--> statement-breakpoint
CREATE TABLE `registration_events` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`created_at` text NOT NULL,
	`closed_at` text,
	`bracket_id` text
);
--> statement-breakpoint
CREATE TABLE `team_applications` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`team` text NOT NULL,
	`team_key` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `team_applications_event_name` ON `team_applications` (`event_id`,`team_key`);--> statement-breakpoint
CREATE TABLE `team_logos` (
	`id` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	`created_at` text NOT NULL
);
