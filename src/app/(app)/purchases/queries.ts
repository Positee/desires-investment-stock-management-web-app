import "server-only";
import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { purchaseItems, purchases, suppliers, user } from "@/db/schema";

export const PURCHASES_PAGE_SIZE = 20;

export async function getPurchasesPage(page: number) {
  const [rows, [{ totalPurchases }]] = await Promise.all([
    db
      .select({
        id: purchases.id,
        purchaseDate: purchases.purchaseDate,
        supplierName: suppliers.name,
        totalKobo: purchases.totalKobo,
        amountPaidKobo: purchases.amountPaidKobo,
        amountDueKobo: purchases.amountDueKobo,
        recordedBy: user.name,
        itemCount: count(purchaseItems.id),
      })
      .from(purchases)
      .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
      .innerJoin(user, eq(purchases.createdById, user.id))
      .leftJoin(purchaseItems, eq(purchaseItems.purchaseId, purchases.id))
      .groupBy(purchases.id, suppliers.name, user.name)
      .orderBy(desc(purchases.purchaseDate), desc(purchases.id))
      .limit(PURCHASES_PAGE_SIZE)
      .offset((page - 1) * PURCHASES_PAGE_SIZE),
    db.select({ totalPurchases: count() }).from(purchases),
  ]);

  return { rows, totalPurchases };
}
