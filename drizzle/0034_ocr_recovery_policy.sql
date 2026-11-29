CREATE TABLE `ocr_recovery_policy` (
  `id` integer PRIMARY KEY,
  `download_enabled` integer NOT NULL DEFAULT 0,
  `execution_enabled` integer NOT NULL DEFAULT 0,
  `updated_at` integer NOT NULL,
  `updated_by_user_id` text NOT NULL,
  CONSTRAINT `ocr_recovery_policy_singleton` CHECK (`id` = 1),
  CONSTRAINT `ocr_recovery_policy_download_boolean` CHECK (`download_enabled` IN (0, 1)),
  CONSTRAINT `ocr_recovery_policy_execution_boolean` CHECK (`execution_enabled` IN (0, 1))
);
