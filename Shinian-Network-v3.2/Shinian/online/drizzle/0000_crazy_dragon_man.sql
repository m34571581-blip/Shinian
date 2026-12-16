CREATE TABLE `notes` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`data` text NOT NULL,
	`rev` integer NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
