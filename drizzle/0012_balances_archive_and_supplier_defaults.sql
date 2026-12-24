CREATE TYPE "public"."balance_entry_kind" AS ENUM('payment', 'write_off', 'credit_cleared');--> statement-breakpoint
CREATE TABLE "purchase_balance_entries" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "purchase_balance_entries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"purchase_id" integer NOT NULL,
	"kind" "balance_entry_kind" NOT NULL,
	"amount_kobo" bigint NOT NULL,
	"reason" text,
	"idempotency_key" uuid,
	"created_by_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "purchase_balance_entries_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "purchase_balance_entries_kind_allowed" CHECK ("purchase_balance_entries"."kind" <> 'write_off'),
	CONSTRAINT "purchase_balance_entries_amount_positive" CHECK ("purchase_balance_entries"."amount_kobo" > 0),
	CONSTRAINT "purchase_balance_entries_payment_has_key" CHECK (("purchase_balance_entries"."kind" = 'payment') = ("purchase_balance_entries"."idempotency_key" is not null)),
	CONSTRAINT "purchase_balance_entries_reason_given" CHECK (("purchase_balance_entries"."kind" = 'payment') = ("purchase_balance_entries"."reason" is null))
);
--> statement-breakpoint
CREATE TABLE "sale_balance_entries" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sale_balance_entries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"sale_id" integer NOT NULL,
	"kind" "balance_entry_kind" NOT NULL,
	"amount_kobo" bigint NOT NULL,
	"reason" text,
	"idempotency_key" uuid,
	"created_by_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sale_balance_entries_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "sale_balance_entries_amount_positive" CHECK ("sale_balance_entries"."amount_kobo" > 0),
	CONSTRAINT "sale_balance_entries_payment_has_key" CHECK (("sale_balance_entries"."kind" = 'payment') = ("sale_balance_entries"."idempotency_key" is not null)),
	CONSTRAINT "sale_balance_entries_reason_given" CHECK (("sale_balance_entries"."kind" = 'payment') = ("sale_balance_entries"."reason" is null))
);
--> statement-breakpoint
CREATE TABLE "supplier_logos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "supplier_logos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"supplier_id" integer NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "supplier_logos_supplier_id_unique" UNIQUE("supplier_id"),
	CONSTRAINT "supplier_logos_data_size" CHECK (octet_length("supplier_logos"."data") between 1 and 500000)
);
--> statement-breakpoint
ALTER TABLE "purchases" DROP CONSTRAINT "purchases_amount_paid_within_total";--> statement-breakpoint
ALTER TABLE "purchases" DROP CONSTRAINT "purchases_amount_due_matches";--> statement-breakpoint
ALTER TABLE "sales" DROP CONSTRAINT "sales_amount_paid_within_total";--> statement-breakpoint
ALTER TABLE "sales" DROP CONSTRAINT "sales_amount_due_matches";--> statement-breakpoint
ALTER TABLE "company_settings" ADD COLUMN "default_supplier_id" integer;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "additional_phones" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "purchases" ADD COLUMN "credit_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "purchases" ADD COLUMN "credit_cleared_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sales" ADD COLUMN "written_off_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sales" ADD COLUMN "credit_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sales" ADD COLUMN "credit_cleared_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "purchase_balance_entries" ADD CONSTRAINT "purchase_balance_entries_purchase_id_purchases_id_fk" FOREIGN KEY ("purchase_id") REFERENCES "public"."purchases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_balance_entries" ADD CONSTRAINT "purchase_balance_entries_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_balance_entries" ADD CONSTRAINT "sale_balance_entries_sale_id_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_balance_entries" ADD CONSTRAINT "sale_balance_entries_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_logos" ADD CONSTRAINT "supplier_logos_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "purchase_balance_entries_purchase_id_idx" ON "purchase_balance_entries" USING btree ("purchase_id");--> statement-breakpoint
CREATE INDEX "sale_balance_entries_sale_id_idx" ON "sale_balance_entries" USING btree ("sale_id");--> statement-breakpoint
ALTER TABLE "company_settings" ADD CONSTRAINT "company_settings_default_supplier_id_suppliers_id_fk" FOREIGN KEY ("default_supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_balance_matches" CHECK ("purchases"."amount_due_kobo" - "purchases"."credit_kobo" - "purchases"."credit_cleared_kobo" = "purchases"."total_kobo" - "purchases"."amount_paid_kobo");--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_balance_non_negative" CHECK ("purchases"."amount_paid_kobo" >= 0 and "purchases"."amount_due_kobo" >= 0 and "purchases"."credit_kobo" >= 0 and "purchases"."credit_cleared_kobo" >= 0);--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_due_or_credit" CHECK ("purchases"."amount_due_kobo" = 0 or "purchases"."credit_kobo" + "purchases"."credit_cleared_kobo" = 0);--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_balance_matches" CHECK ("sales"."amount_due_kobo" - "sales"."credit_kobo" - "sales"."credit_cleared_kobo" = "sales"."total_kobo" - "sales"."amount_paid_kobo" - "sales"."written_off_kobo");--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_balance_non_negative" CHECK ("sales"."amount_paid_kobo" >= 0 and "sales"."amount_due_kobo" >= 0 and "sales"."written_off_kobo" >= 0 and "sales"."credit_kobo" >= 0 and "sales"."credit_cleared_kobo" >= 0);--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_due_or_credit" CHECK ("sales"."amount_due_kobo" = 0 or "sales"."credit_kobo" + "sales"."credit_cleared_kobo" = 0);