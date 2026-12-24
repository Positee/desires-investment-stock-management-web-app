import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ExportMenu } from "@/components/export-menu";
import {
  DocumentParty,
  documentCellClasses,
  documentIndexHeaderClasses,
  documentNumberCellClasses,
  documentTableClasses,
  DocumentTitle,
  PrintDocument,
} from "@/components/print-document";
import { formatDocumentAmount, formatDocumentPrice, formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { formatQuantity } from "@/lib/products";
import { formatPurchaseReference } from "@/lib/purchases";
import { getCurrentUser } from "@/lib/session";
import { getCompanyDetails } from "../../../settings/company/queries";
import { getPurchase } from "../../queries";

export const metadata: Metadata = { title: "Purchase order" };

export const instant = false;

export default async function PurchaseOrderPage({ params }: PageProps<"/purchases/[id]/order">) {
  const { role } = await getCurrentUser();
  const purchaseId = Number((await params).id);
  if (!Number.isSafeInteger(purchaseId) || purchaseId < 1) notFound();

  const [purchase, company] = await Promise.all([
    getPurchase(purchaseId, { includeUnitPrices: role === ROLES.superAdmin }),
    getCompanyDetails(),
  ]);
  if (!purchase) notFound();

  const labelColumns = purchase.pricedItems ? 4 : 2;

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
        <ExportMenu path={`/api/purchases/${purchase.id}/order`} />
      </div>

      <PrintDocument company={company}>
        <DocumentParty
          date={purchase.purchaseDate}
          name={purchase.supplierName}
          address={purchase.supplierAddress}
          phone={purchase.supplierPhone}
        />
        <DocumentTitle
          title={`Purchase order No: ${formatPurchaseReference(purchase.id)}`}
          intro="Purchase order for the products listed below."
          isVoided={purchase.status === "voided"}
        />
        <div className="overflow-x-auto print:overflow-visible">
          <table className={documentTableClasses}>
            <thead>
              <tr>
                <th scope="col" className={documentIndexHeaderClasses}>S/N</th>
                <th scope="col" className={documentCellClasses}>Product</th>
                {purchase.pricedItems && (
                  <th scope="col" className={documentNumberCellClasses}>Price (₦)</th>
                )}
                <th scope="col" className={documentNumberCellClasses}>Qty</th>
                {purchase.pricedItems && (
                  <th scope="col" className={documentNumberCellClasses}>Ext-Price (₦)</th>
                )}
              </tr>
            </thead>
            <tbody>
              {purchase.items.map((item, index) => (
                <tr key={item.id}>
                  <td className={documentNumberCellClasses}>{index + 1}</td>
                  <td className={documentCellClasses}>{item.productName}</td>
                  {purchase.pricedItems && (
                    <td className={documentNumberCellClasses}>
                      {formatDocumentPrice(purchase.pricedItems[index].unitPriceKobo)}
                    </td>
                  )}
                  <td className={documentNumberCellClasses}>{formatQuantity(item.quantity, item.packageType)}</td>
                  {purchase.pricedItems && (
                    <td className={documentNumberCellClasses}>
                      {formatDocumentAmount(purchase.pricedItems[index].lineTotalKobo)}
                    </td>
                  )}
                </tr>
              ))}
              {purchase.transportKobo > 0 && (
                <>
                  <tr>
                    <th scope="row" colSpan={labelColumns} className={documentNumberCellClasses}>Products total</th>
                    <td className={documentNumberCellClasses}>
                      {formatKobo(purchase.totalKobo - purchase.transportKobo)}
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" colSpan={labelColumns} className={documentNumberCellClasses}>
                      Transport charges ({formatKobo(purchase.transportRateKobo)} per item)
                    </th>
                    <td className={documentNumberCellClasses}>{formatKobo(purchase.transportKobo)}</td>
                  </tr>
                </>
              )}
              <tr>
                <th scope="row" colSpan={labelColumns} className={documentNumberCellClasses}>Total cost</th>
                <td className={`${documentNumberCellClasses} md:text-[12pt] print:text-[12pt]`}>{formatKobo(purchase.totalKobo)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4">Amount paid: {formatKobo(purchase.amountPaidKobo)}</p>
        <p>Amount due: {formatKobo(purchase.amountDueKobo)}</p>
        {purchase.creditKobo > 0 && <p>Our credit with you: {formatKobo(purchase.creditKobo)}</p>}
        {purchase.creditClearedKobo > 0 && <p>Credit settled: {formatKobo(purchase.creditClearedKobo)}</p>}
        <p className="mt-4">Recorded by {purchase.recordedBy}.</p>
      </PrintDocument>
    </div>
  );
}
