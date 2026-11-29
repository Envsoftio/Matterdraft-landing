CREATE TABLE `ai_model` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`mode` text NOT NULL,
	`artifact_url` text,
	`artifact_revision` text,
	`artifact_bytes` integer,
	`artifact_sha256` text,
	`artifact_license` text,
	`revision` integer NOT NULL
);
