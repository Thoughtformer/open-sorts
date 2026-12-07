CREATE TABLE IF NOT EXISTS `shared_project_votes` (
	`project_id` text NOT NULL,
	`voter_id` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY (`project_id`, `voter_id`)
);
CREATE INDEX IF NOT EXISTS `shared_project_votes_project_idx` ON `shared_project_votes` (`project_id`);

CREATE TABLE IF NOT EXISTS `shared_project_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`author_id` text NOT NULL,
	`author_label` text NOT NULL,
	`body` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
CREATE INDEX IF NOT EXISTS `shared_project_reviews_project_idx` ON `shared_project_reviews` (`project_id`, `created_at` DESC);
