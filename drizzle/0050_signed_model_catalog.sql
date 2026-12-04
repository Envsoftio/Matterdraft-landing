CREATE TABLE ai_catalog_head (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  sequence INTEGER NOT NULL,
  issued_at INTEGER NOT NULL,
  rollback_from INTEGER
);
--> statement-breakpoint
INSERT INTO ai_catalog_head (id, sequence, issued_at) VALUES (1, 1, unixepoch() * 1000);
--> statement-breakpoint
CREATE TABLE ai_catalog_variant (
  id TEXT PRIMARY KEY,
  model_id TEXT NOT NULL,
  sha256 TEXT NOT NULL REFERENCES ai_model_release(sha256),
  tier TEXT NOT NULL,
  name TEXT NOT NULL,
  platform TEXT NOT NULL,
  backend TEXT NOT NULL CHECK (backend IN ('metal', 'cpu', 'vulkan')),
  quantization TEXT NOT NULL CHECK (quantization IN ('Q4_K_M', 'Q5_K_M', 'Q6_K', 'Q8_0', 'IQ4_XS')),
  profile TEXT NOT NULL CHECK (json_valid(profile)),
  channel TEXT NOT NULL CHECK (channel IN ('pilot', 'stable')),
  state TEXT NOT NULL CHECK (state IN ('draft', 'approved', 'published', 'retired', 'revoked')),
  legacy INTEGER NOT NULL DEFAULT 0,
  author TEXT REFERENCES user(id),
  approved_by TEXT REFERENCES user(id),
  published_at INTEGER,
  UNIQUE (sha256, tier, platform, backend, channel)
);
--> statement-breakpoint
CREATE TABLE ai_catalog_revocation (
  sha256 TEXT PRIMARY KEY REFERENCES ai_model_release(sha256),
  replacement TEXT REFERENCES ai_catalog_variant(id)
);
--> statement-breakpoint
-- Preserve the existing Apple Silicon desktop variants. New variants require independent approval.
INSERT INTO ai_catalog_variant
  (id, model_id, sha256, tier, name, platform, backend, quantization, profile, channel, state, legacy, published_at)
SELECT r.sha256 || '-macos-arm64', r.model_id, r.sha256, r.desktop_tier, r.desktop_name,
  'macos-arm64', CASE WHEN r.desktop_tier = 'search' THEN 'cpu' ELSE 'metal' END,
  CASE WHEN replace(lower(r.source_url), '_', '-') GLOB '*[-.]q4-k-m.gguf' THEN 'Q4_K_M' ELSE 'Q8_0' END,
  json_object(
    'minimumRamGiB', CASE r.desktop_tier WHEN 'balanced' THEN 16 WHEN 'advanced' THEN 24 WHEN 'professional' THEN 48 ELSE 8 END,
    'hostBudgetGiB', CASE r.desktop_tier WHEN 'balanced' THEN 8 WHEN 'advanced' THEN 14 WHEN 'professional' THEN 36 WHEN 'search' THEN 1 ELSE 4 END,
    'gpuBudgetGiB', 0,
    'contextProfiles', json_object('default', CASE WHEN r.desktop_tier = 'search' THEN 512 ELSE 3072 END),
    'minimumAppVersion', '0.0.0', 'mirrors', json('[]')
  ), 'stable', 'published', 1, r.desktop_published_at
FROM ai_model_release r
WHERE r.desktop_published_at IS NOT NULL AND r.desktop_tier IS NOT NULL AND r.desktop_name IS NOT NULL;
--> statement-breakpoint
CREATE TRIGGER ai_catalog_availability_insert AFTER INSERT ON ai_model_availability BEGIN
  UPDATE ai_catalog_head SET sequence = sequence + 1, issued_at = max(issued_at + 1, NEW.updated_at), rollback_from = NULL WHERE id = 1;
END;
--> statement-breakpoint
CREATE TRIGGER ai_catalog_availability_update AFTER UPDATE OF enabled ON ai_model_availability
WHEN NEW.enabled <> OLD.enabled BEGIN
  UPDATE ai_catalog_head SET sequence = sequence + 1, issued_at = max(issued_at + 1, NEW.updated_at), rollback_from = NULL WHERE id = 1;
END;
