import "server-only";
import { and, asc, between, count, desc, eq, inArray, isNull, sum } from "drizzle-orm";
import { db } from "@/db";
import { expenses, staffRecords, suppliers, user } from "@/db/schema";
import { listExpenseTypes } from "@/lib/expenses";
import type { ReportRange } from "@/lib/reports";

export const EXPENSES_PAGE_SIZE = 25;

const expenseColumns = {
  id: expenses.id,
  expenseDate: expenses.expenseDate,
  expenseType: expenses.expenseType,
  recipient: expenses.recipient,
  description: expenses.description,
  quantity: expenses.quantity,
  rateKobo: expenses.rateKobo,
  totalKobo: expenses.totalKobo,
};

export async function getExpensesPage({ from, to }: ReportRange, canSeeStaffPay: boolean, page: number) {
  const where = and(
    between(expenses.expenseDate, from, to),
    inArray(expenses.expenseType, listExpenseTypes(canSeeStaffPay)),
  );
  const [rows, [{ totalExpenses }], [{ spentKobo }]] = await Promise.all([
    db
      .select({
        ...expenseColumns,
        staffId: expenses.staffId,
        voidedAt: expenses.voidedAt,
        voidReason: expenses.voidReason,
        recordedBy: user.name,
      })
      .from(expenses)
      .innerJoin(user, eq(expenses.createdById, user.id))
      .where(where)
      .orderBy(desc(expenses.expenseDate), desc(expenses.id))
      .limit(EXPENSES_PAGE_SIZE)
      .offset((page - 1) * EXPENSES_PAGE_SIZE),
    db.select({ totalExpenses: count() }).from(expenses).where(where),
    db
      .select({ spentKobo: sum(expenses.totalKobo).mapWith(Number) })
      .from(expenses)
      .where(and(where, isNull(expenses.voidedAt))),
  ]);
  return { rows, totalExpenses, spentKobo: spentKobo ?? 0 };
}

export async function getExpensesReport({ from, to }: ReportRange) {
  const rows = await db
    .select(expenseColumns)
    .from(expenses)
    .where(and(between(expenses.expenseDate, from, to), isNull(expenses.voidedAt)))
    .orderBy(asc(expenses.expenseDate), asc(expenses.id));
  return { rows, totalKobo: rows.reduce((total, row) => total + row.totalKobo, 0) };
}

export async function getExpenseFormOptions(canSeeStaff: boolean) {
  const [supplierRows, staff] = await Promise.all([
    db.select({ name: suppliers.name }).from(suppliers).where(isNull(suppliers.archivedAt)).orderBy(asc(suppliers.name)),
    canSeeStaff
      ? db.select({ id: staffRecords.id, name: staffRecords.name }).from(staffRecords).orderBy(asc(staffRecords.name))
      : [],
  ]);
  return { staff, recipients: [...new Set([...staff, ...supplierRows].map(({ name }) => name))] };
}
