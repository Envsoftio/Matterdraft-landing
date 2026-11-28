CREATE TABLE `ai_catalog_publication` (
	`id` text PRIMARY KEY NOT NULL,
	`trust_version` integer NOT NULL,
	`sequence` integer NOT NULL,
	`state` text NOT NULL,
	`policy` text NOT NULL,
	`digest` text NOT NULL,
	`worker_sha256` text NOT NULL,
	`bundle` text NOT NULL,
	`created_by` text NOT NULL,
	`approved_by` text,
	`published_by` text,
	`created_at` integer NOT NULL,
	`published_at` integer,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`approved_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`published_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ai_catalog_version_idx` ON `ai_catalog_publication` (`trust_version`,`sequence`);