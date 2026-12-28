import "server-only";
import { and, asc, between, count, desc, eq, exists, ilike, inArray, isNotNull, isNull, max, or, sql, sum } from "drizzle-orm";
import { db } from "@/db";
import {
  customers,
  productPictures,
  products,
  purchaseItems,
  purchases,
  saleItems,
  sales,
  supplierContacts,
  supplierLogos,
  supplierProducts,
  suppliers,
  user,
} from "@/db/schema";
import { toPhoneSearch } from "@/lib/phone";
import type { ReportRange } from "@/lib/reports";

export const SUPPLIERS_PAGE_SIZE = 20;
const RECENT_PURCHASES_LIMIT = 20;
const BOUGHT_PRODUCTS_LIMIT = 50;

type SuppliersPageFilters = {
  search: string;
  isArchived: boolean;
  page: number;
};

const supplierPurchases = db
  .select({
    supplierId: purchases.supplierId,
    totalSuppliedKobo: sum(purchases.totalKobo).mapWith(Number).as("total_supplied_kobo"),
    amountPaidKobo: sum(purchases.amountPaidKobo).mapWith(Number).as("amount_paid_kobo"),
    outstandingKobo: sum(purchases.amountDueKobo).mapWith(Number).as("outstanding_kobo"),
    creditKobo: sum(purchases.creditKobo).mapWith(Number).as("credit_kobo"),
    purchaseCount: count().as("purchase_count"),
    lastPurchaseDate: max(purchases.purchaseDate).as("last_purchase_date"),
  })
  .from(purchases)
  .where(eq(purchases.status, "completed"))
  .groupBy(purchases.supplierId)
  .as("supplier_purchases");

const contactCounts = db
  .select({ supplierId: supplierContacts.supplierId, contactCount: count().as("contact_count") })
  .from(supplierContacts)
  .groupBy(supplierContacts.supplierId)
  .as("contact_counts");

const productCounts = db
  .select({ supplierId: supplierProducts.supplierId, productCount: count().as("product_count") })
  .from(supplierProducts)
  .groupBy(supplierProducts.supplierId)
  .as("product_counts");

function withoutMissingTotals<
  Row extends {
    totalSuppliedKobo: number | null;
    amountPaidKobo: number | null;
    outstandingKobo: number | null;
    creditKobo: number | null;
    purchaseCount: number | null;
  },
>(row: Row) {
  return {
    ...row,
    totalSuppliedKobo: row.totalSuppliedKobo ?? 0,
    amountPaidKobo: row.amountPaidKobo ?? 0,
    outstandingKobo: row.outstandingKobo ?? 0,
    creditKobo: row.creditKobo ?? 0,
    purchaseCount: row.purchaseCount ?? 0,
  };
}

export function getSupplierOptions() {
  return db
    .select({ id: suppliers.id, name: suppliers.name, phone: suppliers.phone })
    .from(suppliers)
    .where(isNull(suppliers.archivedAt))
    .orderBy(asc(suppliers.name));
}

function searchCondition(search: string) {
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const phone = toPhoneSearch(search);
  const phonePattern = phone ? `%${phone}%` : null;
  return or(
    ilike(suppliers.name, pattern),
    ilike(suppliers.description, pattern),
    ilike(suppliers.email, pattern),
    phonePattern ? ilike(suppliers.phone, phonePattern) : undefined,
    exists(
      db
        .select({ id: supplierContacts.id })
        .from(supplierContacts)
        .where(
          and(
            eq(supplierContacts.supplierId, suppliers.id),
            or(
              ilike(supplierContacts.name, pattern),
              ilike(supplierContacts.email, pattern),
              phonePattern ? ilike(supplierContacts.phone, phonePattern) : undefined,
            ),
          ),
        ),
    ),
  );
}

