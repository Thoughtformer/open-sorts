CREATE TABLE `discovery_budget` (
	`key` text PRIMARY KEY NOT NULL,
	`started_at` integer NOT NULL,
	`count` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `discovery_cache` (
	`key` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `discovery_cooldown` (
	`source` text PRIMARY KEY NOT NULL,
	`until` integer NOT NULL
);
