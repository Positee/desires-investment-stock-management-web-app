PRAGMA defer_foreign_keys = ON;
--> statement-breakpoint
CREATE TABLE `purchases__new` (
	`id` integer PRIMARY KEY NOT NULL,
	`supplier_id` integer NOT NULL,
	`purchase_date` text NOT NULL,
	`total_kobo` integer NOT NULL,
	`amount_paid_kobo` integer NOT NULL,
	`amount_due_kobo` integer NOT NULL,
	`supplier_credit_kobo` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'completed' NOT NULL,
	`idempotency_key` text NOT NULL,
	`created_by_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT `purchases_total_positive` CHECK (`total_kobo` > 0),
	CONSTRAINT `purchases_amount_paid_non_negative` CHECK (`amount_paid_kobo` >= 0),
	CONSTRAINT `purchases_amount_due_matches` CHECK (`amount_due_kobo` = max(`total_kobo` - `amount_paid_kobo`, 0)),
	CONSTRAINT `purchases_supplier_credit_matches` CHECK (`supplier_credit_kobo` = max(`amount_paid_kobo` - `total_kobo`, 0)),
	CONSTRAINT `purchases_status_valid` CHECK (`status` IN ('completed', 'voided'))
);
--> statement-breakpoint
INSERT INTO `purchases__new` (`id`, `supplier_id`, `purchase_date`, `total_kobo`, `amount_paid_kobo`, `amount_due_kobo`, `supplier_credit_kobo`, `status`, `idempotency_key`, `created_by_id`, `created_at`, `updated_at`)
SELECT `id`, `supplier_id`, `purchase_date`, `total_kobo`, `amount_paid_kobo`, max(`total_kobo` - `amount_paid_kobo`, 0), max(`amount_paid_kobo` - `total_kobo`, 0), `status`, `idempotency_key`, `created_by_id`, `created_at`, `updated_at` FROM `purchases`;
--> statement-breakpoint
DROP TABLE `purchases`;
--> statement-breakpoint
ALTER TABLE `purchases__new` RENAME TO `purchases`;
--> statement-breakpoint
CREATE UNIQUE INDEX `purchases_idempotency_key_unique` ON `purchases` (`idempotency_key`);
--> statement-breakpoint
CREATE INDEX `purchases_supplier_id_idx` ON `purchases` (`supplier_id`);
--> statement-breakpoint
CREATE INDEX `purchases_purchase_date_idx` ON `purchases` (`purchase_date`);
