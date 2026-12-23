import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { PrintDocumentActions } from "@/components/print-document-actions";
import { businessToday, parseIsoDate } from "@/lib/dates";
import { requireSuperAdmin } from "@/lib/session";
import { getInventory } from "../queries";
import { PriceListDocument } from "./price-list-document";
import { getCompanyDetails } from "../../settings/company/company-settings";

export const metadata: Metadata = { title: "Product price list" };
export const instant = false;

type ProductPriceListPageProps = { searchParams: Promise<{ effective?: string | string[] }> };

export default async function ProductPriceListPage({ searchParams }: ProductPriceListPageProps) {
  await requireSuperAdmin();
  const params = await searchParams;
  const requestedDate = typeof params.effective === "string" ? parseIsoDate(params.effective) : null;
  const effectiveDate = requestedDate ?? businessToday();
  const [inventory, company] = await Promise.all([getInventory(), getCompanyDetails()]);
  const products = inventory.map((product) => ({ ...product, priceKobo: product.purchasePriceKobo }));

  return <div className="document-screen flex flex-col gap-5">
    <PageHeader title="Product price list" description="Print a dated list of active products and their current selling prices." actions={<PrintDocumentActions backHref="/products" backLabel="Back to products" />} />
    <form method="get" className="flex flex-wrap items-end gap-3" data-print-hide>
      <label className="flex flex-col gap-1 text-xs font-medium text-brand-brown">Effective from
        <input type="date" name="effective" defaultValue={effectiveDate} className="h-12 rounded-xl border border-brand-espresso/20 bg-transparent px-4 text-base text-brand-espresso" />
      </label>
      <button className="h-12 rounded-full bg-brand-espresso px-5 font-medium text-surface-white">Update date</button>
    </form>

    <PriceListDocument products={products} effectiveDate={effectiveDate} company={company} />
  </div>;
}
