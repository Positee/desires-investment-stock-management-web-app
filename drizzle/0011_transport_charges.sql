ALTER TABLE "sales" DROP CONSTRAINT "sales_total_matches";--> statement-breakpoint
ALTER TABLE "purchases" ADD COLUMN "transport_rate_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "purchases" ADD COLUMN "transport_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sales" ADD COLUMN "transport_rate_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sales" ADD COLUMN "transport_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_transport_matches_rate" CHECK ("purchases"."transport_rate_kobo" >= 0 and "purchases"."transport_kobo" >= "purchases"."transport_rate_kobo" and ("purchases"."transport_rate_kobo" = 0) = ("purchases"."transport_kobo" = 0));--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_transport_below_total" CHECK ("purchases"."transport_kobo" < "purchases"."total_kobo");--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_transport_matches_rate" CHECK ("sales"."transport_rate_kobo" >= 0 and "sales"."transport_kobo" >= "sales"."transport_rate_kobo" and ("sales"."transport_rate_kobo" = 0) = ("sales"."transport_kobo" = 0));--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_total_matches" CHECK ("sales"."total_kobo" = "sales"."subtotal_kobo" - "sales"."discount_kobo" + "sales"."transport_kobo");