export async function getSuppliersPage({ search, isArchived, page }: SuppliersPageFilters) {
  const where = and(
    isArchived ? isNotNull(suppliers.archivedAt) : isNull(suppliers.archivedAt),
    search ? searchCondition(search) : undefined,
  );

  const [rows, [{ totalSuppliers }]] = await Promise.all([
    db
      .select({
        id: suppliers.id,
        name: suppliers.name,
        description: suppliers.description,
        phone: suppliers.phone,
        email: suppliers.email,
        address: suppliers.address,
        logoUpdatedAt: supplierLogos.updatedAt,
        contactCount: contactCounts.contactCount,
        productCount: productCounts.productCount,
        totalSuppliedKobo: supplierPurchases.totalSuppliedKobo,
        amountPaidKobo: supplierPurchases.amountPaidKobo,
        outstandingKobo: supplierPurchases.outstandingKobo,
        creditKobo: supplierPurchases.creditKobo,
        purchaseCount: supplierPurchases.purchaseCount,
        lastPurchaseDate: supplierPurchases.lastPurchaseDate,
      })
      .from(suppliers)
      .leftJoin(supplierLogos, eq(supplierLogos.supplierId, suppliers.id))
      .leftJoin(supplierPurchases, eq(supplierPurchases.supplierId, suppliers.id))
      .leftJoin(contactCounts, eq(contactCounts.supplierId, suppliers.id))
      .leftJoin(productCounts, eq(productCounts.supplierId, suppliers.id))
      .where(where)
      .orderBy(asc(suppliers.name))
      .limit(SUPPLIERS_PAGE_SIZE)
      .offset((page - 1) * SUPPLIERS_PAGE_SIZE),
    db.select({ totalSuppliers: count() }).from(suppliers).where(where),
  ]);

  return {
    rows: rows.map((row) => ({
      ...withoutMissingTotals(row),
      contactCount: row.contactCount ?? 0,
      productCount: row.productCount ?? 0,
    })),
    totalSuppliers,
  };
}

export async function getSupplier(supplierId: number) {
  const [supplier] = await db
    .select({
      id: suppliers.id,
      name: suppliers.name,
      description: suppliers.description,
      phone: suppliers.phone,
      email: suppliers.email,
      address: suppliers.address,
      notes: suppliers.notes,
      archivedAt: suppliers.archivedAt,
      logoUpdatedAt: supplierLogos.updatedAt,
      createdAt: suppliers.createdAt,
      createdBy: user.name,
      totalSuppliedKobo: supplierPurchases.totalSuppliedKobo,
      amountPaidKobo: supplierPurchases.amountPaidKobo,
      outstandingKobo: supplierPurchases.outstandingKobo,
      creditKobo: supplierPurchases.creditKobo,
      purchaseCount: supplierPurchases.purchaseCount,
      lastPurchaseDate: supplierPurchases.lastPurchaseDate,
    })
    .from(suppliers)
    .innerJoin(user, eq(suppliers.createdById, user.id))
    .leftJoin(supplierLogos, eq(supplierLogos.supplierId, suppliers.id))
    .leftJoin(supplierPurchases, eq(supplierPurchases.supplierId, suppliers.id))
    .where(eq(suppliers.id, supplierId));
  return supplier && withoutMissingTotals(supplier);
}

export function getSupplierContacts(supplierId: number) {
  return db
    .select({
      id: supplierContacts.id,
      name: supplierContacts.name,
      phone: supplierContacts.phone,
      email: supplierContacts.email,
    })
    .from(supplierContacts)
    .where(eq(supplierContacts.supplierId, supplierId))
    .orderBy(asc(supplierContacts.id));
}

export function getSupplierOfferedProducts(supplierId: number) {
  return db
    .select({
      id: products.id,
      name: products.name,
      packageType: products.packageType,
      archivedAt: products.archivedAt,
      pictureUpdatedAt: productPictures.updatedAt,
    })
    .from(supplierProducts)
    .innerJoin(products, eq(supplierProducts.productId, products.id))
    .leftJoin(productPictures, eq(productPictures.productId, products.id))
    .where(eq(supplierProducts.supplierId, supplierId))
    .orderBy(asc(products.name));
}

export function getSupplierBoughtProducts(supplierId: number) {
  return db
    .select({
      id: products.id,
      name: products.name,
      packageType: products.packageType,
      pictureUpdatedAt: productPictures.updatedAt,
      totalQuantity: sum(purchaseItems.quantity).mapWith(Number),
      lastPurchaseDate: max(purchases.purchaseDate),
    })
    .from(purchaseItems)
    .innerJoin(purchases, eq(purchaseItems.purchaseId, purchases.id))
    .innerJoin(products, eq(purchaseItems.productId, products.id))
    .leftJoin(productPictures, eq(productPictures.productId, products.id))
    .where(and(eq(purchases.supplierId, supplierId), eq(purchases.status, "completed")))
    .groupBy(products.id, productPictures.updatedAt)
    .orderBy(desc(max(purchases.purchaseDate)), asc(products.name))
    .limit(BOUGHT_PRODUCTS_LIMIT);
}

