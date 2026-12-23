import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  sqliteTable,
  text,
  unique,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { CUSTOMER_TYPES, DEFAULT_CUSTOMER_TYPE } from "../lib/customers";
import { MAX_PICTURE_BYTES, PACKAGE_TYPES } from "../lib/products";
import { user } from "./auth-schema";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp" }).defaultNow().notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};

const kobo = (name: string) => integer(name).notNull();

const blob = customType<{ data: Buffer }>({
  dataType: () => "blob",
});

export const customers = sqliteTable(
  "customers",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    phone: text("phone"),
    email: text("email"),
    customerType: text("customer_type")
      .notNull()
      .default(DEFAULT_CUSTOMER_TYPE),
    address: text("address"),
    creditLimitKobo: integer("credit_limit_kobo"),
    notes: text("notes"),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    check("customers_credit_limit_non_negative", sql`${table.creditLimitKobo} >= 0`),
  ],
);

export const categories = sqliteTable(
  "categories",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("categories_name_lower_unique").on(sql`lower(${table.name})`),
  ],
);

export const products = sqliteTable(
  "products",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    feedCode: text("feed_code"),
    description: text("description"),
    categoryId: integer("category_id").references(() => categories.id),
    packageType: text("package_type").notNull(),
    purchasePriceKobo: kobo("purchase_price_kobo"),
    salesPriceKobo: kobo("sales_price_kobo"),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    archivedAt: integer("archived_at"),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("products_name_lower_unique").on(sql`lower(${table.name})`),
    uniqueIndex("products_feed_code_lower_unique").on(sql`lower(${table.feedCode})`),
    index("products_category_id_idx").on(table.categoryId),
    check("products_stock_quantity_non_negative", sql`${table.stockQuantity} >= 0`),
    check("products_purchase_price_non_negative", sql`${table.purchasePriceKobo} >= 0`),
    check("products_sales_price_non_negative", sql`${table.salesPriceKobo} >= 0`),
  ],
);

export const productPictures = sqliteTable(
  "product_pictures",
  {
    id: integer("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .unique()
      .references(() => products.id),
    data: blob("data").notNull(),
    ...timestamps,
  },
  (table) => [
    check(
      "product_pictures_data_size",
      sql`length(${table.data}) between 1 and ${sql.raw(String(MAX_PICTURE_BYTES))}`,
    ),
  ],
);

export const sales = sqliteTable(
  "sales",
  {
    id: integer("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id),
    saleDate: text("sale_date").notNull(),
    subtotalKobo: kobo("subtotal_kobo"),
    discountBasisPoints: integer("discount_basis_points").notNull().default(0),
    discountKobo: kobo("discount_kobo"),
    totalKobo: kobo("total_kobo"),
    amountPaidKobo: kobo("amount_paid_kobo"),
    amountDueKobo: kobo("amount_due_kobo"),
    customerCreditKobo: integer("customer_credit_kobo").notNull().default(0),
    status: text("status").notNull().default("completed"),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    index("sales_customer_id_idx").on(table.customerId),
    index("sales_sale_date_idx").on(table.saleDate),
    check("sales_discount_basis_points_range", sql`${table.discountBasisPoints} between 0 and 10000`),
    check("sales_subtotal_non_negative", sql`${table.subtotalKobo} >= 0`),
    check(
      "sales_discount_within_subtotal",
      sql`${table.discountKobo} >= 0 and ${table.discountKobo} <= ${table.subtotalKobo}`,
    ),
    check(
      "sales_total_matches",
      sql`${table.totalKobo} = ${table.subtotalKobo} - ${table.discountKobo}`,
    ),
    check(
      "sales_amount_paid_non_negative",
      sql`${table.amountPaidKobo} >= 0`,
    ),
    check(
      "sales_amount_due_matches",
      sql`${table.amountDueKobo} = max(${table.totalKobo} - ${table.amountPaidKobo}, 0)`,
    ),
    check("sales_customer_credit_matches", sql`${table.customerCreditKobo} = max(${table.amountPaidKobo} - ${table.totalKobo}, 0)`),
    check(
      "sales_status_valid",
      sql`${table.status} IN ('completed', 'voided')`,
    ),
  ],
);

export const saleItems = sqliteTable(
  "sale_items",
  {
    id: integer("id").primaryKey(),
    saleId: integer("sale_id")
      .notNull()
      .references(() => sales.id),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer("quantity").notNull(),
    unitPriceKobo: kobo("unit_price_kobo"),
    unitCostKobo: kobo("unit_cost_kobo"),
    lineTotalKobo: kobo("line_total_kobo"),
  },
  (table) => [
    unique("sale_items_sale_id_product_id_unique").on(table.saleId, table.productId),
    index("sale_items_product_id_idx").on(table.productId),
    check("sale_items_quantity_positive", sql`${table.quantity} > 0`),
    check(
      "sale_items_line_total_matches",
      sql`${table.lineTotalKobo} = ${table.quantity} * ${table.unitPriceKobo}`,
    ),
  ],
);

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: integer("id").primaryKey(),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    changes: text("changes").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_created_at_idx").on(table.createdAt),
    index("audit_logs_actor_id_created_at_idx").on(table.actorId, table.createdAt),
  ],
);

