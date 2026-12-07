import "server-only";
import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customers, saleItems, sales, user } from "@/db/schema";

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
