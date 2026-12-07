CREATE TABLE IF NOT EXISTS `mcp_pending_drafts` (
	`token` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`draft_json` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` text NOT NULL
);
CREATE INDEX IF NOT EXISTS `mcp_pending_drafts_owner_idx` ON `mcp_pending_drafts` (`owner_id`, `expires_at`);

CREATE TABLE IF NOT EXISTS `mcp_idempotency` (
	`owner_id` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`project_id` text NOT NULL,
	`project_title` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY (`owner_id`, `idempotency_key`)
);
CREATE INDEX IF NOT EXISTS `mcp_idempotency_owner_idx` ON `mcp_idempotency` (`owner_id`, `created_at`);
