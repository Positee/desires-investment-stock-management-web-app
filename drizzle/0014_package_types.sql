CREATE TABLE "package_types" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "package_types_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"created_by_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "package_types_name_unique" UNIQUE("name"),
	CONSTRAINT "package_types_name_lowercase" CHECK ("package_types"."name" = lower("package_types"."name") and "package_types"."name" <> '')
);
--> statement-breakpoint
INSERT INTO "package_types" ("name") VALUES ('bag'), ('item'), ('bottle'), ('carton'), ('pack'), ('crate');--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "package_type" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "package_types" ADD CONSTRAINT "package_types_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_package_type_package_types_name_fk" FOREIGN KEY ("package_type") REFERENCES "public"."package_types"("name") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
DROP TYPE "public"."package_type";