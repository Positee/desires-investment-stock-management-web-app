import { z } from "zod";
import { CUSTOMER_TYPE_LABELS, CUSTOMER_TYPES, type CustomerType } from "./customers";
import { formatIsoDate } from "./dates";
import { expenseTypeLabel, formatExpenseQuantity, formatExpenseReference } from "./expenses";
import { formatBasisPoints, formatKobo } from "./money";
import { formatPackageType, formatProductCode } from "./products";
import { formatPurchaseReference } from "./purchases";
import { formatSaleNumber } from "./sales";
import { formatStaffCode, staffDepartmentLabel } from "./staff";

export const AUDIT_ACTIONS = {
  accountCreated: "account.created",
  accountDisabled: "account.disabled",
  accountEnabled: "account.enabled",
  categoryCreated: "category.created",
  companyUpdated: "company.updated",
  customerArchived: "customer.archived",
  customerBalanceWrittenOff: "customer.balance_written_off",
  customerCreated: "customer.created",
  customerRestored: "customer.restored",
  customerUpdated: "customer.updated",
  expenseCreated: "expense.created",
  expenseDeleted: "expense.deleted",
  packageTypeCreated: "package_type.created",
  productArchived: "product.archived",
  productCreated: "product.created",
  productRestored: "product.restored",
  productStockEdited: "product.stock_edited",
  productUpdated: "product.updated",
  purchaseCreated: "purchase.created",
  purchaseCreditCleared: "purchase.credit_cleared",
  purchasePaymentRecorded: "purchase.payment_recorded",
  saleCreated: "sale.created",
  saleCreditCleared: "sale.credit_cleared",
  salePaymentRecorded: "sale.payment_recorded",
  staffCreated: "staff.created",
  staffUpdated: "staff.updated",
  supplierArchived: "supplier.archived",
  supplierCreated: "supplier.created",
  supplierRestored: "supplier.restored",
  supplierUpdated: "supplier.updated",
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

export const AUDIT_ENTITY_TYPES = [
  "sale",
  "purchase",
  "product",
  "customer",
  "supplier",
  "category",
  "package_type",
  "staff",
  "expense",
  "account",
  "company",
] as const;

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];

export const AUDIT_ENTITY_LABELS: Record<AuditEntityType, string> = {
  sale: "Sales",
  purchase: "Purchases",
  product: "Products",
  customer: "Customers",
  supplier: "Suppliers",
  category: "Categories",
  package_type: "Package types",
  staff: "Staff records",
  expense: "Expenses",
  account: "User accounts",
  company: "Settings",
};

export type AuditNames = {
  products: Map<number, string>;
  customers: Map<number, string>;
  suppliers: Map<number, string>;
  categories: Map<number, string>;
};

export type AuditReferences = {
  productIds: Set<number>;
  customerIds: Set<number>;
  supplierIds: Set<number>;
  categoryIds: Set<number>;
};

export type AuditEntryView = {
  activity: string;
  record: { label: string; href?: string };
  summary: string;
  details: { label: string; value: string }[];
  lines: string[];
};

type StoredAuditEntry = {
  action: string;
  entityId: string;
  changes: unknown;
};

const kobo = z.number().int();
const id = z.number().int();
const changeOf = <Value extends z.ZodType>(value: Value) => z.object({ from: value, to: value });

const stockLine = z.object({
  productId: id,
  quantity: z.number().int(),
  stockBefore: z.number().int(),
  stockAfter: z.number().int(),
});

const saleChanges = z.object({
  customerId: id,
  saleDate: z.string(),
  subtotalKobo: kobo,
  discountBasisPoints: z.number().int(),
  discountKobo: kobo,
  transportRateKobo: kobo.optional(),
  transportKobo: kobo.optional(),
  totalKobo: kobo,
  amountPaidKobo: kobo,
  amountDueKobo: kobo,
  creditKobo: kobo.optional(),
  items: z.array(stockLine.extend({ unitPriceKobo: kobo })),
});

const purchaseChanges = z.object({
  supplierId: id,
  purchaseDate: z.string(),
  transportRateKobo: kobo.optional(),
  transportKobo: kobo.optional(),
  totalKobo: kobo,
  amountPaidKobo: kobo,
  amountDueKobo: kobo,
  creditKobo: kobo.optional(),
  items: z.array(stockLine.extend({ unitPriceKobo: kobo.optional() })),
});

const paymentChanges = z.object({
  amountKobo: kobo,
  amountPaidKobo: changeOf(kobo),
  amountDueKobo: changeOf(kobo),
  creditKobo: changeOf(kobo),
});

const creditClearedChanges = z.object({ amountKobo: kobo, reason: z.string() });

const balanceWrittenOffChanges = z.object({
  amountKobo: kobo,
  reason: z.string(),
  sales: z.array(z.object({ saleId: id, amountKobo: kobo })),
});

const productCreatedChanges = z.object({
  name: z.string(),
  feedCode: z.string().nullish(),
  packageType: z.string(),
  purchasePriceKobo: kobo,
  salesPriceKobo: kobo,
  description: z.string().nullish(),
  categoryId: id.nullish(),
  hasPicture: z.boolean().optional(),
});

