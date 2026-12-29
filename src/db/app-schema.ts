import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { BALANCE_ENTRY_KINDS } from "../lib/balances";
import { COMPANY_SETTINGS_ID } from "../lib/company";
import { CUSTOMER_TYPES, DEFAULT_CUSTOMER_TYPE } from "../lib/customers";
import { EXPENSE_QUANTITY_DECIMALS, EXPENSE_TYPES } from "../lib/expenses";
import { MAX_PICTURE_BYTES } from "../lib/products";
import { STAFF_DEPARTMENTS } from "../lib/staff";
import { user } from "./auth-schema";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};

const kobo = (name: string) => bigint(name, { mode: "number" }).notNull();

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

export const customerTypeEnum = pgEnum("customer_type", CUSTOMER_TYPES);
export const saleStatusEnum = pgEnum("sale_status", ["completed", "voided"]);
export const purchaseStatusEnum = pgEnum("purchase_status", ["completed", "voided"]);
export const balanceEntryKindEnum = pgEnum("balance_entry_kind", BALANCE_ENTRY_KINDS);
export const expenseTypeEnum = pgEnum("expense_type", EXPENSE_TYPES);
export const staffDepartmentEnum = pgEnum("staff_department", STAFF_DEPARTMENTS);

export const customers = pgTable(
  "customers",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    phone: text("phone"),
    additionalPhones: text("additional_phones").array().notNull().default(sql`'{}'::text[]`),
    email: text("email"),
    customerType: customerTypeEnum("customer_type").notNull().default(DEFAULT_CUSTOMER_TYPE),
    address: text("address"),
    creditLimitKobo: bigint("credit_limit_kobo", { mode: "number" }),
    notes: text("notes"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    check("customers_credit_limit_non_negative", sql`${table.creditLimitKobo} >= 0`),
  ],
);

export const categories = pgTable(
  "categories",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [uniqueIndex("categories_name_lower_unique").on(sql`lower(${table.name})`)],
);

export const packageTypes = pgTable(
  "package_types",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull().unique(),
    createdById: text("created_by_id").references(() => user.id),
    ...timestamps,
  },
  (table) => [check("package_types_name_lowercase", sql`${table.name} = lower(${table.name}) and ${table.name} <> ''`)],
);

export const products = pgTable(
  "products",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    feedCode: text("feed_code"),
    description: text("description"),
    categoryId: integer("category_id").references(() => categories.id),
    packageType: text("package_type")
      .notNull()
      .references(() => packageTypes.name),
    purchasePriceKobo: kobo("purchase_price_kobo"),
    salesPriceKobo: kobo("sales_price_kobo"),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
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

export const productPictures = pgTable(
  "product_pictures",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id")
      .notNull()
      .unique()
      .references(() => products.id),
    data: bytea("data").notNull(),
    ...timestamps,
  },
  (table) => [
    check(
      "product_pictures_data_size",
      sql`octet_length(${table.data}) between 1 and ${sql.raw(String(MAX_PICTURE_BYTES))}`,
    ),
  ],
);

export const sales = pgTable(
  "sales",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id),
    saleDate: date("sale_date").notNull(),
    subtotalKobo: kobo("subtotal_kobo"),
    discountBasisPoints: integer("discount_basis_points").notNull().default(0),
    discountKobo: kobo("discount_kobo"),
    transportRateKobo: kobo("transport_rate_kobo").default(0),
    transportKobo: kobo("transport_kobo").default(0),
    totalKobo: kobo("total_kobo"),
    amountPaidKobo: kobo("amount_paid_kobo"),
    amountDueKobo: kobo("amount_due_kobo"),
    writtenOffKobo: kobo("written_off_kobo").default(0),
    creditKobo: kobo("credit_kobo").default(0),
    creditClearedKobo: kobo("credit_cleared_kobo").default(0),
    status: saleStatusEnum("status").notNull().default("completed"),
    idempotencyKey: uuid("idempotency_key").notNull().unique(),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    index("sales_customer_id_idx").on(table.customerId),
    index("sales_sale_date_idx").on(table.saleDate),
    check(
      "sales_discount_basis_points_range",
      sql`${table.discountBasisPoints} between 0 and 10000`,
    ),
    check("sales_subtotal_non_negative", sql`${table.subtotalKobo} >= 0`),
    check(
      "sales_discount_within_subtotal",
      sql`${table.discountKobo} >= 0 and ${table.discountKobo} <= ${table.subtotalKobo}`,
    ),
    check(
      "sales_total_matches",
      sql`${table.totalKobo} = ${table.subtotalKobo} - ${table.discountKobo} + ${table.transportKobo}`,
    ),
    check(
      "sales_transport_matches_rate",
      sql`${table.transportRateKobo} >= 0 and ${table.transportKobo} >= ${table.transportRateKobo} and (${table.transportRateKobo} = 0) = (${table.transportKobo} = 0)`,
    ),
    check(
      "sales_balance_matches",
      sql`${table.amountDueKobo} - ${table.creditKobo} - ${table.creditClearedKobo} = ${table.totalKobo} - ${table.amountPaidKobo} - ${table.writtenOffKobo}`,
    ),
    check(
      "sales_balance_non_negative",
      sql`${table.amountPaidKobo} >= 0 and ${table.amountDueKobo} >= 0 and ${table.writtenOffKobo} >= 0 and ${table.creditKobo} >= 0 and ${table.creditClearedKobo} >= 0`,
    ),
    check(
      "sales_due_or_credit",
      sql`${table.amountDueKobo} = 0 or ${table.creditKobo} + ${table.creditClearedKobo} = 0`,
    ),
  ],
);

