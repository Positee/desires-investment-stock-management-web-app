CREATE TYPE "public"."customer_type" AS ENUM('priority', 'regular', 'occasional');--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "customer_type" "customer_type" DEFAULT 'regular' NOT NULL;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "credit_limit_kobo" bigint;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_credit_limit_non_negative" CHECK ("customers"."credit_limit_kobo" >= 0);