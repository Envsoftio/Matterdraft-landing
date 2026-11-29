ALTER TABLE `ai_reporting_event` ADD `job_id` text;--> statement-breakpoint
ALTER TABLE `ai_reporting_event` ADD `feature` text;--> statement-breakpoint
ALTER TABLE `ai_reporting_event` ADD `outcome` text;--> statement-breakpoint
ALTER TABLE `ai_reporting_event` ADD `duration_ms` integer;--> statement-breakpoint
ALTER TABLE `ai_reporting_event` ADD `executed` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `ai_reporting_logical_job_idx` ON `ai_reporting_event` (`installation_id`,`job_id`,`kind`);--> statement-breakpoint
CREATE INDEX `ai_reporting_feature_hour_idx` ON `ai_reporting_event` (`feature`,`hour`);--> statement-breakpoint
ALTER TABLE `ai_reporting_installation` ADD `feature_activity` integer DEFAULT false NOT NULL;