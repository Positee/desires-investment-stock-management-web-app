CREATE TABLE `company_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`company_name` text NOT NULL,
	`tagline` text,
	`address` text,
	`phone` text,
	`email` text,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
INSERT INTO `company_settings` (`id`, `company_name`, `tagline`, `address`, `phone`, `email`)
VALUES (1, 'CF FEED NIGERIA LIMITED', 'Feed for a better future', 'Km 65, Lagos-Ibadan Express Way, Ogere, Ogun State, Nigeria', '08123469402, 09042461825', 'cffeednigeria@gmail.com');
