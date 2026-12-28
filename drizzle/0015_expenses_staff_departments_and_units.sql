CREATE TYPE "public"."expense_type" AS ENUM('fuel', 'carriage', 'repairs', 'asset', 'service', 'dues', 'security_fees', 'pr', 'gifts', 'salary', 'loan', 'other');--> statement-breakpoint
CREATE TYPE "public"."staff_department" AS ENUM('sales', 'poultry', 'crops', 'accounts');--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "expenses_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"expense_date" date NOT NULL,
	"recipient" text NOT NULL,
	"expense_type" "expense_type" NOT NULL,
	"description" text,
	"quantity" double precision DEFAULT 1 NOT NULL,
	"rate_kobo" bigint NOT NULL,
	"total_kobo" bigint NOT NULL,
	"created_by_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "expenses_quantity_positive" CHECK ("expenses"."quantity" > 0),
	CONSTRAINT "expenses_rate_non_negative" CHECK ("expenses"."rate_kobo" >= 0),
	CONSTRAINT "expenses_total_positive" CHECK ("expenses"."total_kobo" > 0)
);
--> statement-breakpoint
ALTER TABLE "staff_records" ADD COLUMN "department" "staff_department";--> statement-breakpoint
ALTER TABLE "staff_records" ADD COLUMN "loan_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "expenses_expense_date_idx" ON "expenses" USING btree ("expense_date");--> statement-breakpoint
CREATE INDEX "expenses_expense_type_idx" ON "expenses" USING btree ("expense_type");--> statement-breakpoint
CREATE INDEX "staff_records_department_idx" ON "staff_records" USING btree ("department");--> statement-breakpoint
ALTER TABLE "staff_records" ADD CONSTRAINT "staff_records_loan_non_negative" CHECK ("staff_records"."loan_kobo" >= 0);
--> statement-breakpoint
INSERT INTO "package_types" ("name") VALUES ('kg'), ('box'), ('litre') ON CONFLICT ("name") DO NOTHING;