export const saleItems = pgTable(
  "sale_items",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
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

export const saleBalanceEntries = pgTable(
  "sale_balance_entries",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    saleId: integer("sale_id")
      .notNull()
      .references(() => sales.id),
    kind: balanceEntryKindEnum("kind").notNull(),
    amountKobo: kobo("amount_kobo"),
    reason: text("reason"),
    idempotencyKey: uuid("idempotency_key").unique(),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    index("sale_balance_entries_sale_id_idx").on(table.saleId),
    check("sale_balance_entries_amount_positive", sql`${table.amountKobo} > 0`),
    check(
      "sale_balance_entries_payment_has_key",
      sql`(${table.kind} = 'payment') = (${table.idempotencyKey} is not null)`,
    ),
    check("sale_balance_entries_reason_given", sql`(${table.kind} = 'payment') = (${table.reason} is null)`),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    changes: jsonb("changes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_created_at_idx").on(table.createdAt),
    index("audit_logs_actor_id_created_at_idx").on(table.actorId, table.createdAt),
  ],
);

export const suppliers = pgTable("suppliers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  description: text("description"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  notes: text("notes"),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdById: text("created_by_id")
    .notNull()
    .references(() => user.id),
  ...timestamps,
});

export const supplierLogos = pgTable(
  "supplier_logos",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    supplierId: integer("supplier_id")
      .notNull()
      .unique()
      .references(() => suppliers.id),
    data: bytea("data").notNull(),
    ...timestamps,
  },
  (table) => [
    check(
      "supplier_logos_data_size",
      sql`octet_length(${table.data}) between 1 and ${sql.raw(String(MAX_PICTURE_BYTES))}`,
    ),
  ],
);

export const supplierContacts = pgTable(
  "supplier_contacts",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    supplierId: integer("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    name: text("name").notNull(),
    phone: text("phone"),
    email: text("email"),
    ...timestamps,
  },
  (table) => [index("supplier_contacts_supplier_id_idx").on(table.supplierId)],
);

export const supplierProducts = pgTable(
  "supplier_products",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    supplierId: integer("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    ...timestamps,
  },
  (table) => [
    unique("supplier_products_supplier_id_product_id_unique").on(table.supplierId, table.productId),
    index("supplier_products_product_id_idx").on(table.productId),
  ],
);

export const purchases = pgTable(
  "purchases",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    supplierId: integer("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    purchaseDate: date("purchase_date").notNull(),
    transportRateKobo: kobo("transport_rate_kobo").default(0),
    transportKobo: kobo("transport_kobo").default(0),
    totalKobo: kobo("total_kobo"),
    amountPaidKobo: kobo("amount_paid_kobo"),
    amountDueKobo: kobo("amount_due_kobo"),
    creditKobo: kobo("credit_kobo").default(0),
    creditClearedKobo: kobo("credit_cleared_kobo").default(0),
    status: purchaseStatusEnum("status").notNull().default("completed"),
    idempotencyKey: uuid("idempotency_key").notNull().unique(),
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
      "purchases_transport_matches_rate",
      sql`${table.transportRateKobo} >= 0 and ${table.transportKobo} >= ${table.transportRateKobo} and (${table.transportRateKobo} = 0) = (${table.transportKobo} = 0)`,
    ),
    check("purchases_transport_below_total", sql`${table.transportKobo} < ${table.totalKobo}`),
    check(
      "purchases_balance_matches",
      sql`${table.amountDueKobo} - ${table.creditKobo} - ${table.creditClearedKobo} = ${table.totalKobo} - ${table.amountPaidKobo}`,
    ),
    check(
      "purchases_balance_non_negative",
      sql`${table.amountPaidKobo} >= 0 and ${table.amountDueKobo} >= 0 and ${table.creditKobo} >= 0 and ${table.creditClearedKobo} >= 0`,
    ),
    check(
      "purchases_due_or_credit",
      sql`${table.amountDueKobo} = 0 or ${table.creditKobo} + ${table.creditClearedKobo} = 0`,
    ),
  ],
);