export function getRecentSupplierPurchases(supplierId: number) {
  return db
    .select({
      id: purchases.id,
      purchaseDate: purchases.purchaseDate,
      totalKobo: purchases.totalKobo,
      amountPaidKobo: purchases.amountPaidKobo,
      amountDueKobo: purchases.amountDueKobo,
      creditKobo: purchases.creditKobo,
      itemCount: count(purchaseItems.id),
    })
    .from(purchases)
    .leftJoin(purchaseItems, eq(purchaseItems.purchaseId, purchases.id))
    .where(and(eq(purchases.supplierId, supplierId), eq(purchases.status, "completed")))
    .groupBy(purchases.id)
    .orderBy(desc(purchases.purchaseDate), desc(purchases.id))
    .limit(RECENT_PURCHASES_LIMIT);
}

export async function getSupplierLogo(supplierId: number) {
  const [logo] = await db
    .select({ data: supplierLogos.data })
    .from(supplierLogos)
    .where(eq(supplierLogos.supplierId, supplierId));
  return logo?.data;
}

export async function getSupplierPurchasesInRange(supplierId: number, { from, to }: ReportRange) {
  const rows = await db
    .select({
      id: purchases.id,
      purchaseDate: purchases.purchaseDate,
      totalKobo: purchases.totalKobo,
      amountPaidKobo: purchases.amountPaidKobo,
      amountDueKobo: purchases.amountDueKobo,
      creditKobo: purchases.creditKobo,
      itemCount: count(purchaseItems.id),
      itemsList: sql<string>`string_agg(${products.name} || ' × ' || ${purchaseItems.quantity}, ', ' order by ${purchaseItems.id})`,
    })
    .from(purchases)
    .leftJoin(purchaseItems, eq(purchaseItems.purchaseId, purchases.id))
    .leftJoin(products, eq(purchaseItems.productId, products.id))
    .where(
      and(
        eq(purchases.supplierId, supplierId),
        eq(purchases.status, "completed"),
        between(purchases.purchaseDate, from, to),
      ),
    )
    .groupBy(purchases.id)
    .orderBy(desc(purchases.purchaseDate), desc(purchases.id));

  const summary = {
    purchaseCount: rows.length,
    totalKobo: 0,
    amountPaidKobo: 0,
    amountDueKobo: 0,
    creditKobo: 0,
  };
  for (const row of rows) {
    summary.totalKobo += row.totalKobo;
    summary.amountPaidKobo += row.amountPaidKobo;
    summary.amountDueKobo += row.amountDueKobo;
    summary.creditKobo += row.creditKobo;
  }
  return { rows, summary };
}

/**
 * Completed sales in the given period for products this supplier either lists or has delivered.
 */
export async function getSupplierProductSalesInRange(supplierId: number, { from, to }: ReportRange) {
  const [offered, bought] = await Promise.all([
    db
      .select({ productId: supplierProducts.productId })
      .from(supplierProducts)
      .where(eq(supplierProducts.supplierId, supplierId)),
    db
      .selectDistinct({ productId: purchaseItems.productId })
      .from(purchaseItems)
      .innerJoin(purchases, eq(purchaseItems.purchaseId, purchases.id))
      .where(and(eq(purchases.supplierId, supplierId), eq(purchases.status, "completed"))),
  ]);
  const productIds = [...new Set([...offered, ...bought].map((row) => row.productId))];
  if (productIds.length === 0) {
    return { rows: [], summary: { saleCount: 0, quantity: 0, revenueKobo: 0 } };
  }

  const rows = await db
    .select({
      id: sales.id,
      saleDate: sales.saleDate,
      customerId: sales.customerId,
      customerName: customers.name,
      quantity: sum(saleItems.quantity).mapWith(Number),
      revenueKobo: sum(saleItems.lineTotalKobo).mapWith(Number),
      itemsList: sql<string>`string_agg(${products.name} || ' × ' || ${saleItems.quantity}, ', ' order by ${saleItems.id})`,
    })
    .from(saleItems)
    .innerJoin(sales, eq(saleItems.saleId, sales.id))
    .innerJoin(customers, eq(sales.customerId, customers.id))
    .innerJoin(products, eq(saleItems.productId, products.id))
    .where(
      and(
        eq(sales.status, "completed"),
        inArray(saleItems.productId, productIds),
        between(sales.saleDate, from, to),
      ),
    )
    .groupBy(sales.id, sales.customerId, customers.name)
    .orderBy(desc(sales.saleDate), desc(sales.id));

  const normalized = rows.map((row) => ({
    ...row,
    quantity: row.quantity ?? 0,
    revenueKobo: row.revenueKobo ?? 0,
  }));
  return {
    rows: normalized,
    summary: {
      saleCount: normalized.length,
      quantity: normalized.reduce((total, row) => total + row.quantity, 0),
      revenueKobo: normalized.reduce((total, row) => total + row.revenueKobo, 0),
    },
  };
}
