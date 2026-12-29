import "server-only";
import { asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { staffRecords, user } from "@/db/schema";
import type { StaffDepartment } from "@/lib/staff";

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
  department: staffRecords.department,
  salaryKobo: staffRecords.salaryKobo,
  loanKobo: staffRecords.loanKobo,
};

export function getStaffRecords() {
  return db
    .select({ ...staffColumns, username: user.displayUsername })
    .from(staffRecords)
    .leftJoin(user, eq(user.id, staffRecords.userId))
    .orderBy(asc(staffRecords.name), asc(staffRecords.id));
}

export async function getStaffReport(department: StaffDepartment | null) {
  const rows = await db
    .select({
      id: staffRecords.id,
      name: staffRecords.name,
      department: staffRecords.department,
      salaryKobo: staffRecords.salaryKobo,
      loanKobo: staffRecords.loanKobo,
    })
    .from(staffRecords)
    .where(department ? eq(staffRecords.department, department) : undefined)
    .orderBy(asc(staffRecords.department), asc(staffRecords.name), asc(staffRecords.id));

  const summary = { salaryKobo: 0, loanKobo: 0 };
  for (const row of rows) {
    summary.salaryKobo += row.salaryKobo;
    summary.loanKobo += row.loanKobo;
  }
  return { rows, summary };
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
