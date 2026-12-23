import "server-only";
import { count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, purchaseItems, purchases, suppliers, user } from "@/db/schema";

export const PURCHASES_PAGE_SIZE = 20;

export async function getPurchasesPage(page: number) {
  const [rows, [{ totalPurchases }], [{ totalDueKobo, totalSupplierCreditKobo }]] = await Promise.all([
    db
      .select({
        id: purchases.id,
        purchaseDate: purchases.purchaseDate,
        supplierName: suppliers.name,
        totalKobo: purchases.totalKobo,
        amountPaidKobo: purchases.amountPaidKobo,
        amountDueKobo: purchases.amountDueKobo,
        supplierCreditKobo: purchases.supplierCreditKobo,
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
    db.select({
      totalDueKobo: sql<number>`coalesce(sum(${purchases.amountDueKobo}), 0)`,
      totalSupplierCreditKobo: sql<number>`coalesce(sum(${purchases.supplierCreditKobo}), 0)`,
    }).from(purchases).where(eq(purchases.status, "completed")),
  ]);

  return { rows, totalPurchases, totalDueKobo, totalSupplierCreditKobo };
}

export async function getPurchaseOrder(purchaseId: number) {
  const [purchase, items] = await Promise.all([
    db.select({
      id: purchases.id,
      purchaseDate: purchases.purchaseDate,
      supplierName: suppliers.name,
      supplierPhone: suppliers.phone,
      supplierAddress: suppliers.address,
      totalKobo: purchases.totalKobo,
      amountPaidKobo: purchases.amountPaidKobo,
      amountDueKobo: purchases.amountDueKobo,
      status: purchases.status,
    }).from(purchases).innerJoin(suppliers, eq(purchases.supplierId, suppliers.id)).where(eq(purchases.id, purchaseId)),
    db.select({
      productName: products.name,
      packageType: products.packageType,
      quantity: purchaseItems.quantity,
      unitPriceKobo: products.purchasePriceKobo,
    }).from(purchaseItems).innerJoin(products, eq(purchaseItems.productId, products.id)).where(eq(purchaseItems.purchaseId, purchaseId)),
  ]);
  return purchase[0] ? { ...purchase[0], items } : undefined;
}
