import "server-only";
import { asc, count, desc, eq, sum } from "drizzle-orm";
import { db } from "@/db";
import { products, purchaseBalanceEntries, purchaseItems, purchases, suppliers, user } from "@/db/schema";

export const PURCHASES_PAGE_SIZE = 20;

export async function getPurchasesPage(page: number) {
  const [rows, [{ totalPurchases }], [balance]] = await Promise.all([
    db
      .select({
        id: purchases.id,
        purchaseDate: purchases.purchaseDate,
        supplierId: purchases.supplierId,
        supplierName: suppliers.name,
        totalKobo: purchases.totalKobo,
        amountPaidKobo: purchases.amountPaidKobo,
        amountDueKobo: purchases.amountDueKobo,
        creditKobo: purchases.creditKobo,
        creditClearedKobo: purchases.creditClearedKobo,
        status: purchases.status,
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
    db
      .select({
        amountDueKobo: sum(purchases.amountDueKobo).mapWith(Number),
        creditKobo: sum(purchases.creditKobo).mapWith(Number),
      })
      .from(purchases)
      .where(eq(purchases.status, "completed")),
  ]);

  return {
    rows,
    totalPurchases,
    totalDueKobo: balance.amountDueKobo ?? 0,
    totalCreditKobo: balance.creditKobo ?? 0,
  };
}

export async function getPurchase(purchaseId: number, { includeUnitPrices }: { includeUnitPrices: boolean }) {
  const [[purchase], items] = await Promise.all([
    db
      .select({
        id: purchases.id,
        purchaseDate: purchases.purchaseDate,
        supplierId: purchases.supplierId,
        supplierName: suppliers.name,
        supplierPhone: suppliers.phone,
        supplierAddress: suppliers.address,
        transportRateKobo: purchases.transportRateKobo,
        transportKobo: purchases.transportKobo,
        totalKobo: purchases.totalKobo,
        amountPaidKobo: purchases.amountPaidKobo,
        amountDueKobo: purchases.amountDueKobo,
        creditKobo: purchases.creditKobo,
        creditClearedKobo: purchases.creditClearedKobo,
        status: purchases.status,
        recordedBy: user.name,
        createdAt: purchases.createdAt,
      })
      .from(purchases)
      .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
      .innerJoin(user, eq(purchases.createdById, user.id))
      .where(eq(purchases.id, purchaseId)),
    db
      .select({
        id: purchaseItems.id,
        productId: purchaseItems.productId,
        productName: products.name,
        packageType: products.packageType,
        quantity: purchaseItems.quantity,
        unitPriceKobo: purchaseItems.unitPriceKobo,
      })
      .from(purchaseItems)
      .innerJoin(products, eq(purchaseItems.productId, products.id))
      .where(eq(purchaseItems.purchaseId, purchaseId))
      .orderBy(asc(purchaseItems.id)),
  ]);

  if (!purchase) return null;
  const pricedItems = items.flatMap(({ unitPriceKobo, ...item }) =>
    unitPriceKobo === null ? [] : [{ ...item, unitPriceKobo, lineTotalKobo: item.quantity * unitPriceKobo }],
  );
  return {
    ...purchase,
    items: items.map(({ id, productId, productName, packageType, quantity }) => ({
      id,
      productId,
      productName,
      packageType,
      quantity,
    })),
    pricedItems: includeUnitPrices && pricedItems.length === items.length ? pricedItems : null,
  };
}

export function getPurchaseBalanceEntries(purchaseId: number) {
  return db
    .select({
      id: purchaseBalanceEntries.id,
      kind: purchaseBalanceEntries.kind,
      amountKobo: purchaseBalanceEntries.amountKobo,
      reason: purchaseBalanceEntries.reason,
      createdAt: purchaseBalanceEntries.createdAt,
      recordedBy: user.name,
    })
    .from(purchaseBalanceEntries)
    .innerJoin(user, eq(purchaseBalanceEntries.createdById, user.id))
    .where(eq(purchaseBalanceEntries.purchaseId, purchaseId))
    .orderBy(asc(purchaseBalanceEntries.id));
}
