CREATE TABLE `ai_compatible_profile` (
	`runtime_sha256` text NOT NULL,
	`model_sha256` text NOT NULL,
	`context_tokens` integer NOT NULL,
	`output_tokens` integer NOT NULL,
	PRIMARY KEY(`runtime_sha256`, `model_sha256`),
	FOREIGN KEY (`runtime_sha256`) REFERENCES `ai_runtime_release`(`sha256`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`model_sha256`) REFERENCES `ai_model_release`(`sha256`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `ai_model_release` (
	`sha256` text PRIMARY KEY NOT NULL,
	`model_id` text NOT NULL,
	`revision` text NOT NULL,
	`bytes` integer NOT NULL,
	`source_url` text NOT NULL,
	`license` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ai_runtime_release` (
	`sha256` text PRIMARY KEY NOT NULL,
	`engine` text NOT NULL,
	`platform` text NOT NULL,
	`backend` text NOT NULL,
	`minimum_os_version` text NOT NULL,
	`protocol_version` integer NOT NULL
);
