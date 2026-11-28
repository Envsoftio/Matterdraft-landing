ALTER TABLE `ai_reporting_daily_usage` ADD `review_accepted` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_reporting_daily_usage` ADD `review_edited` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_reporting_daily_usage` ADD `review_rejected` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_reporting_event` ADD `review_accepted` integer;--> statement-breakpoint
ALTER TABLE `ai_reporting_event` ADD `review_edited` integer;--> statement-breakpoint
ALTER TABLE `ai_reporting_event` ADD `review_rejected` integer;