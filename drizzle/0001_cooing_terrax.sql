CREATE TABLE `comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`rockId` int NOT NULL,
	`authorName` varchar(100) NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `milestones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`rockId` int NOT NULL,
	`description` varchar(255) NOT NULL,
	`targetDate` timestamp NOT NULL,
	`status` enum('Not Started','In Progress','Complete','Missed') NOT NULL DEFAULT 'Not Started',
	`achievementNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `milestones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rocks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`owner` enum('Jack','Darko','Daniel') NOT NULL,
	`quarter` enum('Q1 2026','Q2 2026','Q3 2026','Q4 2026') NOT NULL DEFAULT 'Q1 2026',
	`smartObjective` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`deadline` timestamp NOT NULL,
	`status` enum('Not Started','In Progress','At Risk','Completed') NOT NULL DEFAULT 'Not Started',
	`manualProgress` int,
	`notes` text,
	`archived` boolean NOT NULL DEFAULT false,
	`discussedInL10` boolean NOT NULL DEFAULT false,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rocks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subtasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`rockId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`owner` enum('Jack','Darko','Daniel'),
	`dueDate` timestamp,
	`completed` boolean NOT NULL DEFAULT false,
	`notes` text,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `subtasks_id` PRIMARY KEY(`id`)
);
