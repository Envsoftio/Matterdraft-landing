CREATE TABLE `ai_reporting_daily_usage` (
	`installation_id` text NOT NULL,
	`day` integer NOT NULL,
	`feature` text NOT NULL,
	`requested` integer NOT NULL,
	`terminal` integer NOT NULL,
	`executed` integer NOT NULL,
	`completed` integer NOT NULL,
	`partial` integer NOT NULL,
	`cancelled` integer NOT NULL,
	`deferred` integer NOT NULL,
	`failed` integer NOT NULL,
	`fallback` integer NOT NULL,
	PRIMARY KEY(`installation_id`, `day`, `feature`),
	FOREIGN KEY (`installation_id`) REFERENCES `ai_reporting_installation`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_reporting_daily_retention_idx` ON `ai_reporting_daily_usage` (`day`);--> statement-breakpoint
CREATE INDEX `ai_reporting_hour_idx` ON `ai_reporting_event` (`hour`);--> statement-breakpoint
INSERT INTO `ai_reporting_daily_usage`
  (installation_id, day, feature, requested, terminal, executed, completed, partial,
   cancelled, deferred, failed, fallback)
SELECT installation_id, hour / 24, feature,
  COUNT(CASE WHEN kind = 'job_requested' THEN 1 END),
  COUNT(CASE WHEN kind = 'job_terminal' THEN 1 END),
  COUNT(CASE WHEN executed = 1 THEN 1 END),
  COUNT(CASE WHEN outcome = 'completed' THEN 1 END),
  COUNT(CASE WHEN outcome = 'partial' THEN 1 END),
  COUNT(CASE WHEN outcome = 'cancelled' THEN 1 END),
  COUNT(CASE WHEN outcome = 'deferred' THEN 1 END),
  COUNT(CASE WHEN outcome = 'failed' THEN 1 END),
  COUNT(CASE WHEN fallback = 1 THEN 1 END)
FROM `ai_reporting_event`
WHERE kind IN ('job_requested', 'job_terminal') AND feature IS NOT NULL
  AND hour / 24 >= CAST(strftime('%s', 'now') AS integer) / 86400 - 89
  AND received_at >= (CAST(strftime('%s', 'now') AS integer) - 7776000) * 1000
GROUP BY installation_id, hour / 24, feature;
