import "server-only";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { suppliers } from "@/db/schema";

export function getSupplierOptions() {
  return db
    .select({ id: suppliers.id, name: suppliers.name, phone: suppliers.phone })
    .from(suppliers)
    .orderBy(asc(suppliers.name));
}
