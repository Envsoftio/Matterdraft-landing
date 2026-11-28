CREATE TABLE `ai_reporting_inventory` (
	`installation_id` text PRIMARY KEY NOT NULL,
	`consent_version` integer NOT NULL,
	`sequence` integer NOT NULL,
	`hour` integer NOT NULL,
	`received_at` integer NOT NULL,
	`ai_enabled` integer NOT NULL,
	`platform` text NOT NULL,
	`releases` text NOT NULL,
	FOREIGN KEY (`installation_id`) REFERENCES `ai_reporting_installation`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_reporting_inventory_retention_idx` ON `ai_reporting_inventory` (`received_at`);