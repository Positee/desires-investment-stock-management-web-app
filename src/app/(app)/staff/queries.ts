import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { staffRecords } from "@/db/schema";

const staffColumns = {
  id: staffRecords.id,
  name: staffRecords.name,
  phone: staffRecords.phone,
  secondPhone: staffRecords.secondPhone,
  address: staffRecords.address,
  qualification: staffRecords.qualification,
  dateOfBirth: staffRecords.dateOfBirth,
  guarantorName: staffRecords.guarantorName,
  guarantorAddress: staffRecords.guarantorAddress,
  guarantorPhone: staffRecords.guarantorPhone,
  salaryKobo: staffRecords.salaryKobo,
};

export function getStaffRecords() {
  return db.select(staffColumns).from(staffRecords).orderBy(asc(staffRecords.name), asc(staffRecords.id));
}

export async function getStaffRecord(staffId: number) {
  const [record] = await db.select(staffColumns).from(staffRecords).where(eq(staffRecords.id, staffId));
  return record;
}
