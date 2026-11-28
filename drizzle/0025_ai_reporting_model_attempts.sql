CREATE TABLE `ai_reporting_model_attempt` (
	`installation_id` text NOT NULL,
	`id` text NOT NULL,
	`job_id` text NOT NULL,
	`feature` text NOT NULL,
	`model_id` text NOT NULL,
	`release_sha256` text NOT NULL,
	`backend` text NOT NULL,
	`outcome` text NOT NULL,
	`hour` integer NOT NULL,
	`received_at` integer NOT NULL,
	`duration_ms` integer NOT NULL,
	`load_ms` integer,
	`loaded` integer,
	`inference_ms` integer,
	PRIMARY KEY(`installation_id`, `id`),
	FOREIGN KEY (`installation_id`) REFERENCES `ai_reporting_installation`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_reporting_attempt_retention_idx` ON `ai_reporting_model_attempt` (`received_at`);--> statement-breakpoint
CREATE INDEX `ai_reporting_attempt_hour_idx` ON `ai_reporting_model_attempt` (`hour`);