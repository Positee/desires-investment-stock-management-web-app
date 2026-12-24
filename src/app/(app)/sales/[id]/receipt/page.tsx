import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AttentionLine } from "@/components/attention-line";
import { PrintButton } from "@/components/print-button";
import {
  DocumentParty,
  documentCellClasses,
  documentIndexHeaderClasses,
  documentNumberCellClasses,
  documentTableClasses,
  DocumentTitle,
  PrintDocument,
} from "@/components/print-document";
import { COMPANY_SLOGAN, DOCUMENT_SIGNATORY } from "@/lib/company";
import { formatBasisPoints, formatDocumentAmount, formatDocumentPrice } from "@/lib/money";
import { formatQuantity } from "@/lib/products";
import { formatReceiptNumber } from "@/lib/sales";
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

  const [firstItem] = sale.items;
  const hasOnePackageType = sale.items.every((item) => item.packageType === firstItem.packageType);
  const totalQuantity = sale.items.reduce((sum, item) => sum + item.quantity, 0);
  const totals = [
    { label: "Total", value: formatDocumentAmount(sale.totalKobo) },
    { label: "Amount paid", value: formatDocumentAmount(sale.amountPaidKobo) },
    { label: "Amount due", value: formatDocumentAmount(sale.amountDueKobo) },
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

      <PrintDocument company={company}>
        <DocumentParty
          date={sale.saleDate}
          name={sale.customerName}
          address={sale.customerAddress}
          phone={sale.customerPhone}
        >
          <AttentionLine />
        </DocumentParty>
        <DocumentTitle
          title={`Receipt No: ${formatReceiptNumber(sale.saleDate, sale.dailySequence)}`}
          intro="Sales receipt for the products listed below."
          isVoided={sale.status === "voided"}
        />
        <div className="overflow-x-auto print:overflow-visible">
          <table className={documentTableClasses}>
            <thead>
              <tr>
                <th scope="col" className={documentIndexHeaderClasses}>S/N</th>
                <th scope="col" className={documentCellClasses}>Product</th>
                <th scope="col" className={documentNumberCellClasses}>Price (₦)</th>
                <th scope="col" className={documentNumberCellClasses}>Qty</th>
                <th scope="col" className={documentNumberCellClasses}>Ext-Price (₦)</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item, index) => (
                <tr key={item.id}>
                  <td className={documentNumberCellClasses}>{index + 1}</td>
                  <td className={documentCellClasses}>{item.productName}</td>
                  <td className={documentNumberCellClasses}>{formatDocumentPrice(item.unitPriceKobo)}</td>
                  <td className={documentNumberCellClasses}>{formatQuantity(item.quantity, item.packageType)}</td>
                  <td className={documentNumberCellClasses}>{formatDocumentAmount(item.lineTotalKobo)}</td>
                </tr>
              ))}
              <tr className="font-bold">
                <td className={documentCellClasses} />
                <td className={`${documentCellClasses} text-center`}>Feed Totals</td>
                <td className={documentCellClasses} />
                <td className={documentNumberCellClasses}>
                  {hasOnePackageType && formatQuantity(totalQuantity, firstItem.packageType)}
                </td>
                <td className={documentNumberCellClasses}>{formatDocumentAmount(sale.subtotalKobo)}</td>
              </tr>
              {sale.discountKobo > 0 && (
                <tr>
                  <td className={documentCellClasses} />
                  <td className={documentCellClasses}>Discount ({formatBasisPoints(sale.discountBasisPoints)})</td>
                  <td className={documentCellClasses} />
                  <td className={documentCellClasses} />
                  <td className={documentNumberCellClasses}>−{formatDocumentAmount(sale.discountKobo)}</td>
                </tr>
              )}
              {sale.transportKobo > 0 && (
                <tr>
                  <td className={documentCellClasses} />
                  <td className={documentCellClasses}>Transport charges</td>
                  <td className={documentNumberCellClasses}>{formatDocumentPrice(sale.transportRateKobo)}</td>
                  <td className={documentNumberCellClasses}>
                    {formatQuantity(totalQuantity, hasOnePackageType ? firstItem.packageType : "item")}
                  </td>
                  <td className={documentNumberCellClasses}>{formatDocumentAmount(sale.transportKobo)}</td>
                </tr>
              )}
              {totals.map((total) => (
                <tr key={total.label}>
                  <th scope="row" colSpan={4} className={documentNumberCellClasses}>{total.label}</th>
                  <td className={`${documentNumberCellClasses} md:text-[12pt] print:text-[12pt]`}>{total.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-5">Thank you for your business!</p>
        <div className="mt-6 break-inside-avoid">
          <p className="font-bold">{DOCUMENT_SIGNATORY.initials}</p>
          <p>{DOCUMENT_SIGNATORY.name}</p>
          <p>
            {DOCUMENT_SIGNATORY.role} ({DOCUMENT_SIGNATORY.phone})
          </p>
        </div>
        <p className="mt-16 text-center text-[9pt] italic">… {COMPANY_SLOGAN}</p>
      </PrintDocument>
    </div>
  );
}
