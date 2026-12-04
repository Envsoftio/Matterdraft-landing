CREATE TABLE `licence_term` (
  `id` text PRIMARY KEY NOT NULL,
  `account_id` text NOT NULL REFERENCES `customer_account`(`id`) ON DELETE cascade,
  `seat_quantity` integer NOT NULL CHECK (`seat_quantity` BETWEEN 1 AND 100),
  `starts_at` integer NOT NULL,
  `ends_at` integer NOT NULL CHECK (`ends_at` > `starts_at`),
  `source` text NOT NULL CHECK (`source` IN ('staff_grant', 'purchase')),
  `reference` text NOT NULL,
  `reason` text NOT NULL,
  `created_by_user_id` text NOT NULL REFERENCES `user`(`id`),
  `created_at` integer NOT NULL,
  `supersedes_id` text UNIQUE REFERENCES `licence_term`(`id`),
  `purchase_id` text UNIQUE REFERENCES `licence_purchase`(`id`),
  `revoked_at` integer,
  `revocation_reason` text,
  CHECK ((`revoked_at` IS NULL) = (`revocation_reason` IS NULL))
);--> statement-breakpoint
CREATE INDEX `licence_term_account_period_idx` ON `licence_term` (`account_id`,`starts_at`,`ends_at`);--> statement-breakpoint
INSERT INTO `licence_term`
  (`id`,`account_id`,`seat_quantity`,`starts_at`,`ends_at`,`source`,`reference`,`reason`,`created_by_user_id`,`created_at`,`purchase_id`)
SELECT 'purchase:' || id,account_id,quantity,paid_from,paid_through,'purchase',id,'Verified purchase',buyer_id,paid_from,id
FROM licence_purchase WHERE status='paid' AND paid_from IS NOT NULL AND paid_through>paid_from;--> statement-breakpoint
CREATE TABLE `licence_seat_assignment` (
  `id` text PRIMARY KEY NOT NULL,
  `account_id` text NOT NULL REFERENCES `customer_account`(`id`) ON DELETE cascade,
  `user_id` text NOT NULL REFERENCES `user`(`id`),
  `generation` integer NOT NULL CHECK (`generation` >= 1),
  `assigned_at` integer NOT NULL,
  `assigned_by_user_id` text NOT NULL REFERENCES `user`(`id`),
  `ended_at` integer
);--> statement-breakpoint
CREATE UNIQUE INDEX `licence_seat_current_idx` ON `licence_seat_assignment` (`account_id`,`user_id`) WHERE `ended_at` IS NULL;--> statement-breakpoint
CREATE INDEX `licence_seat_history_idx` ON `licence_seat_assignment` (`account_id`,`user_id`,`generation`);--> statement-breakpoint
CREATE INDEX `licence_trial_person_idx` ON `licence_trial` (`started_by_user_id`);--> statement-breakpoint
CREATE TABLE `desktop_licence_request_limit` (
  `scope` text NOT NULL CHECK (`scope` IN ('user', 'account')),
  `subject_id` text NOT NULL,
  `window_start` integer NOT NULL,
  `request_count` integer NOT NULL,
  PRIMARY KEY (`scope`,`subject_id`)
);
