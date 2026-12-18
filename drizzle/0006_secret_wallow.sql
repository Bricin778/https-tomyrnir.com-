CREATE TABLE `registrations` (
	`id` text PRIMARY KEY NOT NULL,
	`steam_key` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `registrations_steam_key_unique` ON `registrations` (`steam_key`);