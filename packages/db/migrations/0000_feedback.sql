CREATE TABLE `feedback` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer NOT NULL,
	`kind` text NOT NULL,
	`tool_slug` text,
	`message` text NOT NULL,
	`email` text,
	`user_agent` text,
	`release` text,
	`status` text DEFAULT 'new' NOT NULL,
	`triage` text,
	`ip_hash` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `feedback_ip_hash_created_at` ON `feedback` (`ip_hash`,`created_at`);--> statement-breakpoint
CREATE INDEX `feedback_status` ON `feedback` (`status`);