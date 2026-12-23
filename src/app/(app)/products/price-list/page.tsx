import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import {
  documentCellClasses,
  documentNumberCellClasses,
  documentTableClasses,
  PrintDocument,
} from "@/components/print-document";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { businessToday, formatIsoDate, parseIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { formatPackageType, formatProductCode } from "@/lib/products";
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

      <PrintDocument company={company} title={`Price list effective from ${formatIsoDate(effectiveDate)}`}>
        <table className={documentTableClasses}>
          <thead>
            <tr>
              <th scope="col" className={documentCellClasses}>S/N</th>
              <th scope="col" className={documentCellClasses}>Product</th>
              <th scope="col" className={documentCellClasses}>Code</th>
              <th scope="col" className={documentCellClasses}>Sold per</th>
              <th scope="col" className={documentNumberCellClasses}>Price</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product, index) => (
              <tr key={product.id} className="break-inside-avoid">
                <td className={documentCellClasses}>{index + 1}</td>
                <td className={documentCellClasses}>{product.name}</td>
                <td className={documentCellClasses}>{product.feedCode ?? formatProductCode(product.id)}</td>
                <td className={documentCellClasses}>{formatPackageType(product.packageType)}</td>
                <td className={documentNumberCellClasses}>{formatKobo(product.salesPriceKobo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && <p className="text-center text-sm">There are no active products to list.</p>}
        <p className="text-sm">Prices can change without notice. The price on the day of payment applies.</p>
      </PrintDocument>
    </div>
  );
}
