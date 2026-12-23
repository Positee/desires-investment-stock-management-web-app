import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import {
  DocumentParty,
  documentCellClasses,
  documentNumberCellClasses,
  documentTableClasses,
  PrintDocument,
} from "@/components/print-document";
import { formatIsoDate } from "@/lib/dates";
import { formatBasisPoints, formatKobo } from "@/lib/money";
import { formatQuantity } from "@/lib/products";
import { formatSaleNumber } from "@/lib/sales";
import { getCurrentUser } from "@/lib/session";
import { getCompanyDetails } from "../../../settings/company/queries";
import { getSale } from "../../queries";

export const metadata: Metadata = { title: "Receipt" };

export const instant = false;

export default async function ReceiptPage({ params }: PageProps<"/sales/[id]/receipt">) {
  await getCurrentUser();
  const saleId = Number((await params).id);
  if (!Number.isSafeInteger(saleId) || saleId < 1) notFound();

  const [sale, company] = await Promise.all([getSale(saleId), getCompanyDetails()]);
  if (!sale) notFound();

  const totals = [
    ...(sale.discountKobo > 0
      ? [
          { label: "Subtotal", value: formatKobo(sale.subtotalKobo) },
          { label: `Discount (${formatBasisPoints(sale.discountBasisPoints)})`, value: `−${formatKobo(sale.discountKobo)}` },
        ]
      : []),
    { label: "Total", value: formatKobo(sale.totalKobo) },
    { label: "Amount paid", value: formatKobo(sale.amountPaidKobo) },
    { label: "Amount due", value: formatKobo(sale.amountDueKobo) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/sales/${saleId}`}
          className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to sale
        </Link>
        <PrintButton />
      </div>

      <PrintDocument
        company={company}
        title={`Sales receipt ${formatSaleNumber(sale.id)}`}
        isVoided={sale.status === "voided"}
      >
        <DocumentParty
          label="Sold to"
          date={formatIsoDate(sale.saleDate)}
          name={sale.customerName}
          address={sale.customerAddress}
          phone={sale.customerPhone}
        />
        <table className={documentTableClasses}>
          <thead>
            <tr>
              <th scope="col" className={documentCellClasses}>S/N</th>
              <th scope="col" className={documentCellClasses}>Product</th>
              <th scope="col" className={documentNumberCellClasses}>Unit price</th>
              <th scope="col" className={documentNumberCellClasses}>Quantity</th>
              <th scope="col" className={documentNumberCellClasses}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {sale.items.map((item, index) => (
              <tr key={item.id} className="break-inside-avoid">
                <td className={documentCellClasses}>{index + 1}</td>
                <td className={documentCellClasses}>{item.productName}</td>
                <td className={documentNumberCellClasses}>{formatKobo(item.unitPriceKobo)}</td>
                <td className={documentNumberCellClasses}>{formatQuantity(item.quantity, item.packageType)}</td>
                <td className={documentNumberCellClasses}>{formatKobo(item.lineTotalKobo)}</td>
              </tr>
            ))}
            {totals.map((total) => (
              <tr key={total.label} className="break-inside-avoid font-bold">
                <th scope="row" colSpan={4} className={documentNumberCellClasses}>{total.label}</th>
                <td className={documentNumberCellClasses}>{total.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm">Served by {sale.recordedBy}. Thank you for your business.</p>
      </PrintDocument>
    </div>
  );
}
