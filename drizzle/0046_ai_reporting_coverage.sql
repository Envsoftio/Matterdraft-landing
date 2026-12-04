ALTER TABLE `ai_reporting_event` ADD `dropped_events` integer;--> statement-breakpoint
ALTER TABLE `ai_reporting_installation` ADD `diagnostics` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_reporting_installation` ADD `last_reported_at` integer;--> statement-breakpoint
UPDATE `ai_reporting_installation` AS i SET
  `diagnostics` = i.enabled,
  `last_reported_at` = NULLIF(MAX(
    COALESCE((SELECT MAX(e.received_at) FROM ai_reporting_event e WHERE e.installation_id=i.id),0),
    COALESCE((SELECT MAX(a.received_at) FROM ai_reporting_model_attempt a WHERE a.installation_id=i.id),0),
    COALESCE((SELECT s.received_at FROM ai_reporting_inventory s WHERE s.installation_id=i.id),0)
  ),0);
