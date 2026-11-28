ALTER TABLE `ai_reporting_installation` ADD `ingest_hour` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_reporting_installation` ADD `ingest_batches` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_reporting_installation` ADD `rejected_events` integer DEFAULT 0 NOT NULL;