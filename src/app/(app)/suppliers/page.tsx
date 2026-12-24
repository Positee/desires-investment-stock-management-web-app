import type { Metadata } from "next";
import Link from "next/link";
import { Factory, Plus, SearchX } from "lucide-react";
import { AutoSubmitForm } from "@/components/ui/auto-submit-form";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkedRow } from "@/components/ui/linked-row";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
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
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { ArchiveButton } from "../archive-button";
import { setSupplierArchived } from "./actions";
import { getSuppliersPage, SUPPLIERS_PAGE_SIZE } from "./queries";

export const metadata: Metadata = { title: "Suppliers" };

export const instant = false;

function readParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export default async function SuppliersPage({ searchParams }: PageProps<"/suppliers">) {
  const isSuperAdmin = (await getCurrentUser()).role === ROLES.superAdmin;
  const params = await searchParams;

  const search = readParam(params.q);
  const isArchived = readParam(params.status) === "archived";
  const page = parsePageParam(params.page);

  const { rows, totalSuppliers } = await getSuppliersPage({ search, isArchived, page });

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Suppliers"
        description="Who supplies you, what they supply, how to reach them and what you owe."
        actions={
          <ButtonLink href="/suppliers/new">
            <Plus className="size-5" aria-hidden />
            Add supplier
          </ButtonLink>
        }
      />

      <AutoSubmitForm action="/suppliers" className="grid gap-4 sm:grid-cols-[1fr_14rem] sm:items-start">
        <TextField
          id="suppliers-search"
          name="q"
          label="Search"
          type="search"
          placeholder="Name, what they do, phone, email or contact"
          enterKeyHint="search"
          defaultValue={search}
        />
        <SelectField id="suppliers-status" name="status" label="Show" defaultValue={isArchived ? "archived" : ""}>
          <option value="">Active</option>
          <option value="archived">Archived</option>
        </SelectField>
      </AutoSubmitForm>

      {rows.length === 0 && totalSuppliers > 0 ? (
        <EmptyState
          icon={SearchX}
          title="No suppliers on this page"
          description="This page number is past the end of the list."
          action={<ButtonLink href="/suppliers" variant="secondary">Go to page 1</ButtonLink>}
        />
      ) : rows.length === 0 && (search || isArchived) ? (
        <EmptyState
          icon={SearchX}
          title="No matching suppliers"
          description="Try another name, phone number or contact."
          action={<ButtonLink href="/suppliers" variant="secondary">Clear search</ButtonLink>}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Factory}
          title="No suppliers yet"
          description="Add a supplier here, or while recording a purchase."
          action={<ButtonLink href="/suppliers/new">Add supplier</ButtonLink>}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} md:min-w-4xl`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Supplier</th>
                <th scope="col" className={headerCellClasses}>Phone</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Contacts</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Products</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Total supplied</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>You owe</th>
                <th scope="col" className={headerCellClasses}>Last purchase</th>
                {isSuperAdmin && <th scope="col" className={headerCellClasses}>Actions</th>}
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((supplier) => (
                <LinkedRow key={supplier.id} href={`/suppliers/${supplier.id}`}>
                  <td className={`${primaryCellClasses} max-w-sm`}>
                    <Link href={`/suppliers/${supplier.id}`} className={`font-medium ${rowLinkClasses}`}>
                      {supplier.name}
                    </Link>
                    {supplier.description && (
                      <p className="line-clamp-2 text-sm text-brand-brown">{supplier.description}</p>
                    )}
                    {supplier.address && <p className="line-clamp-2 text-xs text-brand-brown">{supplier.address}</p>}
                  </td>
                  <td data-label="Phone" className={`${cellClasses} whitespace-nowrap`}>
                    <span>
                      {supplier.phone ?? "—"}
                      {supplier.email && <span className="block text-xs text-brand-brown">{supplier.email}</span>}
                    </span>
                  </td>
                  <td data-label="Contacts" className={numberCellClasses}>{supplier.contactCount}</td>
                  <td data-label="Products" className={numberCellClasses}>{supplier.productCount}</td>
                  <td data-label="Total supplied" className={numberCellClasses}>
                    {formatKobo(supplier.totalSuppliedKobo)}
                  </td>
                  <td data-label="You owe" className={amountDueCellClasses(supplier.outstandingKobo)}>
                    <span>
                      {supplier.outstandingKobo > 0 ? formatKobo(supplier.outstandingKobo) : "—"}
                      {supplier.creditKobo > 0 && (
                        <span className="block text-xs font-medium text-status-warning">
                          {formatKobo(supplier.creditKobo)} credit
                        </span>
                      )}
                    </span>
                  </td>
                  <td data-label="Last purchase" className={`${cellClasses} whitespace-nowrap`}>
                    <span>
                      {supplier.lastPurchaseDate ? formatIsoDate(supplier.lastPurchaseDate) : "Never"}
                      {supplier.purchaseCount > 0 && (
                        <span className="block text-xs text-brand-brown">
                          {supplier.purchaseCount.toLocaleString("en-NG")}{" "}
                          {supplier.purchaseCount === 1 ? "purchase" : "purchases"}
                        </span>
                      )}
                    </span>
                  </td>
                  {isSuperAdmin && (
                    <td data-row-actions className="px-4 py-3 max-md:p-0 max-md:pt-1">
                      <ArchiveButton
                        name={supplier.name}
                        isArchived={isArchived}
                        usedIn="purchases"
                        isCompact
                        setArchived={setSupplierArchived.bind(null, supplier.id)}
                      />
                    </td>
                  )}
                </LinkedRow>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationNav
        label="Supplier pages"
        basePath="/suppliers"
        page={page}
        pageCount={Math.ceil(totalSuppliers / SUPPLIERS_PAGE_SIZE)}
        query={{ ...(search && { q: search }), ...(isArchived && { status: "archived" }) }}
      />
    </div>
  );
}
