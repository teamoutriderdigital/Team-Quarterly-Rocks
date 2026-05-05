ALTER TABLE `rocks` ADD `tags` varchar(500);--> statement-breakpoint
ALTER TABLE `rocks` ADD `rockType` enum('individual','company') DEFAULT 'individual' NOT NULL;