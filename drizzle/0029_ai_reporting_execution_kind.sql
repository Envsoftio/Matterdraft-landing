ALTER TABLE `ai_reporting_daily_usage` ADD `deterministic` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_reporting_daily_usage` ADD `cached` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_reporting_event` ADD `execution_kind` text;