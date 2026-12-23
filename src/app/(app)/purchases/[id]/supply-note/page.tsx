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
import { formatKobo } from "@/lib/money";
import { formatQuantity } from "@/lib/products";
import { formatPurchaseReference } from "@/lib/purchases";
import { getCurrentUser } from "@/lib/session";
import { getCompanyDetails } from "../../../settings/company/queries";
import { getPurchase } from "../../queries";

export const metadata: Metadata = { title: "Supply note" };

export const instant = false;

export default async function SupplyNotePage({ params }: PageProps<"/purchases/[id]/supply-note">) {
  await getCurrentUser();
  const purchaseId = Number((await params).id);
  if (!Number.isSafeInteger(purchaseId) || purchaseId < 1) notFound();

  const [purchase, company] = await Promise.all([getPurchase(purchaseId), getCompanyDetails()]);
  if (!purchase) notFound();

  const totals = [
    { label: "Total cost", value: formatKobo(purchase.totalKobo) },
    { label: "Amount paid", value: formatKobo(purchase.amountPaidKobo) },
    { label: "Amount due", value: formatKobo(purchase.amountDueKobo) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/purchases/${purchaseId}`}
          className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to purchase
        </Link>
        <PrintButton />
      </div>

      <PrintDocument
        company={company}
        title={`Supply note ${formatPurchaseReference(purchase.id)}`}
        isVoided={purchase.status === "voided"}
      >
        <DocumentParty
          label="Received from"
          date={formatIsoDate(purchase.purchaseDate)}
          name={purchase.supplierName}
          address={purchase.supplierAddress}
          phone={purchase.supplierPhone}
        />
        <table className={documentTableClasses}>
          <thead>
            <tr>
              <th scope="col" className={documentCellClasses}>S/N</th>
              <th scope="col" className={documentCellClasses}>Product</th>
              <th scope="col" className={documentNumberCellClasses}>Quantity received</th>
            </tr>
          </thead>
          <tbody>
            {purchase.items.map((item, index) => (
              <tr key={item.id} className="break-inside-avoid">
                <td className={documentCellClasses}>{index + 1}</td>
                <td className={documentCellClasses}>{item.productName}</td>
                <td className={documentNumberCellClasses}>{formatQuantity(item.quantity, item.packageType)}</td>
              </tr>
            ))}
            {totals.map((total) => (
              <tr key={total.label} className="break-inside-avoid font-bold">
                <th scope="row" colSpan={2} className={documentNumberCellClasses}>{total.label}</th>
                <td className={documentNumberCellClasses}>{total.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm">Recorded by {purchase.recordedBy}.</p>
      </PrintDocument>
    </div>
  );
}
