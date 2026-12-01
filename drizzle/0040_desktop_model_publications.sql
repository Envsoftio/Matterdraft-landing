ALTER TABLE `ai_model_release` ADD `desktop_tier` text;
--> statement-breakpoint
ALTER TABLE `ai_model_release` ADD `desktop_name` text;
--> statement-breakpoint
ALTER TABLE `ai_model_release` ADD `desktop_published_at` integer;
--> statement-breakpoint
-- Preserve current downloads and retain older releases for existing installations.
INSERT INTO ai_model_release (sha256, model_id, revision, bytes, source_url, license, first_published_at, desktop_tier, desktop_name, desktop_published_at) VALUES
  ('aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223', 'qwen3.5-2b-q4-k-m', '802854bfd388ed92748de119df31327962811548', 1280835840, 'https://huggingface.co/unsloth/Qwen3.5-2B-GGUF/resolve/802854bfd388ed92748de119df31327962811548/Qwen3.5-2B-Q4_K_M.gguf', 'Apache-2.0', unixepoch() * 1000, 'essential', 'Qwen3.5 2B', 0),
  ('00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4', 'qwen3.5-4b-q4-k-m', '720bb031aae5488eae5d6a78768e6d826662b2ae', 2740937888, 'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/720bb031aae5488eae5d6a78768e6d826662b2ae/Qwen3.5-4B-Q4_K_M.gguf', 'Apache-2.0', unixepoch() * 1000, 'balanced', 'Qwen3.5 4B', 0),
  ('03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8', 'qwen3.5-9b-q4-k-m', 'dcb5858fb5302827076259ceafff1690cb56d736', 5680522464, 'https://huggingface.co/unsloth/Qwen3.5-9B-GGUF/resolve/dcb5858fb5302827076259ceafff1690cb56d736/Qwen3.5-9B-Q4_K_M.gguf', 'Apache-2.0', unixepoch() * 1000, 'advanced', 'Qwen3.5 9B', 0),
  ('84b5f7f112156d63836a01a69dc3f11a6ba63b10a23b8ca7a7efaf52d5a2d806', 'qwen3.5-27b-q4-k-m', '207d467c0085ba5f42a8552fff6d821ff2856996', 16740812704, 'https://huggingface.co/unsloth/Qwen3.5-27B-GGUF/resolve/207d467c0085ba5f42a8552fff6d821ff2856996/Qwen3.5-27B-Q4_K_M.gguf', 'Apache-2.0', unixepoch() * 1000, 'professional', 'Qwen3.5 27B', 0),
  ('22b4685acd49e9ba54cece93e59c1f6f721960da7ac872601ac8aef4245f31e6', 'multilingual-e5-small-q8', '178420da727e544c2689e89b6648b205ad176eda', 476618048, 'https://huggingface.co/cstr/multilingual-e5-small-GGUF/resolve/178420da727e544c2689e89b6648b205ad176eda/multilingual-e5-small.gguf', 'MIT', unixepoch() * 1000, 'search', 'Multilingual E5 small', 0),
  ('1b04acba824817554f4ce23639bc8495ff70453b8fcb047900c731521021f2c1', 'qwen3.5-2b-q4-k-m', 'f6d5376be1edb4d416d56da11e5397a961aca8ae', 2012012800, 'https://huggingface.co/unsloth/Qwen3.5-2B-GGUF/resolve/f6d5376be1edb4d416d56da11e5397a961aca8ae/Qwen3.5-2B-Q8_0.gguf', 'Apache-2.0', unixepoch() * 1000, 'essential', 'Qwen3.5 2B', 1),
  ('10cc391b403021dd11c614679d2fd92f611c3681d29e29651b717316965d61e1', 'qwen3.5-4b-q4-k-m', 'e87f176479d0855a907a41277aca2f8ee7a09523', 4482403488, 'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/e87f176479d0855a907a41277aca2f8ee7a09523/Qwen3.5-4B-Q8_0.gguf', 'Apache-2.0', unixepoch() * 1000, 'balanced', 'Qwen3.5 4B', 1),
  ('809626574d0cb43d4becfa56169980da2bb448f2299270f7be443cb89d0a6ae4', 'qwen3.5-9b-q4-k-m', '3885219b6810b007914f3a7950a8d1b469d598a5', 9527502048, 'https://huggingface.co/unsloth/Qwen3.5-9B-GGUF/resolve/3885219b6810b007914f3a7950a8d1b469d598a5/Qwen3.5-9B-Q8_0.gguf', 'Apache-2.0', unixepoch() * 1000, 'advanced', 'Qwen3.5 9B', 1),
  ('6b0a101b0a86697fe11eabcc1a7db72699a9f3d4b18b6a1ac75ea3fb2c26c450', 'qwen3.5-27b-q4-k-m', '3221f178a6b842d04f1fb42f1c413534adcc0a6a', 28595763104, 'https://huggingface.co/unsloth/Qwen3.5-27B-GGUF/resolve/3221f178a6b842d04f1fb42f1c413534adcc0a6a/Qwen3.5-27B-Q8_0.gguf', 'Apache-2.0', unixepoch() * 1000, 'professional', 'Qwen3.5 27B', 1),
  ('0a34067a40f25d3149b36885faa62bee0e5284d0f9edc102acfc00e115d953e8', 'multilingual-e5-small-q8', '274299fdb785d87e8d907a24af76016cb1a8a1d8', 131624960, 'https://huggingface.co/cstr/multilingual-e5-small-GGUF/resolve/274299fdb785d87e8d907a24af76016cb1a8a1d8/multilingual-e5-small-q8_0.gguf', 'MIT', unixepoch() * 1000, 'search', 'Multilingual E5 small', 1)
ON CONFLICT(sha256) DO UPDATE SET
  first_published_at = coalesce(ai_model_release.first_published_at, excluded.first_published_at),
  desktop_tier = excluded.desktop_tier, desktop_name = excluded.desktop_name,
  desktop_published_at = excluded.desktop_published_at
WHERE ai_model_release.model_id = excluded.model_id AND ai_model_release.bytes = excluded.bytes;