const productUpdatedChanges = z
  .object({
    name: changeOf(z.string()),
    feedCode: changeOf(z.string().nullable()),
    description: changeOf(z.string().nullable()),
    categoryId: changeOf(id.nullable()),
    packageType: changeOf(z.string()),
    purchasePriceKobo: changeOf(kobo),
    salesPriceKobo: changeOf(kobo),
    picture: z.enum(["replaced", "removed"]),
  })
  .partial();

const productStockChanges = z.object({ stockQuantity: changeOf(z.number().int()), reason: z.string() });

const contactChanges = z.object({
  name: z.string(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
});

const customerCreatedChanges = contactChanges.extend({
  additionalPhones: z.array(z.string()).optional(),
  email: z.string().nullish(),
  customerType: z.enum(CUSTOMER_TYPES).optional(),
  creditLimitKobo: kobo.nullish(),
  notes: z.string().nullish(),
});

const customerUpdatedChanges = z
  .object({
    name: changeOf(z.string()),
    phone: changeOf(z.string().nullable()),
    additionalPhones: changeOf(z.array(z.string())),
    email: changeOf(z.string().nullable()),
    customerType: changeOf(z.enum(CUSTOMER_TYPES)),
    address: changeOf(z.string().nullable()),
    notes: changeOf(z.string().nullable()),
    creditLimitKobo: changeOf(kobo.nullable()),
  })
  .partial();

const supplierContact = z.object({
  name: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
});

const supplierCreatedChanges = contactChanges.extend({
  description: z.string().nullish(),
  email: z.string().nullish(),
  notes: z.string().nullish(),
  contacts: z.array(supplierContact).optional(),
  productIds: z.array(id).optional(),
  hasLogo: z.boolean().optional(),
});

const supplierUpdatedChanges = z
  .object({
    name: changeOf(z.string()),
    description: changeOf(z.string().nullable()),
    phone: changeOf(z.string().nullable()),
    email: changeOf(z.string().nullable()),
    address: changeOf(z.string().nullable()),
    notes: changeOf(z.string().nullable()),
    contacts: changeOf(z.array(supplierContact)),
    productIds: changeOf(z.array(id)),
    logo: z.enum(["replaced", "removed"]),
  })
  .partial();

const categoryChanges = z.object({ name: z.string() });

const packageTypeChanges = z.object({ name: z.string() });

const staffDetails = {
  name: z.string(),
  phone: z.string(),
  secondPhone: z.string().nullable(),
  address: z.string(),
  qualification: z.string().nullable(),
  dateOfBirth: z.string().nullable(),
  guarantorName: z.string().nullable(),
  guarantorAddress: z.string().nullable(),
  guarantorPhone: z.string().nullable(),
  salaryKobo: kobo,
  department: z.string().nullish(),
  loanKobo: kobo.optional(),
};

const expenseChanges = z.object({
  expenseDate: z.string(),
  recipient: z.string(),
  expenseType: z.string(),
  description: z.string().nullish(),
  quantity: z.number(),
  rateKobo: kobo,
  totalKobo: kobo,
});

const staffCreatedChanges = z.object(staffDetails);

const staffUpdatedChanges = z
  .object({
    name: changeOf(staffDetails.name),
    phone: changeOf(staffDetails.phone),
    secondPhone: changeOf(staffDetails.secondPhone),
    address: changeOf(staffDetails.address),
    qualification: changeOf(staffDetails.qualification),
    dateOfBirth: changeOf(staffDetails.dateOfBirth),
    guarantorName: changeOf(staffDetails.guarantorName),
    guarantorAddress: changeOf(staffDetails.guarantorAddress),
    guarantorPhone: changeOf(staffDetails.guarantorPhone),
    salaryKobo: changeOf(staffDetails.salaryKobo),
    department: changeOf(z.string().nullable()),
    loanKobo: changeOf(kobo),
  })
  .partial();

const accountChanges = z.object({ name: z.string(), username: z.string(), staffId: z.number().optional() });

const companyUpdatedChanges = z
  .object({
    companyName: changeOf(z.string()),
    tagline: changeOf(z.string().nullable()),
    address: changeOf(z.string().nullable()),
    phone: changeOf(z.string().nullable()),
    email: changeOf(z.string().nullable()),
    website: changeOf(z.string().nullable()),
    registrationNumber: changeOf(z.string().nullable()),
    vatNumber: changeOf(z.string().nullable()),
    defaultSupplierId: changeOf(id.nullable()),
  })
  .partial();

type AccountAction =
  | typeof AUDIT_ACTIONS.accountCreated
  | typeof AUDIT_ACTIONS.accountDisabled
  | typeof AUDIT_ACTIONS.accountEnabled;

type PaymentAction = typeof AUDIT_ACTIONS.salePaymentRecorded | typeof AUDIT_ACTIONS.purchasePaymentRecorded;
type CreditClearedAction = typeof AUDIT_ACTIONS.saleCreditCleared | typeof AUDIT_ACTIONS.purchaseCreditCleared;
type ArchiveAction =
  | typeof AUDIT_ACTIONS.productArchived
  | typeof AUDIT_ACTIONS.productRestored
  | typeof AUDIT_ACTIONS.customerArchived
  | typeof AUDIT_ACTIONS.customerRestored
  | typeof AUDIT_ACTIONS.supplierArchived
  | typeof AUDIT_ACTIONS.supplierRestored;

type ParsedAuditEntry =
  | { action: typeof AUDIT_ACTIONS.saleCreated; entityId: number; changes: z.infer<typeof saleChanges> }
  | { action: typeof AUDIT_ACTIONS.purchaseCreated; entityId: number; changes: z.infer<typeof purchaseChanges> }
  | { action: typeof AUDIT_ACTIONS.productCreated; entityId: number; changes: z.infer<typeof productCreatedChanges> }
  | { action: typeof AUDIT_ACTIONS.productUpdated; entityId: number; changes: z.infer<typeof productUpdatedChanges> }
  | {
      action: typeof AUDIT_ACTIONS.productStockEdited;
      entityId: number;
      changes: z.infer<typeof productStockChanges>;
    }
  | { action: ArchiveAction; entityId: number }
  | { action: PaymentAction; entityId: number; changes: z.infer<typeof paymentChanges> }
  | { action: CreditClearedAction; entityId: number; changes: z.infer<typeof creditClearedChanges> }
  | {
      action: typeof AUDIT_ACTIONS.customerBalanceWrittenOff;
      entityId: number;
      changes: z.infer<typeof balanceWrittenOffChanges>;
    }
  | { action: typeof AUDIT_ACTIONS.customerCreated; entityId: number; changes: z.infer<typeof customerCreatedChanges> }
  | { action: typeof AUDIT_ACTIONS.customerUpdated; entityId: number; changes: z.infer<typeof customerUpdatedChanges> }
  | { action: typeof AUDIT_ACTIONS.supplierCreated; entityId: number; changes: z.infer<typeof supplierCreatedChanges> }
  | { action: typeof AUDIT_ACTIONS.supplierUpdated; entityId: number; changes: z.infer<typeof supplierUpdatedChanges> }
  | { action: typeof AUDIT_ACTIONS.categoryCreated; entityId: number; changes: z.infer<typeof categoryChanges> }
  | { action: typeof AUDIT_ACTIONS.packageTypeCreated; entityId: number; changes: z.infer<typeof packageTypeChanges> }
  | { action: typeof AUDIT_ACTIONS.staffCreated; entityId: number; changes: z.infer<typeof staffCreatedChanges> }
  | { action: typeof AUDIT_ACTIONS.staffUpdated; entityId: number; changes: z.infer<typeof staffUpdatedChanges> }
  | {
      action: typeof AUDIT_ACTIONS.expenseCreated | typeof AUDIT_ACTIONS.expenseDeleted;
      entityId: number;
      changes: z.infer<typeof expenseChanges>;
    }
  | { action: typeof AUDIT_ACTIONS.companyUpdated; entityId: number; changes: z.infer<typeof companyUpdatedChanges> }
  | { action: AccountAction; entityId: string; changes: z.infer<typeof accountChanges> }
  | { action: "unreadable"; storedAction: string; entityId: string; changes: unknown };

const CHANGE_SCHEMAS = {
  [AUDIT_ACTIONS.saleCreated]: saleChanges,
  [AUDIT_ACTIONS.purchaseCreated]: purchaseChanges,
  [AUDIT_ACTIONS.salePaymentRecorded]: paymentChanges,
  [AUDIT_ACTIONS.purchasePaymentRecorded]: paymentChanges,
  [AUDIT_ACTIONS.saleCreditCleared]: creditClearedChanges,
  [AUDIT_ACTIONS.purchaseCreditCleared]: creditClearedChanges,
  [AUDIT_ACTIONS.customerBalanceWrittenOff]: balanceWrittenOffChanges,
  [AUDIT_ACTIONS.customerArchived]: z.unknown(),
  [AUDIT_ACTIONS.customerRestored]: z.unknown(),
  [AUDIT_ACTIONS.supplierArchived]: z.unknown(),
  [AUDIT_ACTIONS.supplierRestored]: z.unknown(),
  [AUDIT_ACTIONS.productCreated]: productCreatedChanges,
  [AUDIT_ACTIONS.productUpdated]: productUpdatedChanges,
  [AUDIT_ACTIONS.productStockEdited]: productStockChanges,
  [AUDIT_ACTIONS.productArchived]: z.unknown(),
  [AUDIT_ACTIONS.productRestored]: z.unknown(),
  [AUDIT_ACTIONS.customerCreated]: customerCreatedChanges,
  [AUDIT_ACTIONS.customerUpdated]: customerUpdatedChanges,
  [AUDIT_ACTIONS.supplierCreated]: supplierCreatedChanges,
  [AUDIT_ACTIONS.supplierUpdated]: supplierUpdatedChanges,
  [AUDIT_ACTIONS.categoryCreated]: categoryChanges,
  [AUDIT_ACTIONS.packageTypeCreated]: packageTypeChanges,
  [AUDIT_ACTIONS.staffCreated]: staffCreatedChanges,
  [AUDIT_ACTIONS.staffUpdated]: staffUpdatedChanges,
  [AUDIT_ACTIONS.expenseCreated]: expenseChanges,
  [AUDIT_ACTIONS.expenseDeleted]: expenseChanges,
  [AUDIT_ACTIONS.companyUpdated]: companyUpdatedChanges,
  [AUDIT_ACTIONS.accountCreated]: accountChanges,
  [AUDIT_ACTIONS.accountDisabled]: accountChanges,
  [AUDIT_ACTIONS.accountEnabled]: accountChanges,
} satisfies Record<AuditAction, z.ZodType>;

const PRODUCT_FIELD_LABELS = {
  name: "Name",
  feedCode: "Product code",
  description: "Description",
  categoryId: "Category",
  packageType: "Sold per",
  purchasePriceKobo: "Cost price",
  salesPriceKobo: "Selling price",
} as const;

const CUSTOMER_FIELD_LABELS = {
  name: "Name",
  phone: "Phone",
  email: "Email",
  customerType: "Type",
  address: "Address",
  creditLimitKobo: "Credit limit",
  notes: "Notes",
} as const;

const SUPPLIER_FIELD_LABELS = {
  name: "Name",
  description: "What they do",
  phone: "Phone",
  email: "Email",
  address: "Address",
  notes: "Notes",
} as const;

const STAFF_FIELD_LABELS = {
  name: "Name",
  phone: "Phone",
  secondPhone: "Second phone",
  address: "Address",
  qualification: "Qualification",
  dateOfBirth: "Date of birth",
  guarantorName: "Guarantor",
  guarantorAddress: "Guarantor address",
  guarantorPhone: "Guarantor phone",
  department: "Department",
  loanKobo: "Loan",
  salaryKobo: "Salary",
} as const;

const COMPANY_FIELD_LABELS = {
  companyName: "Company name",
  tagline: "Tagline",
  address: "Address",
  phone: "Phone",
  email: "Email",
  website: "Website",
  registrationNumber: "RC number",
  vatNumber: "VAT number",
} as const;

const ACCOUNT_ACTIVITIES: Record<AccountAction, { activity: string; summary: string }> = {
  [AUDIT_ACTIONS.accountCreated]: { activity: "Account created", summary: "Can sign in as staff" },
  [AUDIT_ACTIONS.accountDisabled]: { activity: "Account disabled", summary: "Signed out and can no longer sign in" },
  [AUDIT_ACTIONS.accountEnabled]: { activity: "Account enabled", summary: "Can sign in again" },
};

const NONE = "None";

function isAuditAction(action: string): action is AuditAction {
  return action in CHANGE_SCHEMAS;
}

function isAccountAction(action: AuditAction): action is AccountAction {
  return action in ACCOUNT_ACTIVITIES;
}

export function parseAuditEntry({ action, entityId, changes }: StoredAuditEntry): ParsedAuditEntry {
  const numericId = Number(entityId);
  const unreadable = { action: "unreadable" as const, storedAction: action, entityId, changes };
  if (!isAuditAction(action)) return unreadable;
  if (!isAccountAction(action) && !Number.isSafeInteger(numericId)) return unreadable;

  const parsed = CHANGE_SCHEMAS[action].safeParse(changes);
  if (!parsed.success) return unreadable;
  return { action, entityId: isAccountAction(action) ? entityId : numericId, changes: parsed.data } as ParsedAuditEntry;
}

export function collectAuditReferences(entries: ParsedAuditEntry[]): AuditReferences {
  const references: AuditReferences = {
    productIds: new Set(),
    customerIds: new Set(),
    supplierIds: new Set(),
    categoryIds: new Set(),
  };

  for (const entry of entries) {
    switch (entry.action) {
      case AUDIT_ACTIONS.saleCreated:
        references.customerIds.add(entry.changes.customerId);
        entry.changes.items.forEach((item) => references.productIds.add(item.productId));
        break;
      case AUDIT_ACTIONS.purchaseCreated:
        references.supplierIds.add(entry.changes.supplierId);
        entry.changes.items.forEach((item) => references.productIds.add(item.productId));
        break;
      case AUDIT_ACTIONS.productCreated:
        references.productIds.add(entry.entityId);
        if (entry.changes.categoryId) references.categoryIds.add(entry.changes.categoryId);
        break;
      case AUDIT_ACTIONS.productUpdated:
        references.productIds.add(entry.entityId);
        if (entry.changes.categoryId?.from) references.categoryIds.add(entry.changes.categoryId.from);
        if (entry.changes.categoryId?.to) references.categoryIds.add(entry.changes.categoryId.to);
        break;
      case AUDIT_ACTIONS.productStockEdited:
      case AUDIT_ACTIONS.productArchived:
      case AUDIT_ACTIONS.productRestored:
        references.productIds.add(entry.entityId);
        break;
      case AUDIT_ACTIONS.customerUpdated:
      case AUDIT_ACTIONS.customerArchived:
      case AUDIT_ACTIONS.customerRestored:
      case AUDIT_ACTIONS.customerBalanceWrittenOff:
        references.customerIds.add(entry.entityId);
        break;
      case AUDIT_ACTIONS.supplierArchived:
      case AUDIT_ACTIONS.supplierRestored:
        references.supplierIds.add(entry.entityId);
        break;
      case AUDIT_ACTIONS.companyUpdated:
        if (entry.changes.defaultSupplierId?.from) references.supplierIds.add(entry.changes.defaultSupplierId.from);
        if (entry.changes.defaultSupplierId?.to) references.supplierIds.add(entry.changes.defaultSupplierId.to);
        break;
      case AUDIT_ACTIONS.supplierCreated:
        references.supplierIds.add(entry.entityId);
        entry.changes.productIds?.forEach((productId) => references.productIds.add(productId));
        break;
      case AUDIT_ACTIONS.supplierUpdated:
        references.supplierIds.add(entry.entityId);
        entry.changes.productIds?.from.forEach((productId) => references.productIds.add(productId));
        entry.changes.productIds?.to.forEach((productId) => references.productIds.add(productId));
        break;
    }
  }

  return references;
}

function plural(count: number, word: string) {
  return `${count.toLocaleString("en-NG")} ${word}${count === 1 ? "" : "s"}`;
}

function listInSentence(items: string[]) {
  return items.length === 1 ? items[0] : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

function describeBalance({ amountDueKobo, creditKobo = 0 }: { amountDueKobo: number; creditKobo?: number }) {
  if (creditKobo > 0) return `Overpaid by ${formatKobo(creditKobo)}`;
  return amountDueKobo > 0 ? `${formatKobo(amountDueKobo)} on credit` : "Paid in full";
}

function creditDetails(creditKobo = 0) {
  return creditKobo > 0 ? [{ label: "Overpaid", value: formatKobo(creditKobo) }] : [];
}

function describeKoboChange({ from, to }: { from: number; to: number }) {
  return `${formatKobo(from)} → ${formatKobo(to)}`;
}

function archiveView(record: AuditEntryView["record"], noun: string, isArchived: boolean, usedIn: string) {
  return {
    activity: `${noun} ${isArchived ? "archived" : "restored"}`,
    record,
    summary: isArchived ? `Hidden from new ${usedIn}` : `Back in new ${usedIn}`,
    details: [],
    lines: [],
  };
}

function productLink(productId: number, names: AuditNames) {
  return {
    label: names.products.get(productId) ?? formatProductCode(productId),
    href: `/products/${productId}`,
  };
}

function stockLines(
  items: z.infer<typeof stockLine>[],
  names: AuditNames,
  unitPrice?: (index: number) => number | undefined,
) {
  return items.map((item, index) => {
    const product = productLink(item.productId, names).label;
    const priceKobo = unitPrice?.(index);
    const price = priceKobo === undefined ? "" : ` at ${formatKobo(priceKobo)}`;
    return `${product} × ${item.quantity.toLocaleString("en-NG")}${price}. Stock ${item.stockBefore.toLocaleString("en-NG")} → ${item.stockAfter.toLocaleString("en-NG")}`;
  });
}

function categoryName(categoryId: number | null | undefined, names: AuditNames) {
  if (!categoryId) return NONE;
  return names.categories.get(categoryId) ?? `Category ${categoryId}`;
}

type FieldChange = { from: string | number | null; to: string | number | null };

function describeFieldChanges<Field extends string>(
  changes: Partial<Record<Field, FieldChange>>,
  labels: Record<Field, string>,
  format: (field: Field, value: string | number | null) => string,
) {
  return (Object.keys(labels) as Field[]).flatMap((field) => {
    const change = changes[field];
    return change
      ? [{ label: labels[field], value: `${format(field, change.from)} → ${format(field, change.to)}` }]
      : [];
  });
}

function editView(activity: string, record: AuditEntryView["record"], details: AuditEntryView["details"]) {
  const [onlyChange] = details;
  return {
    activity,
    record,
    summary:
      details.length === 1
        ? `${onlyChange.label}: ${onlyChange.value}`
        : `Changed ${listInSentence(details.map((detail) => detail.label.toLowerCase()))}`,
    details: details.length === 1 ? [] : details,
    lines: [],
  };
}

function formatCustomerField(field: keyof typeof CUSTOMER_FIELD_LABELS, value: string | number | null) {
  if (field === "creditLimitKobo") return value === null ? "No limit" : formatKobo(Number(value));
  if (value === null || value === "") return NONE;
  if (field === "customerType") return CUSTOMER_TYPE_LABELS[value as CustomerType];
  return String(value);
}

function customerLink(customerId: number, names: AuditNames, fallbackName?: string) {
  return {
    label: names.customers.get(customerId) ?? fallbackName ?? `Customer ${customerId}`,
    href: `/customers/${customerId}`,
  };
}

function supplierLink(supplierId: number, names: AuditNames, fallbackName?: string) {
  return {
    label: names.suppliers.get(supplierId) ?? fallbackName ?? `Supplier ${supplierId}`,
    href: `/suppliers/${supplierId}`,
  };
}

function formatContact(contact: z.infer<typeof supplierContact>) {
  return [contact.name, contact.phone, contact.email].filter(Boolean).join(" · ");
}

function formatList(items: string[] = []) {
  return items.length === 0 ? NONE : items.join(", ");
}

function formatContactList(contacts: z.infer<typeof supplierContact>[]) {
  return contacts.length === 0 ? NONE : contacts.map(formatContact).join("; ");
}

function describeProductListChange({ from, to }: { from: number[]; to: number[] }, names: AuditNames) {
  const productName = (productId: number) => productLink(productId, names).label;
  const added = to.filter((productId) => !from.includes(productId)).map(productName);
  const removed = from.filter((productId) => !to.includes(productId)).map(productName);
  return [
    added.length > 0 ? `Added ${listInSentence(added)}` : null,
    removed.length > 0 ? `Removed ${listInSentence(removed)}` : null,
  ]
    .filter(Boolean)
    .join(". ");
}

function formatSupplierField(_field: keyof typeof SUPPLIER_FIELD_LABELS, value: string | number | null) {
  return value === null || value === "" ? NONE : String(value);
}

function formatStaffField(field: keyof typeof STAFF_FIELD_LABELS, value: string | number | null | undefined) {
  if (value === undefined || value === null || value === "") return NONE;
  if (field === "department") return staffDepartmentLabel(String(value));
  if (field === "salaryKobo" || field === "loanKobo") return formatKobo(Number(value));
  if (field === "dateOfBirth") return formatIsoDate(String(value));
  return String(value);
}

function formatCompanyField(_field: keyof typeof COMPANY_FIELD_LABELS, value: string | number | null) {
  return value === null || value === "" ? NONE : String(value);
}

function formatProductField(
  field: keyof typeof PRODUCT_FIELD_LABELS,
  value: string | number | null,
  names: AuditNames,
) {
  if (value === null || value === "") return NONE;
  if (field === "categoryId") return categoryName(Number(value), names);
  if (field === "packageType") return formatPackageType(String(value));
  if (field === "purchasePriceKobo" || field === "salesPriceKobo") return formatKobo(Number(value));
  return String(value);
}

function transportDetails({ transportKobo, transportRateKobo }: { transportKobo?: number; transportRateKobo?: number }) {
  return transportKobo && transportRateKobo
    ? [{ label: "Transport", value: `${formatKobo(transportKobo)} (${formatKobo(transportRateKobo)} per item)` }]
    : [];
}

export function describeAuditEntry(entry: ParsedAuditEntry, names: AuditNames): AuditEntryView {
  switch (entry.action) {
    case AUDIT_ACTIONS.saleCreated: {
      const { changes } = entry;
      const customer = names.customers.get(changes.customerId) ?? `Customer ${changes.customerId}`;
      return {
        activity: "Sale recorded",
        record: { label: formatSaleNumber(entry.entityId) },
        summary: `${customer} · ${plural(changes.items.length, "product")} · ${formatKobo(changes.totalKobo)} · ${describeBalance(changes)}`,
        details: [
          { label: "Sale date", value: formatIsoDate(changes.saleDate) },
          { label: "Customer", value: customer },
          { label: "Subtotal", value: formatKobo(changes.subtotalKobo) },
          {
            label: "Discount",
            value: changes.discountKobo
              ? `${formatBasisPoints(changes.discountBasisPoints)} (${formatKobo(changes.discountKobo)})`
              : NONE,
          },
          ...transportDetails(changes),
          { label: "Total", value: formatKobo(changes.totalKobo) },
          { label: "Amount paid", value: formatKobo(changes.amountPaidKobo) },
          { label: "Amount due", value: formatKobo(changes.amountDueKobo) },
          ...creditDetails(changes.creditKobo),
        ],
        lines: stockLines(changes.items, names, (index) => changes.items[index].unitPriceKobo),
      };
    }

    case AUDIT_ACTIONS.purchaseCreated: {
      const { changes } = entry;
      const supplier = names.suppliers.get(changes.supplierId) ?? `Supplier ${changes.supplierId}`;
      return {
        activity: "Purchase recorded",
        record: { label: formatPurchaseReference(entry.entityId) },
        summary: `${supplier} · ${plural(changes.items.length, "product")} · ${formatKobo(changes.totalKobo)} · ${describeBalance(changes)}`,
        details: [
          { label: "Date received", value: formatIsoDate(changes.purchaseDate) },
          { label: "Supplier", value: supplier },
          ...transportDetails(changes),
          { label: "Total", value: formatKobo(changes.totalKobo) },
          { label: "Amount paid", value: formatKobo(changes.amountPaidKobo) },
          { label: "Amount due", value: formatKobo(changes.amountDueKobo) },
          ...creditDetails(changes.creditKobo),
        ],
        lines: stockLines(changes.items, names, (index) => changes.items[index].unitPriceKobo),
      };
    }

    case AUDIT_ACTIONS.salePaymentRecorded:
    case AUDIT_ACTIONS.purchasePaymentRecorded: {
      const { changes } = entry;
      const isSale = entry.action === AUDIT_ACTIONS.salePaymentRecorded;
      return {
        activity: isSale ? "Customer payment recorded" : "Supplier payment recorded",
        record: { label: isSale ? formatSaleNumber(entry.entityId) : formatPurchaseReference(entry.entityId) },
        summary: `${formatKobo(changes.amountKobo)} ${isSale ? "received" : "paid"} · ${describeBalance({ amountDueKobo: changes.amountDueKobo.to, creditKobo: changes.creditKobo.to })}`,
        details: [
          { label: "Payment", value: formatKobo(changes.amountKobo) },
          { label: "Total paid", value: describeKoboChange(changes.amountPaidKobo) },
          { label: "Amount due", value: describeKoboChange(changes.amountDueKobo) },
          ...creditDetails(changes.creditKobo.to),
        ],
        lines: [],
      };
    }

    case AUDIT_ACTIONS.saleCreditCleared:
    case AUDIT_ACTIONS.purchaseCreditCleared: {
      const { changes } = entry;
      const isSale = entry.action === AUDIT_ACTIONS.saleCreditCleared;
      return {
        activity: isSale ? "Customer credit cleared" : "Supplier credit cleared",
        record: { label: isSale ? formatSaleNumber(entry.entityId) : formatPurchaseReference(entry.entityId) },
        summary: `${formatKobo(changes.amountKobo)} · ${changes.reason}`,
        details: [],
        lines: [],
      };
    }

    case AUDIT_ACTIONS.customerBalanceWrittenOff: {
      const { changes } = entry;
      return {
        activity: "Customer balance written off",
        record: customerLink(entry.entityId, names),
        summary: `${formatKobo(changes.amountKobo)} · ${changes.reason}`,
        details: [],
        lines: changes.sales.map((sale) => `${formatSaleNumber(sale.saleId)}: ${formatKobo(sale.amountKobo)}`),
      };
    }

    case AUDIT_ACTIONS.customerArchived:
    case AUDIT_ACTIONS.customerRestored:
      return archiveView(
        customerLink(entry.entityId, names),
        "Customer",
        entry.action === AUDIT_ACTIONS.customerArchived,
        "sales",
      );

    case AUDIT_ACTIONS.supplierArchived:
    case AUDIT_ACTIONS.supplierRestored:
      return archiveView(
        supplierLink(entry.entityId, names),
        "Supplier",
        entry.action === AUDIT_ACTIONS.supplierArchived,
        "purchases",
      );

    case AUDIT_ACTIONS.productCreated: {
      const { changes } = entry;
      return {
        activity: "Product added",
        record: productLink(entry.entityId, names),
        summary: `${formatPackageType(changes.packageType)} · cost ${formatKobo(changes.purchasePriceKobo)} · selling ${formatKobo(changes.salesPriceKobo)}`,
        details: [
          { label: "Name", value: changes.name },
          { label: "Product code", value: changes.feedCode ?? NONE },
          { label: "Category", value: categoryName(changes.categoryId, names) },
          { label: "Sold per", value: formatPackageType(changes.packageType) },
          { label: "Cost price", value: formatKobo(changes.purchasePriceKobo) },
          { label: "Selling price", value: formatKobo(changes.salesPriceKobo) },
          { label: "Description", value: changes.description || NONE },
          { label: "Picture", value: changes.hasPicture ? "Added" : NONE },
        ],
        lines: [],
      };
    }

    case AUDIT_ACTIONS.productUpdated: {
      const { picture, ...fieldChanges } = entry.changes;
      const details = describeFieldChanges(fieldChanges, PRODUCT_FIELD_LABELS, (field, value) =>
        formatProductField(field, value, names),
      );
      if (picture) details.push({ label: "Picture", value: picture === "replaced" ? "Replaced" : "Removed" });
      return editView("Product edited", productLink(entry.entityId, names), details);
    }

    case AUDIT_ACTIONS.customerUpdated: {
      const { additionalPhones, ...fieldChanges } = entry.changes;
      const details = describeFieldChanges(fieldChanges, CUSTOMER_FIELD_LABELS, formatCustomerField);
      if (additionalPhones) {
        details.push({
          label: "Other phone numbers",
          value: `${formatList(additionalPhones.from)} → ${formatList(additionalPhones.to)}`,
        });
      }
      return editView("Customer edited", customerLink(entry.entityId, names), details);
    }

    case AUDIT_ACTIONS.productStockEdited: {
      const { stockQuantity, reason } = entry.changes;
      return {
        activity: "Stock edited",
        record: productLink(entry.entityId, names),
        summary: `Stock: ${stockQuantity.from.toLocaleString("en-NG")} → ${stockQuantity.to.toLocaleString("en-NG")}`,
        details: [{ label: "Reason", value: reason }],
        lines: [],
      };
    }

    case AUDIT_ACTIONS.productArchived:
    case AUDIT_ACTIONS.productRestored:
      return archiveView(
        productLink(entry.entityId, names),
        "Product",
        entry.action === AUDIT_ACTIONS.productArchived,
        "sales and purchases",
      );

    case AUDIT_ACTIONS.customerCreated: {
      const { changes } = entry;
      const customerType = changes.customerType ? CUSTOMER_TYPE_LABELS[changes.customerType] : null;
      return {
        activity: "Customer added",
        record: customerLink(entry.entityId, names, changes.name),
        summary: [customerType, changes.phone ?? "No phone number"].filter(Boolean).join(" · "),
        details: [
          { label: "Name", value: changes.name },
          { label: "Phone", value: changes.phone ?? NONE },
          { label: "Other phone numbers", value: formatList(changes.additionalPhones) },
          { label: "Email", value: changes.email ?? NONE },
          { label: "Type", value: customerType ?? NONE },
          { label: "Address", value: changes.address ?? NONE },
          {
            label: "Credit limit",
            value: changes.creditLimitKobo == null ? "No limit" : formatKobo(changes.creditLimitKobo),
          },
          { label: "Notes", value: changes.notes ?? NONE },
        ],
        lines: [],
      };
    }

    case AUDIT_ACTIONS.supplierCreated: {
      const { changes } = entry;
      const contacts = changes.contacts ?? [];
      const productIds = changes.productIds ?? [];
      return {
        activity: "Supplier added",
        record: supplierLink(entry.entityId, names, changes.name),
        summary: [changes.description, changes.phone ?? "No phone number"].filter(Boolean).join(" · "),
        details: [
          { label: "Name", value: changes.name },
          { label: "What they do", value: changes.description ?? NONE },
          { label: "Phone", value: changes.phone ?? NONE },
          { label: "Email", value: changes.email ?? NONE },
          { label: "Address", value: changes.address ?? NONE },
          { label: "Notes", value: changes.notes ?? NONE },
          { label: "Logo", value: changes.hasLogo ? "Added" : NONE },
        ],
        lines: [
          ...contacts.map((contact) => `Contact: ${formatContact(contact)}`),
          ...productIds.map((productId) => `Offers: ${productLink(productId, names).label}`),
        ],
      };
    }

    case AUDIT_ACTIONS.supplierUpdated: {
      const { contacts, productIds, logo, ...fieldChanges } = entry.changes;
      const details = describeFieldChanges(fieldChanges, SUPPLIER_FIELD_LABELS, formatSupplierField);
      if (contacts) {
        details.push({
          label: "Contacts",
          value: `${formatContactList(contacts.from)} → ${formatContactList(contacts.to)}`,
        });
      }
      if (productIds) {
        details.push({ label: "Products offered", value: describeProductListChange(productIds, names) });
      }
      if (logo) details.push({ label: "Logo", value: logo === "replaced" ? "Replaced" : "Removed" });
      return editView("Supplier edited", supplierLink(entry.entityId, names), details);
    }

    case AUDIT_ACTIONS.categoryCreated:
      return {
        activity: "Category added",
        record: { label: entry.changes.name },
        summary: "New product category",
        details: [],
        lines: [],
      };

    case AUDIT_ACTIONS.packageTypeCreated:
      return {
        activity: "Package type added",
        record: { label: formatPackageType(entry.changes.name) },
        summary: "New way to sell products",
        details: [],
        lines: [],
      };

    case AUDIT_ACTIONS.staffCreated: {
      const { changes } = entry;
      return {
        activity: "Staff record added",
        record: { label: changes.name, href: `/staff/${entry.entityId}/edit` },
        summary: `${formatStaffCode(entry.entityId)} · salary ${formatKobo(changes.salaryKobo)}`,
        details: (Object.keys(STAFF_FIELD_LABELS) as (keyof typeof STAFF_FIELD_LABELS)[]).map((field) => ({
          label: STAFF_FIELD_LABELS[field],
          value: formatStaffField(field, changes[field]),
        })),
        lines: [],
      };
    }

    case AUDIT_ACTIONS.staffUpdated:
      return editView(
        "Staff record edited",
        { label: formatStaffCode(entry.entityId), href: `/staff/${entry.entityId}/edit` },
        describeFieldChanges(entry.changes, STAFF_FIELD_LABELS, formatStaffField),
      );

    case AUDIT_ACTIONS.expenseCreated:
    case AUDIT_ACTIONS.expenseDeleted: {
      const { changes } = entry;
      return {
        activity: entry.action === AUDIT_ACTIONS.expenseCreated ? "Expense recorded" : "Expense deleted",
        record: { label: formatExpenseReference(entry.entityId), href: "/expenses" },
        summary: `${changes.recipient} · ${expenseTypeLabel(changes.expenseType)} · ${formatKobo(changes.totalKobo)}`,
        details: [
          { label: "Date", value: formatIsoDate(changes.expenseDate) },
          { label: "Recipient", value: changes.recipient },
          { label: "Type", value: expenseTypeLabel(changes.expenseType) },
          { label: "Description", value: changes.description || NONE },
          { label: "Quantity", value: formatExpenseQuantity(changes.quantity) },
          { label: "Rate", value: formatKobo(changes.rateKobo) },
          { label: "Total", value: formatKobo(changes.totalKobo) },
        ],
        lines: [],
      };
    }

    case AUDIT_ACTIONS.companyUpdated: {
      const { defaultSupplierId, ...fieldChanges } = entry.changes;
      const details = describeFieldChanges(fieldChanges, COMPANY_FIELD_LABELS, formatCompanyField);
      if (defaultSupplierId) {
        const supplierName = (supplierId: number | null) =>
          supplierId === null ? NONE : supplierLink(supplierId, names).label;
        details.push({
          label: "Default supplier",
          value: `${supplierName(defaultSupplierId.from)} → ${supplierName(defaultSupplierId.to)}`,
        });
      }
      return editView("Settings edited", { label: "Settings", href: "/settings/company" }, details);
    }

    case AUDIT_ACTIONS.accountCreated:
    case AUDIT_ACTIONS.accountDisabled:
    case AUDIT_ACTIONS.accountEnabled:
      return {
        activity: ACCOUNT_ACTIVITIES[entry.action].activity,
        record: { label: `${entry.changes.name} (${entry.changes.username})`, href: "/staff/accounts" },
        summary: [
          entry.changes.staffId && formatStaffCode(entry.changes.staffId),
          ACCOUNT_ACTIVITIES[entry.action].summary,
        ]
          .filter(Boolean)
          .join(" · "),
        details: [],
        lines: [],
      };

    case "unreadable":
      return {
        activity: entry.storedAction,
        record: { label: entry.entityId },
        summary: "Recorded in a format this page can't show yet. The raw details are below.",
        details: [{ label: "Raw details", value: JSON.stringify(entry.changes) }],
        lines: [],
      };
  }
}
