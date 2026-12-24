import "server-only";
import { and, asc, between, count, desc, eq, ilike, isNotNull, isNull, max, or, sql, sum } from "drizzle-orm";
import { db } from "@/db";
import { customers, saleBalanceEntries, saleItems, sales, user } from "@/db/schema";
import type { CustomerType } from "@/lib/customers";
import { toPhoneSearch } from "@/lib/phone";
import type { ReportRange } from "@/lib/reports";

export const CUSTOMERS_PAGE_SIZE = 20;
const RECENT_SALES_LIMIT = 20;

type CustomersPageFilters = {
  search: string;
  customerType: CustomerType | null;
  isArchived: boolean;
  page: number;
};

const customerSales = db
  .select({
    customerId: sales.customerId,
    totalBoughtKobo: sum(sales.totalKobo).mapWith(Number).as("total_bought_kobo"),
    outstandingKobo: sum(sales.amountDueKobo).mapWith(Number).as("outstanding_kobo"),
    creditKobo: sum(sales.creditKobo).mapWith(Number).as("credit_kobo"),
    saleCount: count().as("sale_count"),
    lastSaleDate: max(sales.saleDate).as("last_sale_date"),
  })
  .from(sales)
  .where(eq(sales.status, "completed"))
  .groupBy(sales.customerId)
  .as("customer_sales");

function withoutMissingTotals<
  Row extends {
    totalBoughtKobo: number | null;
    outstandingKobo: number | null;
    creditKobo: number | null;
    saleCount: number | null;
  },
>(row: Row) {
  return {
    ...row,
    totalBoughtKobo: row.totalBoughtKobo ?? 0,
    outstandingKobo: row.outstandingKobo ?? 0,
    creditKobo: row.creditKobo ?? 0,
    saleCount: row.saleCount ?? 0,
  };
}

export async function getCustomerOptions() {
  const rows = await db
    .select({
      id: customers.id,
      name: customers.name,
      phone: customers.phone,
      additionalPhones: customers.additionalPhones,
      customerType: customers.customerType,
      creditLimitKobo: customers.creditLimitKobo,
      outstandingKobo: customerSales.outstandingKobo,
    })
    .from(customers)
    .leftJoin(customerSales, eq(customerSales.customerId, customers.id))
    .where(isNull(customers.archivedAt))
    .orderBy(asc(customers.name));
  return rows.map((row) => ({ ...row, outstandingKobo: row.outstandingKobo ?? 0 }));
}

function searchCondition(search: string) {
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const phone = toPhoneSearch(search);
  return or(
    ilike(customers.name, pattern),
    ilike(customers.email, pattern),
    phone ? ilike(customers.phone, `%${phone}%`) : undefined,
    phone ? ilike(sql`array_to_string(${customers.additionalPhones}, ' ')`, `%${phone}%`) : undefined,
  );
}

export async function getCustomersPage({ search, customerType, isArchived, page }: CustomersPageFilters) {
  const where = and(
    isArchived ? isNotNull(customers.archivedAt) : isNull(customers.archivedAt),
    customerType ? eq(customers.customerType, customerType) : undefined,
    search ? searchCondition(search) : undefined,
  );

  const [rows, [{ totalCustomers }]] = await Promise.all([
    db
      .select({
        id: customers.id,
        name: customers.name,
        phone: customers.phone,
        additionalPhones: customers.additionalPhones,
        email: customers.email,
        customerType: customers.customerType,
        creditLimitKobo: customers.creditLimitKobo,
        totalBoughtKobo: customerSales.totalBoughtKobo,
        outstandingKobo: customerSales.outstandingKobo,
        creditKobo: customerSales.creditKobo,
        saleCount: customerSales.saleCount,
        lastSaleDate: customerSales.lastSaleDate,
      })
      .from(customers)
      .leftJoin(customerSales, eq(customerSales.customerId, customers.id))
      .where(where)
      .orderBy(asc(customers.name))
      .limit(CUSTOMERS_PAGE_SIZE)
      .offset((page - 1) * CUSTOMERS_PAGE_SIZE),
    db.select({ totalCustomers: count() }).from(customers).where(where),
  ]);

  return { rows: rows.map(withoutMissingTotals), totalCustomers };
}

