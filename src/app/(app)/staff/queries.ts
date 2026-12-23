import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { staffRecords } from "@/db/schema";

export function getStaffRecords() {
  return db.select().from(staffRecords).orderBy(asc(staffRecords.name));
}

export async function getStaffRecord(id: number) {
  const [record] = await db.select().from(staffRecords).where(eq(staffRecords.id, id));
  return record;
}
