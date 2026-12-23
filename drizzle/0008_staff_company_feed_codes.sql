CREATE TABLE "company_settings" (
	"id" integer PRIMARY KEY NOT NULL,
	"company_name" text NOT NULL,
	"tagline" text,
	"address" text,
	"phone" text,
	"email" text,
	"website" text,
	"registration_number" text,
	"vat_number" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "company_settings_single_row" CHECK ("company_settings"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "staff_records" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "staff_records_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"second_phone" text,
	"address" text NOT NULL,
	"qualification" text,
	"date_of_birth" date,
	"guarantor_name" text,
	"guarantor_address" text,
	"guarantor_phone" text,
	"salary_kobo" bigint NOT NULL,
	"created_by_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "staff_records_salary_non_negative" CHECK ("staff_records"."salary_kobo" >= 0)
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "feed_code" text;--> statement-breakpoint
ALTER TABLE "staff_records" ADD CONSTRAINT "staff_records_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "products_feed_code_lower_unique" ON "products" USING btree (lower("feed_code"));