export async function getCustomer(customerId: number) {
  const [customer] = await db
    .select({
      id: customers.id,
      name: customers.name,
      phone: customers.phone,
      additionalPhones: customers.additionalPhones,
      email: customers.email,
      customerType: customers.customerType,
      address: customers.address,
      notes: customers.notes,
      creditLimitKobo: customers.creditLimitKobo,
      archivedAt: customers.archivedAt,
      createdAt: customers.createdAt,
      createdBy: user.name,
      totalBoughtKobo: customerSales.totalBoughtKobo,
      outstandingKobo: customerSales.outstandingKobo,
      creditKobo: customerSales.creditKobo,
      saleCount: customerSales.saleCount,
      lastSaleDate: customerSales.lastSaleDate,
    })
    .from(customers)
    .innerJoin(user, eq(customers.createdById, user.id))
    .leftJoin(customerSales, eq(customerSales.customerId, customers.id))
    .where(eq(customers.id, customerId));
  return customer && withoutMissingTotals(customer);
}

export async function getCustomerActivity(customerId: number, { from, to }: ReportRange) {
  const [activity] = await db
    .select({
      boughtKobo: sum(sales.totalKobo).mapWith(Number),
      paidKobo: sum(sales.amountPaidKobo).mapWith(Number),
      dueKobo: sum(sales.amountDueKobo).mapWith(Number),
      writtenOffKobo: sum(sales.writtenOffKobo).mapWith(Number),
      creditKobo: sum(sales.creditKobo).mapWith(Number),
      creditClearedKobo: sum(sales.creditClearedKobo).mapWith(Number),
      saleCount: count(),
    })
    .from(sales)
    .where(and(eq(sales.customerId, customerId), eq(sales.status, "completed"), between(sales.saleDate, from, to)));
  return {
    boughtKobo: activity.boughtKobo ?? 0,
    paidKobo: activity.paidKobo ?? 0,
    dueKobo: activity.dueKobo ?? 0,
    writtenOffKobo: activity.writtenOffKobo ?? 0,
    creditKobo: activity.creditKobo ?? 0,
    creditClearedKobo: activity.creditClearedKobo ?? 0,
    saleCount: activity.saleCount,
  };
}

export function getRecentCustomerSales(customerId: number) {
  return db
    .select({
      id: sales.id,
      saleDate: sales.saleDate,
      totalKobo: sales.totalKobo,
      amountPaidKobo: sales.amountPaidKobo,
      amountDueKobo: sales.amountDueKobo,
      creditKobo: sales.creditKobo,
      itemCount: count(saleItems.id),
    })
    .from(sales)
    .leftJoin(saleItems, eq(saleItems.saleId, sales.id))
    .where(and(eq(sales.customerId, customerId), eq(sales.status, "completed")))
    .groupBy(sales.id)
    .orderBy(desc(sales.saleDate), desc(sales.id))
    .limit(RECENT_SALES_LIMIT);
}

export function getCustomerWriteOffs(customerId: number) {
  return db
    .select({
      id: saleBalanceEntries.id,
      saleId: saleBalanceEntries.saleId,
      amountKobo: saleBalanceEntries.amountKobo,
      reason: saleBalanceEntries.reason,
      createdAt: saleBalanceEntries.createdAt,
      recordedBy: user.name,
    })
    .from(saleBalanceEntries)
    .innerJoin(sales, eq(saleBalanceEntries.saleId, sales.id))
    .innerJoin(user, eq(saleBalanceEntries.createdById, user.id))
    .where(and(eq(sales.customerId, customerId), eq(saleBalanceEntries.kind, "write_off")))
    .orderBy(desc(saleBalanceEntries.id));
}
