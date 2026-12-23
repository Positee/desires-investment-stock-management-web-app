ALTER TABLE `products` ADD `feed_code` text;
--> statement-breakpoint
CREATE UNIQUE INDEX `products_feed_code_lower_unique` ON `products` (lower(`feed_code`));
