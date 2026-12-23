import "server-only";
import { and, asc, count, eq, like, or, sum } from "drizzle-orm";
import { db } from "@/db";
import { purchases, suppliers } from "@/db/schema";

export async function getSuppliers(search: string) {
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const where = search
    ? or(
        like(suppliers.name, pattern),
        like(suppliers.phone, pattern),
        like(suppliers.address, pattern),
      )
    : undefined;

  const rows = await db
    .select({
      id: suppliers.id,
      name: suppliers.name,
      phone: suppliers.phone,
      address: suppliers.address,
      purchaseCount: count(purchases.id).mapWith(Number),
      totalReceivedKobo: sum(purchases.totalKobo).mapWith(Number),
      outstandingKobo: sum(purchases.amountDueKobo).mapWith(Number),
    })
    .from(suppliers)
    .leftJoin(
      purchases,
      and(eq(purchases.supplierId, suppliers.id), eq(purchases.status, "completed")),
    )
    .where(where)
    .groupBy(suppliers.id)
    .orderBy(asc(suppliers.name));

  return rows.map((row) => ({
    ...row,
    purchaseCount: row.purchaseCount ?? 0,
    totalReceivedKobo: row.totalReceivedKobo ?? 0,
    outstandingKobo: row.outstandingKobo ?? 0,
  }));
}

export function getSupplierOptions() {
  return db
    .select({ id: suppliers.id, name: suppliers.name, phone: suppliers.phone })
    .from(suppliers)
    .orderBy(asc(suppliers.name));
}
