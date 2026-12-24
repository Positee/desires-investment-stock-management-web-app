import "server-only";
import { and, asc, count, desc, eq, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { customers, products, saleBalanceEntries, saleItems, sales, user } from "@/db/schema";

export const SALES_PAGE_SIZE = 20;

const sameDaySales = alias(sales, "same_day_sales");

function dailySequence() {
  const earlierSales = db
    .select({ value: count() })
    .from(sameDaySales)
    .where(and(eq(sameDaySales.saleDate, sales.saleDate), lte(sameDaySales.id, sales.id)));
  return sql`(${earlierSales})`.mapWith(Number);
}

export async function getSalesPage(page: number) {
  const [rows, [{ totalSales }]] = await Promise.all([
    db
      .select({
        id: sales.id,
        saleDate: sales.saleDate,
        dailySequence: dailySequence(),
        customerId: sales.customerId,
        customerName: customers.name,
        totalKobo: sales.totalKobo,
        amountPaidKobo: sales.amountPaidKobo,
        amountDueKobo: sales.amountDueKobo,
        creditKobo: sales.creditKobo,
        creditClearedKobo: sales.creditClearedKobo,
        status: sales.status,
        recordedBy: user.name,
        itemCount: count(saleItems.id),
      })
      .from(sales)
      .innerJoin(customers, eq(sales.customerId, customers.id))
      .innerJoin(user, eq(sales.createdById, user.id))
      .leftJoin(saleItems, eq(saleItems.saleId, sales.id))
      .groupBy(sales.id, customers.name, user.name)
      .orderBy(desc(sales.saleDate), desc(sales.id))
      .limit(SALES_PAGE_SIZE)
      .offset((page - 1) * SALES_PAGE_SIZE),
    db.select({ totalSales: count() }).from(sales),
  ]);

  return { rows, totalSales };
}

export async function getSale(saleId: number) {
  const [[sale], items] = await Promise.all([
    db
      .select({
        id: sales.id,
        saleDate: sales.saleDate,
        dailySequence: dailySequence(),
        customerId: sales.customerId,
        customerName: customers.name,
        customerPhone: customers.phone,
        customerAdditionalPhones: customers.additionalPhones,
        customerAddress: customers.address,
        subtotalKobo: sales.subtotalKobo,
        discountBasisPoints: sales.discountBasisPoints,
        discountKobo: sales.discountKobo,
        transportRateKobo: sales.transportRateKobo,
        transportKobo: sales.transportKobo,
        totalKobo: sales.totalKobo,
        amountPaidKobo: sales.amountPaidKobo,
        amountDueKobo: sales.amountDueKobo,
        creditKobo: sales.creditKobo,
        creditClearedKobo: sales.creditClearedKobo,
        writtenOffKobo: sales.writtenOffKobo,
        status: sales.status,
        recordedBy: user.name,
        createdAt: sales.createdAt,
      })
      .from(sales)
      .innerJoin(customers, eq(sales.customerId, customers.id))
      .innerJoin(user, eq(sales.createdById, user.id))
      .where(eq(sales.id, saleId)),
    db
      .select({
        id: saleItems.id,
        productId: saleItems.productId,
        productName: products.name,
        packageType: products.packageType,
        quantity: saleItems.quantity,
        unitPriceKobo: saleItems.unitPriceKobo,
        lineTotalKobo: saleItems.lineTotalKobo,
      })
      .from(saleItems)
      .innerJoin(products, eq(saleItems.productId, products.id))
      .where(eq(saleItems.saleId, saleId))
      .orderBy(asc(saleItems.id)),
  ]);

  return sale ? { ...sale, items } : null;
}

export function getSaleBalanceEntries(saleId: number) {
  return db
    .select({
      id: saleBalanceEntries.id,
      kind: saleBalanceEntries.kind,
      amountKobo: saleBalanceEntries.amountKobo,
      reason: saleBalanceEntries.reason,
      createdAt: saleBalanceEntries.createdAt,
      recordedBy: user.name,
    })
    .from(saleBalanceEntries)
    .innerJoin(user, eq(saleBalanceEntries.createdById, user.id))
    .where(eq(saleBalanceEntries.saleId, saleId))
    .orderBy(asc(saleBalanceEntries.id));
}
