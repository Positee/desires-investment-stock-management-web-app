import "server-only";
import { and, asc, count, desc, eq, ilike, max, or, sum } from "drizzle-orm";
import { db } from "@/db";
import { customers, saleItems, sales, user } from "@/db/schema";
import type { CustomerType } from "@/lib/customers";
import { toPhoneSearch } from "@/lib/phone";

export const CUSTOMERS_PAGE_SIZE = 20;
const RECENT_SALES_LIMIT = 20;

type CustomersPageFilters = {
  search: string;
  customerType: CustomerType | null;
  page: number;
};

const customerSales = db
  .select({
    customerId: sales.customerId,
    totalBoughtKobo: sum(sales.totalKobo).mapWith(Number).as("total_bought_kobo"),
    outstandingKobo: sum(sales.amountDueKobo).mapWith(Number).as("outstanding_kobo"),
    saleCount: count().as("sale_count"),
    lastSaleDate: max(sales.saleDate).as("last_sale_date"),
  })
  .from(sales)
  .where(eq(sales.status, "completed"))
  .groupBy(sales.customerId)
  .as("customer_sales");

function withoutMissingTotals<Row extends { totalBoughtKobo: number | null; outstandingKobo: number | null; saleCount: number | null }>(
  row: Row,
) {
  return {
    ...row,
    totalBoughtKobo: row.totalBoughtKobo ?? 0,
    outstandingKobo: row.outstandingKobo ?? 0,
    saleCount: row.saleCount ?? 0,
  };
}

export async function getCustomerOptions() {
  const rows = await db
    .select({
      id: customers.id,
      name: customers.name,
      phone: customers.phone,
      customerType: customers.customerType,
      creditLimitKobo: customers.creditLimitKobo,
      outstandingKobo: customerSales.outstandingKobo,
    })
    .from(customers)
    .leftJoin(customerSales, eq(customerSales.customerId, customers.id))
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
  );
}

export async function getCustomersPage({ search, customerType, page }: CustomersPageFilters) {
  const where = and(
    customerType ? eq(customers.customerType, customerType) : undefined,
    search ? searchCondition(search) : undefined,
  );

  const [rows, [{ totalCustomers }]] = await Promise.all([
    db
      .select({
        id: customers.id,
        name: customers.name,
        phone: customers.phone,
        email: customers.email,
        customerType: customers.customerType,
        creditLimitKobo: customers.creditLimitKobo,
        totalBoughtKobo: customerSales.totalBoughtKobo,
        outstandingKobo: customerSales.outstandingKobo,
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
      email: customers.email,
      customerType: customers.customerType,
      address: customers.address,
      notes: customers.notes,
      creditLimitKobo: customers.creditLimitKobo,
      createdAt: customers.createdAt,
      createdBy: user.name,
      totalBoughtKobo: customerSales.totalBoughtKobo,
      outstandingKobo: customerSales.outstandingKobo,
      saleCount: customerSales.saleCount,
      lastSaleDate: customerSales.lastSaleDate,
    })
    .from(customers)
    .innerJoin(user, eq(customers.createdById, user.id))
    .leftJoin(customerSales, eq(customerSales.customerId, customers.id))
    .where(eq(customers.id, customerId));
  return customer && withoutMissingTotals(customer);
}

export function getRecentCustomerSales(customerId: number) {
  return db
    .select({
      id: sales.id,
      saleDate: sales.saleDate,
      totalKobo: sales.totalKobo,
      amountPaidKobo: sales.amountPaidKobo,
      amountDueKobo: sales.amountDueKobo,
      itemCount: count(saleItems.id),
    })
    .from(sales)
    .leftJoin(saleItems, eq(saleItems.saleId, sales.id))
    .where(and(eq(sales.customerId, customerId), eq(sales.status, "completed")))
    .groupBy(sales.id)
    .orderBy(desc(sales.saleDate), desc(sales.id))
    .limit(RECENT_SALES_LIMIT);
}
