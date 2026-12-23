import "server-only";
import { asc, count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customers, products, saleItems, sales, user } from "@/db/schema";

export const SALES_PAGE_SIZE = 20;

export async function getSalesPage(page: number) {
  const [rows, [{ totalSales }]] = await Promise.all([
    db
      .select({
        id: sales.id,
        saleDate: sales.saleDate,
        customerId: sales.customerId,
        customerName: customers.name,
        totalKobo: sales.totalKobo,
        amountPaidKobo: sales.amountPaidKobo,
        amountDueKobo: sales.amountDueKobo,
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
        customerId: sales.customerId,
        customerName: customers.name,
        customerPhone: customers.phone,
        customerAddress: customers.address,
        subtotalKobo: sales.subtotalKobo,
        discountBasisPoints: sales.discountBasisPoints,
        discountKobo: sales.discountKobo,
        totalKobo: sales.totalKobo,
        amountPaidKobo: sales.amountPaidKobo,
        amountDueKobo: sales.amountDueKobo,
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
