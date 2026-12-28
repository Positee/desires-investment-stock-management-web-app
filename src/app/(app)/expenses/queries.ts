import "server-only";
import { asc, between, count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { expenses, staffRecords, suppliers } from "@/db/schema";
import type { ReportRange } from "@/lib/reports";

export const EXPENSES_PAGE_SIZE = 25;

const expenseColumns = {
  id: expenses.id,
  expenseDate: expenses.expenseDate,
  recipient: expenses.recipient,
  expenseType: expenses.expenseType,
  description: expenses.description,
  quantity: expenses.quantity,
  rateKobo: expenses.rateKobo,
  totalKobo: expenses.totalKobo,
  createdAt: expenses.createdAt,
};

export async function getExpensesPage(range: ReportRange, page: number) {
  const where = between(expenses.expenseDate, range.from, range.to);
  const [rows, [summary]] = await Promise.all([
    db
      .select(expenseColumns)
      .from(expenses)
      .where(where)
      .orderBy(desc(expenses.expenseDate), desc(expenses.id))
      .limit(EXPENSES_PAGE_SIZE)
      .offset((page - 1) * EXPENSES_PAGE_SIZE),
    db
      .select({
        count: count(),
        totalKobo: sql`coalesce(sum(${expenses.totalKobo}), 0)`.mapWith(Number),
      })
      .from(expenses)
      .where(where),
  ]);
  return { rows, summary };
}

export async function getExpensesReport(range: ReportRange) {
  const where = between(expenses.expenseDate, range.from, range.to);
  const [rows, byType] = await Promise.all([
    db.select(expenseColumns).from(expenses).where(where).orderBy(asc(expenses.expenseDate), asc(expenses.id)),
    db
      .select({
        expenseType: expenses.expenseType,
        count: count(),
        totalKobo: sql`coalesce(sum(${expenses.totalKobo}), 0)`.mapWith(Number),
      })
      .from(expenses)
      .where(where)
      .groupBy(expenses.expenseType)
      .orderBy(desc(sql`sum(${expenses.totalKobo})`)),
  ]);
  return {
    rows,
    byType,
    totalKobo: rows.reduce((sum, row) => sum + row.totalKobo, 0),
  };
}

/** Names offered while typing a recipient. Staff names are only offered to super admins. */
export async function getRecipientSuggestions(includeStaff: boolean) {
  const [supplierRows, staffRows, pastRows] = await Promise.all([
    db.select({ name: suppliers.name }).from(suppliers).orderBy(asc(suppliers.name)),
    includeStaff
      ? db.select({ name: staffRecords.name }).from(staffRecords).orderBy(asc(staffRecords.name))
      : Promise.resolve([] as { name: string }[]),
    db
      .selectDistinct({ name: expenses.recipient })
      .from(expenses)
      .orderBy(asc(expenses.recipient))
      .limit(200),
  ]);
  return [...new Set([...staffRows, ...supplierRows, ...pastRows].map((row) => row.name))];
}

export async function getExpense(id: number) {
  const [expense] = await db.select(expenseColumns).from(expenses).where(eq(expenses.id, id));
  return expense;
}