export const purchaseItems = pgTable(
  "purchase_items",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    purchaseId: integer("purchase_id")
      .notNull()
      .references(() => purchases.id),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer("quantity").notNull(),
    unitPriceKobo: bigint("unit_price_kobo", { mode: "number" }),
  },
  (table) => [
    unique("purchase_items_purchase_id_product_id_unique").on(table.purchaseId, table.productId),
    index("purchase_items_product_id_idx").on(table.productId),
    check("purchase_items_quantity_positive", sql`${table.quantity} > 0`),
    check("purchase_items_unit_price_non_negative", sql`${table.unitPriceKobo} >= 0`),
  ],
);

export const purchaseBalanceEntries = pgTable(
  "purchase_balance_entries",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    purchaseId: integer("purchase_id")
      .notNull()
      .references(() => purchases.id),
    kind: balanceEntryKindEnum("kind").notNull(),
    amountKobo: kobo("amount_kobo"),
    reason: text("reason"),
    idempotencyKey: uuid("idempotency_key").unique(),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    index("purchase_balance_entries_purchase_id_idx").on(table.purchaseId),
    check("purchase_balance_entries_kind_allowed", sql`${table.kind} <> 'write_off'`),
    check("purchase_balance_entries_amount_positive", sql`${table.amountKobo} > 0`),
    check(
      "purchase_balance_entries_payment_has_key",
      sql`(${table.kind} = 'payment') = (${table.idempotencyKey} is not null)`,
    ),
    check("purchase_balance_entries_reason_given", sql`(${table.kind} = 'payment') = (${table.reason} is null)`),
  ],
);

export const staffRecords = pgTable(
  "staff_records",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id")
      .unique()
      .references(() => user.id),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    secondPhone: text("second_phone"),
    address: text("address").notNull(),
    qualification: text("qualification"),
    dateOfBirth: date("date_of_birth"),
    guarantorName: text("guarantor_name"),
    guarantorAddress: text("guarantor_address"),
    guarantorPhone: text("guarantor_phone"),
    department: staffDepartmentEnum("department"),
    salaryKobo: kobo("salary_kobo"),
    loanKobo: kobo("loan_kobo").default(0),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    check("staff_records_salary_non_negative", sql`${table.salaryKobo} >= 0`),
    check("staff_records_loan_non_negative", sql`${table.loanKobo} >= 0`),
  ],
);

export const expenses = pgTable(
  "expenses",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    expenseDate: date("expense_date").notNull(),
    expenseType: expenseTypeEnum("expense_type").notNull(),
    recipient: text("recipient"),
    staffId: integer("staff_id").references(() => staffRecords.id),
    description: text("description"),
    quantity: numeric("quantity", { precision: 10, scale: EXPENSE_QUANTITY_DECIMALS, mode: "number" }).notNull(),
    rateKobo: kobo("rate_kobo"),
    totalKobo: kobo("total_kobo"),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    voidedById: text("voided_by_id").references(() => user.id),
    voidReason: text("void_reason"),
    idempotencyKey: uuid("idempotency_key").notNull().unique(),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    ...timestamps,
  },
  (table) => [
    index("expenses_expense_date_idx").on(table.expenseDate),
    check("expenses_is_described", sql`${table.recipient} is not null or ${table.description} is not null`),
    check("expenses_staff_only_on_loans", sql`${table.staffId} is null or ${table.expenseType} = 'loan'`),
    check("expenses_quantity_positive", sql`${table.quantity} > 0`),
    check("expenses_total_positive", sql`${table.totalKobo} > 0`),
    check("expenses_total_matches", sql`${table.totalKobo} = round(${table.quantity} * ${table.rateKobo})`),
    check(
      "expenses_void_complete",
      sql`(${table.voidedAt} is null) = (${table.voidReason} is null) and (${table.voidedAt} is null) = (${table.voidedById} is null)`,
    ),
  ],
);

export const companySettings = pgTable(
  "company_settings",
  {
    id: integer("id").primaryKey(),
    companyName: text("company_name").notNull(),
    tagline: text("tagline"),
    address: text("address"),
    phone: text("phone"),
    email: text("email"),
    website: text("website"),
    registrationNumber: text("registration_number"),
    vatNumber: text("vat_number"),
    defaultSupplierId: integer("default_supplier_id").references(() => suppliers.id),
    ...timestamps,
  },
  (table) => [check("company_settings_single_row", sql`${table.id} = ${sql.raw(String(COMPANY_SETTINGS_ID))}`)],
);

export const tasks = pgTable(
  "tasks",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id),
    text: text("text").notNull(),
    isDone: boolean("is_done").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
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
