CREATE TABLE `ai_reporting_event` (
	`installation_id` text NOT NULL,
	`id` text NOT NULL,
	`model_id` text NOT NULL,
	`kind` text NOT NULL,
	`hour` integer NOT NULL,
	`received_at` integer NOT NULL,
	PRIMARY KEY(`installation_id`, `id`),
	FOREIGN KEY (`installation_id`) REFERENCES `ai_reporting_installation`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_reporting_retention_idx` ON `ai_reporting_event` (`received_at`);--> statement-breakpoint
CREATE TABLE `ai_reporting_installation` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`user_id` text NOT NULL,
	`enabled` integer NOT NULL,
	`consent_version` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `customer_account`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_reporting_account_idx` ON `ai_reporting_installation` (`account_id`,`user_id`);