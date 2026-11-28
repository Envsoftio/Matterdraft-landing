CREATE TABLE `ai_health_alert` (
	`metric` text NOT NULL,
	`hour` integer NOT NULL,
	`event_count` integer NOT NULL,
	PRIMARY KEY(`metric`, `hour`)
);
--> statement-breakpoint
CREATE INDEX `ai_health_alert_hour_idx` ON `ai_health_alert` (`hour`);--> statement-breakpoint
DROP INDEX `ai_catalog_version_idx`;--> statement-breakpoint
ALTER TABLE `ai_catalog_publication` ADD `channel` text DEFAULT 'apple-silicon' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `ai_catalog_version_idx` ON `ai_catalog_publication` (`channel`,`trust_version`,`sequence`);