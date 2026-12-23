PRAGMA defer_foreign_keys = ON;
--> statement-breakpoint
CREATE TABLE `sales__new` (
	`id` integer PRIMARY KEY NOT NULL,
	`customer_id` integer NOT NULL,
	`sale_date` text NOT NULL,
	`subtotal_kobo` integer NOT NULL,
	`discount_basis_points` integer DEFAULT 0 NOT NULL,
	`discount_kobo` integer NOT NULL,
	`total_kobo` integer NOT NULL,
	`amount_paid_kobo` integer NOT NULL,
	`amount_due_kobo` integer NOT NULL,
	`customer_credit_kobo` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'completed' NOT NULL,
	`idempotency_key` text NOT NULL,
	`created_by_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT `sales_discount_basis_points_range` CHECK (`discount_basis_points` between 0 and 10000),
	CONSTRAINT `sales_subtotal_non_negative` CHECK (`subtotal_kobo` >= 0),
	CONSTRAINT `sales_discount_within_subtotal` CHECK (`discount_kobo` >= 0 and `discount_kobo` <= `subtotal_kobo`),
	CONSTRAINT `sales_total_matches` CHECK (`total_kobo` = `subtotal_kobo` - `discount_kobo`),
	CONSTRAINT `sales_amount_paid_non_negative` CHECK (`amount_paid_kobo` >= 0),
	CONSTRAINT `sales_amount_due_matches` CHECK (`amount_due_kobo` = max(`total_kobo` - `amount_paid_kobo`, 0)),
	CONSTRAINT `sales_customer_credit_matches` CHECK (`customer_credit_kobo` = max(`amount_paid_kobo` - `total_kobo`, 0)),
	CONSTRAINT `sales_status_valid` CHECK (`status` IN ('completed', 'voided'))
);
--> statement-breakpoint
INSERT INTO `sales__new` (`id`, `customer_id`, `sale_date`, `subtotal_kobo`, `discount_basis_points`, `discount_kobo`, `total_kobo`, `amount_paid_kobo`, `amount_due_kobo`, `customer_credit_kobo`, `status`, `idempotency_key`, `created_by_id`, `created_at`, `updated_at`)
SELECT `id`, `customer_id`, `sale_date`, `subtotal_kobo`, `discount_basis_points`, `discount_kobo`, `total_kobo`, `amount_paid_kobo`, max(`total_kobo` - `amount_paid_kobo`, 0), max(`amount_paid_kobo` - `total_kobo`, 0), `status`, `idempotency_key`, `created_by_id`, `created_at`, `updated_at` FROM `sales`;
--> statement-breakpoint
DROP TABLE `sales`;
--> statement-breakpoint
ALTER TABLE `sales__new` RENAME TO `sales`;
--> statement-breakpoint
CREATE UNIQUE INDEX `sales_idempotency_key_unique` ON `sales` (`idempotency_key`);
--> statement-breakpoint
CREATE INDEX `sales_customer_id_idx` ON `sales` (`customer_id`);
--> statement-breakpoint
CREATE INDEX `sales_sale_date_idx` ON `sales` (`sale_date`);
