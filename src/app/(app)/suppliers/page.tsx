import type { Metadata } from "next";
import Form from "next/form";
import { Building2, Plus, SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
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
import { formatKobo } from "@/lib/money";
import { getCurrentUser } from "@/lib/session";
import { getSuppliers } from "./queries";

export const metadata: Metadata = { title: "Suppliers" };

export const instant = false;

function readSearch(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export default async function SuppliersPage({ searchParams }: PageProps<"/suppliers">) {
  await getCurrentUser();
  const params = await searchParams;
  const search = readSearch(params.q);
  const rows = await getSuppliers(search);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Suppliers"
        description="Supplier details, representatives and balances."
        actions={
          <ButtonLink href="/suppliers/new">
            <Plus className="size-5" aria-hidden />
            Add supplier
          </ButtonLink>
        }
      />

      <Form action="/suppliers" className="max-w-3xl">
        <TextField
          id="suppliers-search"
          name="q"
          label="Search suppliers"
          type="search"
          placeholder="Name, phone or address · press Enter to search"
          defaultValue={search}
        />
      </Form>

      {rows.length === 0 ? (
        <EmptyState
          icon={search ? SearchX : Building2}
          title={search ? "No matching suppliers" : "No suppliers yet"}
          description={
            search
              ? "Try another supplier name, phone number or address."
              : "Suppliers you add while recording a purchase will appear here."
          }
          action={
            search ? (
              <ButtonLink href="/suppliers" variant="secondary">Clear search</ButtonLink>
            ) : (
              <ButtonLink href="/suppliers/new">Add supplier</ButtonLink>
            )
          }
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className="w-full min-w-4xl text-left text-sm">
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Supplier</th>
                <th scope="col" className={headerCellClasses}>Phone</th>
                <th scope="col" className={headerCellClasses}>Address</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Purchases</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Total received</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Owes</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((supplier) => (
                <tr key={supplier.id}>
                  <td className={`${cellClasses} font-medium`}>{supplier.name}</td>
                  <td className={`${cellClasses} whitespace-nowrap`}>{supplier.phone ?? "—"}</td>
                  <td className={cellClasses}>{supplier.address ?? "—"}</td>
                  <td className={numberCellClasses}>{supplier.purchaseCount}</td>
                  <td className={numberCellClasses}>{formatKobo(supplier.totalReceivedKobo)}</td>
                  <td className={amountDueCellClasses(supplier.outstandingKobo)}>
                    {supplier.outstandingKobo > 0 ? formatKobo(supplier.outstandingKobo) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
