import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Plus, Search, SearchX, Users } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import { SelectField } from "@/components/ui/select-field";
import {
  amountDueCellClasses,
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  tableBodyClasses,
  tableHeadClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { TextField } from "@/components/ui/text-field";
import { CUSTOMER_TYPE_LABELS, CUSTOMER_TYPES } from "@/lib/customers";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { getCurrentUser } from "@/lib/session";
import { CustomerTypeBadge } from "./customer-type-badge";
import { CUSTOMERS_PAGE_SIZE, getCustomersPage } from "./queries";

export const metadata: Metadata = { title: "Customers" };

export const instant = false;

function readParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export default async function CustomersPage({ searchParams }: PageProps<"/customers">) {
  await getCurrentUser();
  const params = await searchParams;

  const search = readParam(params.q);
  const typeParam = readParam(params.type);
  const customerType = CUSTOMER_TYPES.find((type) => type === typeParam) ?? null;
  const page = parsePageParam(params.page);
  const isFiltered = Boolean(search || customerType);

  const { rows, totalCustomers } = await getCustomersPage({ search, customerType, page });

  const filterQuery = {
    ...(search && { q: search }),
    ...(customerType && { type: customerType }),
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Customers"
        description="Who buys from you, how much they've bought and what they owe."
        actions={
          <ButtonLink href="/customers/new">
            <Plus className="size-5" aria-hidden />
            Add customer
          </ButtonLink>
        }
      />

      <Form action="/customers" className="grid gap-4 sm:grid-cols-[1fr_14rem_auto] sm:items-start">
        <TextField
          id="customers-search"
          name="q"
          label="Search"
          type="search"
          placeholder="Name, phone or email"
          defaultValue={search}
        />
        <SelectField id="customers-type" name="type" label="Type" defaultValue={customerType ?? ""}>
          <option value="">All types</option>
          {CUSTOMER_TYPES.map((type) => (
            <option key={type} value={type}>
              {CUSTOMER_TYPE_LABELS[type]}
            </option>
          ))}
        </SelectField>
        <Button type="submit" variant="secondary" className="h-14">
          <Search className="size-5" aria-hidden />
          Search
        </Button>
      </Form>

      {rows.length === 0 && totalCustomers > 0 ? (
        <EmptyState
          icon={SearchX}
          title="No customers on this page"
          description="This page number is past the end of the list."
          action={<ButtonLink href="/customers" variant="secondary">Go to page 1</ButtonLink>}
        />
      ) : rows.length === 0 && isFiltered ? (
        <EmptyState
          icon={SearchX}
          title="No matching customers"
          description="Try another name, phone number or type."
          action={<ButtonLink href="/customers" variant="secondary">Clear search</ButtonLink>}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers yet"
          description="Add a customer here, or while recording a sale."
          action={<ButtonLink href="/customers/new">Add customer</ButtonLink>}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className="w-full min-w-4xl text-left text-sm">
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Customer</th>
                <th scope="col" className={headerCellClasses}>Type</th>
                <th scope="col" className={headerCellClasses}>Phone</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Sales</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Total bought</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Owes</th>
                <th scope="col" className={headerCellClasses}>Last sale</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((customer) => {
                const isOverLimit =
                  customer.creditLimitKobo !== null && customer.outstandingKobo > customer.creditLimitKobo;
                return (
                  <tr key={customer.id}>
                    <td className={cellClasses}>
                      <Link
                        href={`/customers/${customer.id}`}
                        className="rounded-md font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
                      >
                        {customer.name}
                      </Link>
                      {customer.email && <p className="text-brand-brown">{customer.email}</p>}
                    </td>
                    <td className={cellClasses}>
                      <CustomerTypeBadge customerType={customer.customerType} />
                    </td>
                    <td className={`${cellClasses} whitespace-nowrap`}>{customer.phone ?? "—"}</td>
                    <td className={numberCellClasses}>{customer.saleCount}</td>
                    <td className={numberCellClasses}>{formatKobo(customer.totalBoughtKobo)}</td>
                    <td className={amountDueCellClasses(customer.outstandingKobo)}>
                      {customer.outstandingKobo > 0 ? formatKobo(customer.outstandingKobo) : "—"}
                      {isOverLimit && <p className="text-xs text-status-warning">Over credit limit</p>}
                    </td>
                    <td className={`${cellClasses} whitespace-nowrap`}>
                      {customer.lastSaleDate ? formatIsoDate(customer.lastSaleDate) : "Never"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PaginationNav
        label="Customer pages"
        basePath="/customers"
        page={page}
        pageCount={Math.ceil(totalCustomers / CUSTOMERS_PAGE_SIZE)}
        query={filterQuery}
      />
    </div>
  );
}
