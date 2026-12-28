import "server-only";
import { asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { staffRecords, user } from "@/db/schema";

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
  department: staffRecords.department,
  loanKobo: staffRecords.loanKobo,
};

export function getStaffRecords() {
  return db
    .select({ ...staffColumns, username: user.displayUsername })
    .from(staffRecords)
    .leftJoin(user, eq(user.id, staffRecords.userId))
    .orderBy(asc(staffRecords.name), asc(staffRecords.id));
}

export function getStaffWithoutAccounts() {
  return db
    .select({ id: staffRecords.id, name: staffRecords.name })
    .from(staffRecords)
    .where(isNull(staffRecords.userId))
    .orderBy(asc(staffRecords.name), asc(staffRecords.id));
}

export async function getStaffRecord(staffId: number) {
  const [record] = await db.select(staffColumns).from(staffRecords).where(eq(staffRecords.id, staffId));
  return record;
}
