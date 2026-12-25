import "server-only";
import { and, asc, between, count, eq, isNull, sql, sum } from "drizzle-orm";
import { db } from "@/db";
import { customers, products, purchaseItems, purchases, saleItems, sales, suppliers } from "@/db/schema";
import { summariseProfit, type ReportRange } from "@/lib/reports";

type BalanceRow = {
  transportKobo: number;
  totalKobo: number;
  amountPaidKobo: number;
  amountDueKobo: number;
  writtenOffKobo?: number;
  creditKobo: number;
  creditClearedKobo: number;
};

function itemsList(items: typeof saleItems | typeof purchaseItems) {
  return sql<string>`string_agg(${products.name} || ' × ' || ${items.quantity}, ', ' order by ${items.id})`;
}

function summariseBalances(rows: BalanceRow[]) {
  const summary = {
    transportKobo: 0,
    totalKobo: 0,
    amountPaidKobo: 0,
    amountDueKobo: 0,
    writtenOffKobo: 0,
    creditKobo: 0,
    creditClearedKobo: 0,
  };
  for (const row of rows) {
    summary.transportKobo += row.transportKobo;
    summary.totalKobo += row.totalKobo;
    summary.amountPaidKobo += row.amountPaidKobo;
    summary.amountDueKobo += row.amountDueKobo;
    summary.writtenOffKobo += row.writtenOffKobo ?? 0;
    summary.creditKobo += row.creditKobo;
    summary.creditClearedKobo += row.creditClearedKobo;
  }
  return summary;
}

export async function getSalesReport({ from, to }: ReportRange) {
  const rows = await db
    .select({
      id: sales.id,
      saleDate: sales.saleDate,
      customerName: customers.name,
      createdAt: sales.createdAt,
      itemCount: count(saleItems.id),
      itemsList: itemsList(saleItems),
      transportKobo: sales.transportKobo,
      totalKobo: sales.totalKobo,
      amountPaidKobo: sales.amountPaidKobo,
      amountDueKobo: sales.amountDueKobo,
      writtenOffKobo: sales.writtenOffKobo,
      creditKobo: sales.creditKobo,
      creditClearedKobo: sales.creditClearedKobo,
    })
    .from(sales)
    .innerJoin(customers, eq(sales.customerId, customers.id))
    .innerJoin(saleItems, eq(saleItems.saleId, sales.id))
    .innerJoin(products, eq(saleItems.productId, products.id))
    .where(and(eq(sales.status, "completed"), between(sales.saleDate, from, to)))
    .groupBy(sales.id, customers.name)
    .orderBy(asc(sales.saleDate), asc(sales.id));
  return { rows, summary: summariseBalances(rows) };
}

export async function getPurchasesReport({ from, to }: ReportRange) {
  const rows = await db
    .select({
      id: purchases.id,
      purchaseDate: purchases.purchaseDate,
      supplierName: suppliers.name,
      createdAt: purchases.createdAt,
      itemCount: count(purchaseItems.id),
      itemsList: itemsList(purchaseItems),
      transportKobo: purchases.transportKobo,
      totalKobo: purchases.totalKobo,
      amountPaidKobo: purchases.amountPaidKobo,
      amountDueKobo: purchases.amountDueKobo,
      creditKobo: purchases.creditKobo,
      creditClearedKobo: purchases.creditClearedKobo,
    })
    .from(purchases)
    .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
    .innerJoin(purchaseItems, eq(purchaseItems.purchaseId, purchases.id))
    .innerJoin(products, eq(purchaseItems.productId, products.id))
    .where(and(eq(purchases.status, "completed"), between(purchases.purchaseDate, from, to)))
    .groupBy(purchases.id, suppliers.name)
    .orderBy(asc(purchases.purchaseDate), asc(purchases.id));
  return { rows, summary: summariseBalances(rows) };
}

export async function getStockReport() {
  const activeProducts = await db
    .select({
      id: products.id,
      name: products.name,
      feedCode: products.feedCode,
      packageType: products.packageType,
      stockQuantity: products.stockQuantity,
      purchasePriceKobo: products.purchasePriceKobo,
      salesPriceKobo: products.salesPriceKobo,
    })
    .from(products)
    .where(isNull(products.archivedAt))
    .orderBy(asc(products.name));

  const summary = { quantity: 0, costValueKobo: 0, salesValueKobo: 0 };
  const rows = activeProducts.map((product) => {
    const costValueKobo = product.stockQuantity * product.purchasePriceKobo;
    const salesValueKobo = product.stockQuantity * product.salesPriceKobo;
    summary.quantity += product.stockQuantity;
    summary.costValueKobo += costValueKobo;
    summary.salesValueKobo += salesValueKobo;
    return { ...product, costValueKobo, salesValueKobo };
  });
  return { rows, summary };
}

export async function getProfitabilityReport({ from, to }: ReportRange) {
  const inRange = and(eq(sales.status, "completed"), between(sales.saleDate, from, to));
  const [lines, [{ discountKobo, transportKobo }]] = await Promise.all([
    db
      .select({
        id: products.id,
        name: products.name,
        feedCode: products.feedCode,
        packageType: products.packageType,
        quantity: sql`sum(${saleItems.quantity})`.mapWith(Number),
        salesKobo: sql`sum(${saleItems.lineTotalKobo})`.mapWith(Number),
        costKobo: sql`sum(${saleItems.quantity} * ${saleItems.unitCostKobo})`.mapWith(Number),
      })
      .from(saleItems)
      .innerJoin(sales, eq(saleItems.saleId, sales.id))
      .innerJoin(products, eq(saleItems.productId, products.id))
      .where(inRange)
      .groupBy(products.id)
      .orderBy(asc(products.name)),
    db
      .select({
        discountKobo: sum(sales.discountKobo).mapWith(Number),
        transportKobo: sum(sales.transportKobo).mapWith(Number),
      })
      .from(sales)
      .where(inRange),
  ]);

  return {
    rows: lines.map((line) => ({ ...line, profitKobo: line.salesKobo - line.costKobo })),
    summary: { ...summariseProfit(lines, discountKobo ?? 0), transportKobo: transportKobo ?? 0 },
  };
}
