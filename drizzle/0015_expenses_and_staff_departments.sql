CREATE TYPE "public"."expense_type" AS ENUM('farm_supplies', 'fuel', 'carriage', 'repairs', 'asset', 'service', 'dues', 'security_fees', 'pr', 'gifts', 'salary', 'loan', 'other');--> statement-breakpoint
CREATE TYPE "public"."staff_department" AS ENUM('sales', 'poultry', 'crops', 'accounts');--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "expenses_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"expense_date" date NOT NULL,
	"expense_type" "expense_type" NOT NULL,
	"recipient" text,
	"staff_id" integer,
	"description" text,
	"quantity" numeric(10, 3) NOT NULL,
	"rate_kobo" bigint NOT NULL,
	"total_kobo" bigint NOT NULL,
	"voided_at" timestamp with time zone,
	"voided_by_id" text,
	"void_reason" text,
	"idempotency_key" uuid NOT NULL,
	"created_by_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "expenses_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "expenses_is_described" CHECK ("expenses"."recipient" is not null or "expenses"."description" is not null),
	CONSTRAINT "expenses_staff_only_on_loans" CHECK ("expenses"."staff_id" is null or "expenses"."expense_type" = 'loan'),
	CONSTRAINT "expenses_quantity_positive" CHECK ("expenses"."quantity" > 0),
	CONSTRAINT "expenses_total_positive" CHECK ("expenses"."total_kobo" > 0),
	CONSTRAINT "expenses_total_matches" CHECK ("expenses"."total_kobo" = round("expenses"."quantity" * "expenses"."rate_kobo")),
	CONSTRAINT "expenses_void_complete" CHECK (("expenses"."voided_at" is null) = ("expenses"."void_reason" is null) and ("expenses"."voided_at" is null) = ("expenses"."voided_by_id" is null))
);
--> statement-breakpoint
ALTER TABLE "staff_records" ADD COLUMN "department" "staff_department";--> statement-breakpoint
ALTER TABLE "staff_records" ADD COLUMN "loan_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_staff_id_staff_records_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff_records"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_voided_by_id_user_id_fk" FOREIGN KEY ("voided_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "expenses_expense_date_idx" ON "expenses" USING btree ("expense_date");--> statement-breakpoint
ALTER TABLE "staff_records" ADD CONSTRAINT "staff_records_loan_non_negative" CHECK ("staff_records"."loan_kobo" >= 0);--> statement-breakpoint
INSERT INTO "package_types" ("name") VALUES ('kg'), ('box'), ('litre') ON CONFLICT ("name") DO NOTHING;