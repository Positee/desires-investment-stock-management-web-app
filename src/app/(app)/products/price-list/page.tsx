import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import {
  documentCellClasses,
  documentIndexHeaderClasses,
  documentNumberCellClasses,
  documentTableClasses,
  PrintDocument,
} from "@/components/print-document";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { COMPANY_SLOGAN } from "@/lib/company";
import { businessToday, formatNumericDate, parseIsoDate } from "@/lib/dates";
import { formatDocumentPrice } from "@/lib/money";
import { formatProductCode } from "@/lib/products";
import { getCurrentUser } from "@/lib/session";
import { getCompanyDetails } from "../../settings/company/queries";
import { getPriceList } from "../queries";

export const metadata: Metadata = { title: "Price list" };

export const instant = false;

export default async function PriceListPage({ searchParams }: PageProps<"/products/price-list">) {
  await getCurrentUser();
  const { effective } = await searchParams;
  const effectiveDate = (typeof effective === "string" && parseIsoDate(effective)) || businessToday();
  const [products, company] = await Promise.all([getPriceList(), getCompanyDetails()]);
  const displayedDate = formatNumericDate(effectiveDate);
  const [firstProduct] = products;
  const sharedPackageType = products.every((product) => product.packageType === firstProduct.packageType)
    ? firstProduct?.packageType
    : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={"/products"}
          className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
        >
          <ArrowLeft className="size-4" aria-hidden />
          All products
        </Link>
        <PrintButton />
      </div>

      <Form action="/products/price-list" className="flex flex-wrap items-start gap-3 print:hidden">
        <TextField id="price-list-effective" name="effective" label="Effective from" type="date" defaultValue={effectiveDate} />
        <Button type="submit" variant="secondary" className="h-14">
          Update date
        </Button>
      </Form>

      <PrintDocument company={company} className="font-[Arial,sans-serif] text-[9pt]">
        <p className="mt-1.5 font-bold">{COMPANY_SLOGAN}</p>
        <h1 className="mt-4 mb-3 text-center text-[11pt] font-bold uppercase">
          Effective from {displayedDate}: below is {company.companyName} price list
        </h1>
        <div className="overflow-x-auto print:overflow-visible">
          <table className={documentTableClasses}>
            <thead>
              <tr>
                <th scope="col" className={documentIndexHeaderClasses}>S/N</th>
                <th scope="col" className={`${documentCellClasses} text-center`}>FEED TYPE</th>
                <th scope="col" className={`${documentCellClasses} text-center`}>FEED CODE</th>
                <th scope="col" className={`${documentNumberCellClasses} uppercase`}>
                  New price (₦)
                  {sharedPackageType && <span className="block">per {sharedPackageType}</span>}
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product, index) => (
                <tr key={product.id}>
                  <td className={documentNumberCellClasses}>{index + 1}</td>
                  <td className={`${documentCellClasses} uppercase`}>{product.name}</td>
                  <td className={`${documentCellClasses} text-center`}>
                    {product.feedCode ?? formatProductCode(product.id)}
                  </td>
                  <td className={documentNumberCellClasses}>
                    {formatDocumentPrice(product.salesPriceKobo)}
                    {!sharedPackageType && ` per ${product.packageType}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {products.length === 0 && <p className="mt-4 text-center">There are no active products to list.</p>}
        <ol className="mt-4 flex list-decimal flex-col gap-1.5 pl-5">
          <li>
            We remain committed to serving our customers with quality products at affordable prices. Prices are
            effective from {displayedDate}, 00:00 hours. We regret any inconvenience and thank you for your continued
            patronage.
          </li>
          <li>All feeds are available for immediate pick up.</li>
          <li>
            All prices above are subject to change without prior notice and shall be valid as of the payment date.
          </li>
        </ol>
      </PrintDocument>
    </div>
  );
}
