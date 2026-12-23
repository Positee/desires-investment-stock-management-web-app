CREATE TABLE `staff_records` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`phone1` text NOT NULL,
	`phone2` text,
	`address` text NOT NULL,
	`qualification` text,
	`date_of_birth` text,
	`guarantor_name` text,
	`guarantor_phone` text,
	`salary_kobo` integer NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `staff_records_name_idx` ON `staff_records` (`name`);
