import type { Metadata } from "next";
import { AutoSubmitForm } from "@/components/ui/auto-submit-form";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import { TextField } from "@/components/ui/text-field";
import { requireSuperAdmin } from "@/lib/session";
import { getSuppliersPage, SUPPLIERS_PAGE_SIZE } from "../../suppliers/queries";
import { CompanyForm } from "./company-form";
import { getCompanyDetails, getDefaultSupplierId } from "./queries";
import { SupplierSettingsTable } from "./supplier-settings-table";

export const metadata: Metadata = { title: "Settings" };

export const instant = false;

export default async function CompanySettingsPage({ searchParams }: PageProps<"/settings/company">) {
  await requireSuperAdmin();
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const page = parsePageParam(params.page);
  const [details, { rows: suppliers, totalSuppliers }, defaultSupplierId] = await Promise.all([
    getCompanyDetails(),
    getSuppliersPage({ search, isArchived: false, page }),
    getDefaultSupplierId(),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Settings"
        description="Edit Desires' receipt details and manage the suppliers used for purchases and price lists."
      />

      <section aria-labelledby="receipt-details-heading" className="flex flex-col gap-5">
        <div>
          <h2 id="receipt-details-heading" className="font-heading text-2xl">
            Receipt details
          </h2>
          <p className="mt-1 text-brand-brown">
            These are the Desires Investment details printed on sales receipts, purchase orders and your selling price
            list.
          </p>
        </div>
        <CompanyForm details={details} />
      </section>

      <section aria-labelledby="settings-suppliers-heading" className="flex flex-col gap-5">
        <div>
          <h2 id="settings-suppliers-heading" className="font-heading text-2xl">
            Suppliers
          </h2>
          <p className="mt-1 text-brand-brown">
            Select the default supplier for new purchases and price lists. Click a supplier name to edit its details and
            upload its logo.
          </p>
        </div>
        <AutoSubmitForm action="/settings/company" className="max-w-3xl">
          <TextField
            id="settings-supplier-search"
            name="q"
            label="Search suppliers"
            type="search"
            placeholder="Name, phone or email"
            enterKeyHint="search"
            defaultValue={search}
          />
        </AutoSubmitForm>
        <SupplierSettingsTable suppliers={suppliers} defaultSupplierId={defaultSupplierId} isSearching={search !== ""} />
        <PaginationNav
          label="Supplier pages"
          basePath="/settings/company"
          page={page}
          pageCount={Math.ceil(totalSuppliers / SUPPLIERS_PAGE_SIZE)}
          query={search ? { q: search } : {}}
        />
      </section>
    </div>
  );
}
