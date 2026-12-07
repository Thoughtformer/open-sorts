CREATE TABLE IF NOT EXISTS `shared_projects` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`payload` text NOT NULL,
	`shared_at` text NOT NULL
);
CREATE INDEX IF NOT EXISTS `shared_projects_owner_idx` ON `shared_projects` (`owner_id`);
CREATE INDEX IF NOT EXISTS `shared_projects_shared_at_idx` ON `shared_projects` (`shared_at`);
