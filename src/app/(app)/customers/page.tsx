import type { Metadata } from "next";
import Link from "next/link";
import { Plus, SearchX, Users } from "lucide-react";
import { AutoSubmitForm } from "@/components/ui/auto-submit-form";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkedRow } from "@/components/ui/linked-row";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import { SelectField } from "@/components/ui/select-field";
import {
  amountDueCellClasses,
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  rowLinkClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { TextField } from "@/components/ui/text-field";
import { CUSTOMER_TYPE_LABELS, CUSTOMER_TYPES } from "@/lib/customers";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { ArchiveButton } from "../archive-button";
import { setCustomerArchived } from "./actions";
import { CustomerTypeBadge } from "./customer-type-badge";
import { CUSTOMERS_PAGE_SIZE, getCustomersPage } from "./queries";
import { WriteOffBalanceButton } from "./write-off-balance-button";

export const metadata: Metadata = { title: "Customers" };

export const instant = false;

function readParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export default async function CustomersPage({ searchParams }: PageProps<"/customers">) {
  const isSuperAdmin = (await getCurrentUser()).role === ROLES.superAdmin;
  const params = await searchParams;

  const search = readParam(params.q);
  const typeParam = readParam(params.type);
  const customerType = CUSTOMER_TYPES.find((type) => type === typeParam) ?? null;
  const isArchived = readParam(params.status) === "archived";
  const page = parsePageParam(params.page);
  const isFiltered = Boolean(search || customerType || isArchived);

  const { rows, totalCustomers } = await getCustomersPage({ search, customerType, isArchived, page });

  const filterQuery = {
    ...(search && { q: search }),
    ...(customerType && { type: customerType }),
    ...(isArchived && { status: "archived" }),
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

      <AutoSubmitForm action="/customers" className="grid gap-4 sm:grid-cols-[1fr_12rem_12rem] sm:items-start">
        <TextField
          id="customers-search"
          name="q"
          label="Search"
          type="search"
          placeholder="Name, phone or email"
          enterKeyHint="search"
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
        <SelectField id="customers-status" name="status" label="Show" defaultValue={isArchived ? "archived" : ""}>
          <option value="">Active</option>
          <option value="archived">Archived</option>
        </SelectField>
      </AutoSubmitForm>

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
          <table className={`${tableClasses} md:min-w-4xl`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Customer</th>
                <th scope="col" className={headerCellClasses}>Type</th>
                <th scope="col" className={headerCellClasses}>Phone</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Sales</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Total bought</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Owes</th>
                <th scope="col" className={headerCellClasses}>Last sale</th>
                {isSuperAdmin && <th scope="col" className={headerCellClasses}>Actions</th>}
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((customer) => {
                const isOverLimit =
                  customer.creditLimitKobo !== null && customer.outstandingKobo > customer.creditLimitKobo;
                return (
                  <LinkedRow key={customer.id} href={`/customers/${customer.id}`}>
                    <td className={primaryCellClasses}>
                      <Link href={`/customers/${customer.id}`} className={`font-medium ${rowLinkClasses}`}>
                        {customer.name}
                      </Link>
                      {customer.email && <p className="text-brand-brown">{customer.email}</p>}
                    </td>
                    <td data-label="Type" className={cellClasses}>
                      <CustomerTypeBadge customerType={customer.customerType} />
                    </td>
                    <td data-label="Phone" className={`${cellClasses} whitespace-nowrap`}>
                      <span>
                        {customer.phone ?? "—"}
                        {customer.additionalPhones.map((phone) => (
                          <span key={phone} className="block">{phone}</span>
                        ))}
                      </span>
                    </td>
                    <td data-label="Sales" className={numberCellClasses}>{customer.saleCount}</td>
                    <td data-label="Total bought" className={numberCellClasses}>{formatKobo(customer.totalBoughtKobo)}</td>
                    <td data-label="Owes" className={amountDueCellClasses(customer.outstandingKobo)}>
                      <span>
                        {customer.outstandingKobo > 0 ? formatKobo(customer.outstandingKobo) : "—"}
                        {customer.creditKobo > 0 && (
                          <span className="block text-xs font-medium text-status-warning">
                            {formatKobo(customer.creditKobo)} credit
                          </span>
                        )}
                        {isOverLimit && <span className="block text-xs text-status-warning">Over credit limit</span>}
                      </span>
                    </td>
                    <td data-label="Last sale" className={`${cellClasses} whitespace-nowrap`}>
                      {customer.lastSaleDate ? formatIsoDate(customer.lastSaleDate) : "Never"}
                    </td>
                    {isSuperAdmin && (
                      <td data-row-actions className="px-4 py-3 max-md:p-0 max-md:pt-1">
                        <div className="flex flex-col items-start gap-2 max-md:flex-row max-md:flex-wrap">
                          {customer.outstandingKobo > 0 && <WriteOffBalanceButton customer={customer} isCompact />}
                          <ArchiveButton
                            name={customer.name}
                            isArchived={isArchived}
                            usedIn="sales"
                            isCompact
                            setArchived={setCustomerArchived.bind(null, customer.id)}
                          />
                        </div>
                      </td>
                    )}
                  </LinkedRow>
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
