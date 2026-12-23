import "server-only";
import { and, asc, eq, gte, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, products, purchaseItems, purchases, saleItems, sales, suppliers } from "@/db/schema";

function dateFilter(column: typeof sales.saleDate | typeof purchases.purchaseDate, from?: string, to?: string) {
  return and(from ? gte(column, from) : undefined, to ? lte(column, to) : undefined);
}

export async function getSalesReport(from?: string, to?: string) {
  const where = and(eq(sales.status, "completed"), dateFilter(sales.saleDate, from, to));
  const [rows, [summary]] = await Promise.all([
    db.select({ id: sales.id, date: sales.saleDate, customer: customers.name, total: sales.totalKobo,
      paid: sales.amountPaidKobo, due: sales.amountDueKobo, itemCount: sql<number>`count(${saleItems.id})` })
      .from(sales).innerJoin(customers, eq(sales.customerId, customers.id)).leftJoin(saleItems, eq(sales.id, saleItems.saleId))
      .where(where).groupBy(sales.id, customers.name).orderBy(asc(sales.saleDate)),
    db.select({ count: sql<number>`count(*)`, total: sql<number>`coalesce(sum(${sales.totalKobo}), 0)`,
      paid: sql<number>`coalesce(sum(${sales.amountPaidKobo}), 0)`, due: sql<number>`coalesce(sum(${sales.amountDueKobo}), 0)` }).from(sales).where(where),
  ]);
  return { rows, summary };
}

export async function getPurchasesReport(from?: string, to?: string) {
  const where = and(eq(purchases.status, "completed"), dateFilter(purchases.purchaseDate, from, to));
  const [rows, [summary]] = await Promise.all([
    db.select({ id: purchases.id, date: purchases.purchaseDate, supplier: suppliers.name, total: purchases.totalKobo,
      paid: purchases.amountPaidKobo, due: purchases.amountDueKobo, itemCount: sql<number>`count(${purchaseItems.id})` })
      .from(purchases).innerJoin(suppliers, eq(purchases.supplierId, suppliers.id)).leftJoin(purchaseItems, eq(purchases.id, purchaseItems.purchaseId))
      .where(where).groupBy(purchases.id, suppliers.name).orderBy(asc(purchases.purchaseDate)),
    db.select({ count: sql<number>`count(*)`, total: sql<number>`coalesce(sum(${purchases.totalKobo}), 0)`,
      paid: sql<number>`coalesce(sum(${purchases.amountPaidKobo}), 0)`, due: sql<number>`coalesce(sum(${purchases.amountDueKobo}), 0)` }).from(purchases).where(where),
  ]);
  return { rows, summary };
}

export async function getStockReport() {
  const rows = await db.select({ name: products.name, packageType: products.packageType, quantity: products.stockQuantity,
    unitCost: products.purchasePriceKobo, unitPrice: products.salesPriceKobo,
    costValue: sql<number>`${products.stockQuantity} * ${products.purchasePriceKobo}`,
    retailValue: sql<number>`${products.stockQuantity} * ${products.salesPriceKobo}` })
    .from(products).where(isNull(products.archivedAt)).orderBy(asc(products.name));
  return rows;
}

export async function getProfitabilityReport(from?: string, to?: string) {
  const where = and(eq(sales.status, "completed"), dateFilter(sales.saleDate, from, to));
  return db.select({ name: products.name, packageType: products.packageType,
    quantity: sql<number>`coalesce(sum(${saleItems.quantity}), 0)`,
    revenue: sql<number>`coalesce(sum(${saleItems.lineTotalKobo}), 0)`,
    cost: sql<number>`coalesce(sum(${saleItems.quantity} * ${saleItems.unitCostKobo}), 0)`,
    profit: sql<number>`coalesce(sum(${saleItems.lineTotalKobo} - ${saleItems.quantity} * ${saleItems.unitCostKobo}), 0)` })
    .from(saleItems).innerJoin(sales, eq(sales.id, saleItems.saleId)).innerJoin(products, eq(products.id, saleItems.productId))
    .where(where).groupBy(products.id, products.name, products.packageType).orderBy(asc(products.name));
}