export const suppliers = sqliteTable("suppliers", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  createdById: text("created_by_id")
    .notNull()
    .references(() => user.id),
  ...timestamps,
});

export const companySettings = sqliteTable("company_settings", {
  id: integer("id").primaryKey(),
  companyName: text("company_name").notNull(),
  tagline: text("tagline"),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).defaultNow().$onUpdate(() => new Date()).notNull(),
});

export const staffRecords = sqliteTable(
  "staff_records",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    phone1: text("phone1").notNull(),
    phone2: text("phone2"),
    address: text("address").notNull(),
    qualification: text("qualification"),
    dateOfBirth: text("date_of_birth"),
    guarantorName: text("guarantor_name"),
    guarantorPhone: text("guarantor_phone"),
    salaryKobo: integer("salary_kobo").notNull(),
    ...timestamps,
  },
  (table) => [index("staff_records_name_idx").on(table.name)],
);

export const purchases = sqliteTable(
  "purchases",
  {
    id: integer("id").primaryKey(),
    supplierId: integer("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    purchaseDate: text("purchase_date").notNull(),
    totalKobo: kobo("total_kobo"),
    amountPaidKobo: kobo("amount_paid_kobo"),
    amountDueKobo: kobo("amount_due_kobo"),
    supplierCreditKobo: integer("supplier_credit_kobo").notNull().default(0),
    status: text("status").notNull().default("completed"),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    index("purchases_supplier_id_idx").on(table.supplierId),
    index("purchases_purchase_date_idx").on(table.purchaseDate),
    check("purchases_total_positive", sql`${table.totalKobo} > 0`),
    check(
      "purchases_amount_paid_non_negative",
      sql`${table.amountPaidKobo} >= 0`,
    ),
    check(
      "purchases_amount_due_matches",
      sql`${table.amountDueKobo} = max(${table.totalKobo} - ${table.amountPaidKobo}, 0)`,
    ),
    check("purchases_supplier_credit_matches", sql`${table.supplierCreditKobo} = max(${table.amountPaidKobo} - ${table.totalKobo}, 0)`),
    check(
      "purchases_status_valid",
      sql`${table.status} IN ('completed', 'voided')`,
    ),
  ],
);

export const purchaseItems = sqliteTable(
  "purchase_items",
  {
    id: integer("id").primaryKey(),
    purchaseId: integer("purchase_id")
      .notNull()
      .references(() => purchases.id),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer("quantity").notNull(),
  },
  (table) => [
    unique("purchase_items_purchase_id_product_id_unique").on(
      table.purchaseId,
      table.productId,
    ),
    index("purchase_items_product_id_idx").on(table.productId),
    check("purchase_items_quantity_positive", sql`${table.quantity} > 0`),
  ],
);

export const tasks = sqliteTable(
  "tasks",
  {
    id: integer("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id),
    text: text("text").notNull(),
    isDone: integer("is_done").notNull().default(0),
    completedAt: integer("completed_at"),
    ...timestamps,
  },
  (table) => [index("tasks_user_id_idx").on(table.userId)],
);

export const salesRelations = relations(sales, ({ one, many }) => ({
  customer: one(customers, { fields: [sales.customerId], references: [customers.id] }),
  createdBy: one(user, { fields: [sales.createdById], references: [user.id] }),
  items: many(saleItems),
}));

export const saleItemsRelations = relations(saleItems, ({ one }) => ({
  sale: one(sales, { fields: [saleItems.saleId], references: [sales.id] }),
  product: one(products, { fields: [saleItems.productId], references: [products.id] }),
}));
