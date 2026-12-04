CREATE TABLE `licence_computer` (
  `id` text PRIMARY KEY NOT NULL,
  `scope_id` text NOT NULL,
  `account_id` text NOT NULL REFERENCES `customer_account`(`id`) ON DELETE cascade,
  `user_id` text NOT NULL REFERENCES `user`(`id`),
  `assignment_id` text REFERENCES `licence_seat_assignment`(`id`),
  `grant_kind` text NOT NULL CONSTRAINT `licence_computer_kind_check` CHECK (`grant_kind` IN ('trial','licence')),
  `public_key` text NOT NULL,
  `algorithm` text NOT NULL,
  `key_thumbprint` text NOT NULL,
  `platform` text NOT NULL,
  `label` text NOT NULL,
  `registered_at` integer NOT NULL,
  `last_verified_at` integer NOT NULL,
  `next_check_at` integer NOT NULL,
  `is_replacement` integer NOT NULL DEFAULT 0,
  `generation` integer NOT NULL DEFAULT 1,
  `removed_at` integer,
  `removal_reason` text
);--> statement-breakpoint
CREATE UNIQUE INDEX `licence_computer_scope_key_idx` ON `licence_computer` (`scope_id`,`key_thumbprint`);--> statement-breakpoint
CREATE INDEX `licence_computer_account_idx` ON `licence_computer` (`account_id`,`user_id`,`registered_at`);--> statement-breakpoint
CREATE TABLE `licence_computer_challenge` (
  `id` text PRIMARY KEY NOT NULL,
  `account_id` text NOT NULL REFERENCES `customer_account`(`id`) ON DELETE cascade,
  `user_id` text NOT NULL REFERENCES `user`(`id`) ON DELETE cascade,
  `nonce` text NOT NULL,
  `public_key` text NOT NULL,
  `platform` text NOT NULL,
  `expires_at` integer NOT NULL,
  `used_at` integer
);--> statement-breakpoint
CREATE INDEX `licence_computer_challenge_expiry_idx` ON `licence_computer_challenge` (`expires_at`);--> statement-breakpoint
CREATE INDEX `licence_computer_challenge_account_idx` ON `licence_computer_challenge` (`account_id`,`user_id`);--> statement-breakpoint
CREATE TABLE `licence_computer_replacement_approval` (
  `id` text PRIMARY KEY NOT NULL,
  `account_id` text NOT NULL REFERENCES `customer_account`(`id`) ON DELETE cascade,
  `user_id` text NOT NULL REFERENCES `user`(`id`) ON DELETE cascade,
  `approved_by_user_id` text NOT NULL REFERENCES `user`(`id`),
  `reason` text NOT NULL,
  `expires_at` integer NOT NULL,
  `used_at` integer
);--> statement-breakpoint
CREATE INDEX `licence_computer_replacement_account_idx` ON `licence_computer_replacement_approval` (`account_id`,`user_id`,`expires_at`);
