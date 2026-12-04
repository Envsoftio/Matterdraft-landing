ALTER TABLE `ai_reporting_installation` ADD `enrollment_source` text DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
CREATE TABLE `ai_reporting_opt_out` (
  `account_id` text NOT NULL REFERENCES `customer_account`(`id`) ON DELETE cascade,
  `user_id` text NOT NULL REFERENCES `user`(`id`) ON DELETE cascade,
  `updated_at` integer NOT NULL,
  PRIMARY KEY (`account_id`, `user_id`)
);--> statement-breakpoint
INSERT INTO `ai_reporting_opt_out` (`account_id`, `user_id`, `updated_at`)
SELECT m.account_id, m.user_id, MAX(e.created_at)
FROM audit_event e JOIN account_membership m
  ON m.account_id=e.account_id AND m.user_id=e.actor_user_id
WHERE e.event_type IN ('ai_reporting.deleted', 'ai_reporting.withdrawn')
GROUP BY m.account_id, m.user_id;
