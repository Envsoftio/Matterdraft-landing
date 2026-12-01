CREATE TABLE `_qwen_registry_migration` (
  `legacy_id` text PRIMARY KEY NOT NULL,
  `model_id` text NOT NULL,
  `tier` text NOT NULL,
  `name` text NOT NULL,
  `sha256` text NOT NULL,
  `custom_id` text
);
--> statement-breakpoint
INSERT INTO `_qwen_registry_migration` (legacy_id, model_id, tier, name, sha256) VALUES
  ('qwen3.5-2b-q4-k-m', 'qwen3.5-2b', 'essential', 'Qwen3.5 2B', '1b04acba824817554f4ce23639bc8495ff70453b8fcb047900c731521021f2c1'),
  ('qwen3.5-4b-q4-k-m', 'qwen3.5-4b', 'balanced', 'Qwen3.5 4B', '10cc391b403021dd11c614679d2fd92f611c3681d29e29651b717316965d61e1'),
  ('qwen3.5-9b-q4-k-m', 'qwen3.5-9b', 'advanced', 'Qwen3.5 9B', '809626574d0cb43d4becfa56169980da2bb448f2299270f7be443cb89d0a6ae4'),
  ('qwen3.5-27b-q4-k-m', 'qwen3.5-27b', 'professional', 'Qwen3.5 27B', '6b0a101b0a86697fe11eabcc1a7db72699a9f3d4b18b6a1ac75ea3fb2c26c450');
--> statement-breakpoint
-- A custom draft could already have occupied a new built-in ID.
UPDATE `_qwen_registry_migration` SET custom_id = model_id || '-custom-' || lower(hex(randomblob(16)))
WHERE model_id IN (SELECT id FROM ai_model);
--> statement-breakpoint
UPDATE ai_model SET id = ids.custom_id FROM `_qwen_registry_migration` AS ids
WHERE ai_model.id = ids.model_id AND ids.custom_id IS NOT NULL;
--> statement-breakpoint
UPDATE ai_model_availability SET model_id = ids.custom_id FROM `_qwen_registry_migration` AS ids
WHERE ai_model_availability.model_id = ids.model_id AND ids.custom_id IS NOT NULL;
--> statement-breakpoint
UPDATE ai_model_release SET model_id = ids.custom_id FROM `_qwen_registry_migration` AS ids
WHERE ai_model_release.model_id = ids.model_id AND ids.custom_id IS NOT NULL;
--> statement-breakpoint
UPDATE ai_model SET id = ids.model_id FROM `_qwen_registry_migration` AS ids
WHERE ai_model.id = ids.legacy_id;
--> statement-breakpoint
INSERT INTO ai_model_availability (model_id, enabled, updated_at, updated_by_user_id)
SELECT ids.model_id, a.enabled, a.updated_at, a.updated_by_user_id
FROM ai_model_availability AS a JOIN `_qwen_registry_migration` AS ids ON ids.legacy_id = a.model_id
WHERE true
ON CONFLICT(model_id) DO UPDATE SET enabled = excluded.enabled,
  updated_at = excluded.updated_at, updated_by_user_id = excluded.updated_by_user_id
WHERE excluded.updated_at > ai_model_availability.updated_at;
--> statement-breakpoint
DELETE FROM ai_model_availability WHERE model_id IN (SELECT legacy_id FROM `_qwen_registry_migration`);
--> statement-breakpoint
UPDATE ai_model_release SET model_id = ids.model_id FROM `_qwen_registry_migration` AS ids
WHERE ai_model_release.model_id = ids.legacy_id;
--> statement-breakpoint
-- The Q8 pins may already have been recorded under an artifact ID before 0040.
UPDATE ai_model_release SET model_id = ids.model_id, desktop_tier = ids.tier,
  desktop_name = coalesce(desktop_name, ids.name),
  desktop_published_at = coalesce(desktop_published_at, 1),
  first_published_at = coalesce(first_published_at, unixepoch() * 1000)
FROM `_qwen_registry_migration` AS ids WHERE ai_model_release.sha256 = ids.sha256;
--> statement-breakpoint
-- Preserve artifact metadata and digest links for historical reports.
UPDATE ai_model_release SET desktop_published_at = NULL
WHERE desktop_tier IN ('essential', 'balanced', 'advanced', 'professional')
  AND desktop_published_at IS NOT NULL
  AND replace(lower(source_url), '_', '-') NOT GLOB '*[-.]q8-0.gguf';
--> statement-breakpoint
UPDATE ai_reporting_model_attempt SET model_id = ids.model_id FROM `_qwen_registry_migration` AS ids
WHERE ai_reporting_model_attempt.model_id = ids.legacy_id;
--> statement-breakpoint
UPDATE ai_reporting_event SET model_id = ids.model_id FROM `_qwen_registry_migration` AS ids
WHERE ai_reporting_event.model_id = ids.legacy_id;
--> statement-breakpoint
UPDATE ai_reporting_event SET used_models = (
  SELECT json_group_array(coalesce(ids.model_id, model.value))
  FROM json_each(ai_reporting_event.used_models) AS model
  LEFT JOIN `_qwen_registry_migration` AS ids ON ids.legacy_id = model.value
)
WHERE used_models IS NOT NULL AND EXISTS (
  SELECT 1 FROM json_each(ai_reporting_event.used_models) AS model
  JOIN `_qwen_registry_migration` AS ids ON ids.legacy_id = model.value
);
--> statement-breakpoint
UPDATE ai_reporting_inventory SET releases = (
  SELECT json_group_array(json(CASE WHEN ids.model_id IS NULL THEN release.value
    ELSE json_set(release.value, '$.modelId', ids.model_id) END))
  FROM json_each(ai_reporting_inventory.releases) AS release
  LEFT JOIN `_qwen_registry_migration` AS ids ON ids.legacy_id = json_extract(release.value, '$.modelId')
)
WHERE EXISTS (
  SELECT 1 FROM json_each(ai_reporting_inventory.releases) AS release
  JOIN `_qwen_registry_migration` AS ids ON ids.legacy_id = json_extract(release.value, '$.modelId')
);
--> statement-breakpoint
DROP TABLE `_qwen_registry_migration`;
