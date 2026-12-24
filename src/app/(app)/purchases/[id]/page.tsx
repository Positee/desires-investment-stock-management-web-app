import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import {
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableRowClasses,
  tableWrapperClasses,
  tableFootClasses,
  tableFootRowClasses,
} from "@/components/ui/table-styles";
import { ROLES } from "@/lib/permissions";
import { formatBusinessDateTime, formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { formatProductCode, formatQuantity } from "@/lib/products";
import { formatPurchaseReference } from "@/lib/purchases";
import { getCurrentUser } from "@/lib/session";
import { BalanceHistory } from "../../balance-history";
import { getPurchase, getPurchaseBalanceEntries } from "../queries";
import { PurchaseBalanceActions } from "../purchase-balance-actions";

export const metadata: Metadata = { title: "Purchase" };

export const instant = false;

const linkClasses =
  "rounded-md text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange";

export default async function PurchasePage({ params }: PageProps<"/purchases/[id]">) {
  const isSuperAdmin = (await getCurrentUser()).role === ROLES.superAdmin;
  const purchaseId = Number((await params).id);
  if (!Number.isSafeInteger(purchaseId) || purchaseId < 1) notFound();

  const [purchase, balanceEntries] = await Promise.all([
    getPurchase(purchaseId, { includeUnitPrices: isSuperAdmin }),
    getPurchaseBalanceEntries(purchaseId),
  ]);
  if (!purchase) notFound();

  const stats = [
    { label: "Total cost", value: formatKobo(purchase.totalKobo) },
    { label: "Paid", value: formatKobo(purchase.amountPaidKobo) },
    { label: "Due", value: formatKobo(purchase.amountDueKobo), isOutstanding: purchase.amountDueKobo > 0 },
    ...(purchase.creditKobo > 0
      ? [{ label: "Credit with supplier", value: formatKobo(purchase.creditKobo), isOutstanding: true }]
      : []),
  ];
  const canChangeBalance = isSuperAdmin && purchase.status === "completed";

  return (
    <div className="flex flex-col gap-8">
      <Link href="/purchases" className={`inline-flex items-center gap-2 self-start text-sm font-medium ${linkClasses}`}>
        <ArrowLeft className="size-4" aria-hidden />
        Purchase history
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col items-start gap-2">
          {purchase.status === "voided" && (
            <span className="inline-flex rounded-full bg-status-error/10 px-2.5 py-0.5 text-xs font-medium text-status-error">
              Voided
            </span>
          )}
          <h1 className="font-heading text-3xl text-brand-espresso">{formatPurchaseReference(purchase.id)}</h1>
          <p className="text-brand-brown">
            {formatIsoDate(purchase.purchaseDate)} ·{" "}
            <Link href={`/suppliers/${purchase.supplierId}`} className={linkClasses}>
              {purchase.supplierName}
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {canChangeBalance && <PurchaseBalanceActions purchase={purchase} />}
          <ButtonLink href={`/purchases/${purchase.id}/order`} variant="secondary">
            <Printer className="size-5" aria-hidden />
            Purchase order
          </ButtonLink>
        </div>
      </header>

      <dl className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-3xl border border-brand-espresso/10 bg-surface-white p-5">
            <dt className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">{stat.label}</dt>
            <dd className={`mt-2 font-heading text-2xl tabular-nums ${stat.isOutstanding ? "text-brand-brown" : ""}`}>
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-8 lg:grid-cols-[20rem_1fr] lg:items-start">
        <section
          aria-labelledby="purchase-details-heading"
          className="flex flex-col gap-5 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6"
        >
          <h2
            id="purchase-details-heading"
            className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase"
          >
            Details
          </h2>
          <dl className="flex flex-col gap-4">
            <div>
              <dt className="text-sm text-brand-brown">Date received</dt>
              <dd className="font-medium">{formatIsoDate(purchase.purchaseDate)}</dd>
            </div>
            <div>
              <dt className="text-sm text-brand-brown">Supplier</dt>
              <dd className="font-medium">
                <Link href={`/suppliers/${purchase.supplierId}`} className={linkClasses}>
                  {purchase.supplierName}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-brand-brown">Recorded</dt>
              <dd>
                {formatBusinessDateTime(purchase.createdAt)} by {purchase.recordedBy}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="purchase-items-heading" className="flex min-w-0 flex-col gap-4">
          <h2 id="purchase-items-heading" className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">
            Items received
          </h2>
          <div className={tableWrapperClasses}>
            <table className={`${tableClasses} md:min-w-md`}>
              <thead className={tableHeadClasses}>
                <tr>
                  <th scope="col" className={headerCellClasses}>Product</th>
                  <th scope="col" className={`${headerCellClasses} text-right`}>Quantity received</th>
                  {purchase.pricedItems && (
                    <>
                      <th scope="col" className={`${headerCellClasses} text-right`}>Unit price</th>
                      <th scope="col" className={`${headerCellClasses} text-right`}>Amount</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className={tableBodyClasses}>
                {purchase.items.map((item, index) => (
                  <tr key={item.id} className={tableRowClasses}>
                    <td className={primaryCellClasses}>
                      <Link href={`/products/${item.productId}`} className={`font-medium ${linkClasses}`}>
                        {item.productName}
                      </Link>
                      <span className="block text-xs text-brand-brown">{formatProductCode(item.productId)}</span>
                    </td>
                    <td data-label="Quantity received" className={`${numberCellClasses} whitespace-nowrap`}>
                      {formatQuantity(item.quantity, item.packageType)}
                    </td>
                    {purchase.pricedItems && (
                      <>
                        <td data-label="Unit price" className={numberCellClasses}>
                          {formatKobo(purchase.pricedItems[index].unitPriceKobo)}
                        </td>
                        <td data-label="Amount" className={numberCellClasses}>
                          {formatKobo(purchase.pricedItems[index].lineTotalKobo)}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
              <tfoot className={tableFootClasses}>
                {purchase.transportKobo > 0 && (
                  <>
                    <tr className={tableFootRowClasses}>
                      <th scope="row" colSpan={purchase.pricedItems ? 3 : 1} className="px-4 pt-3 pb-2 text-right font-normal text-brand-brown max-md:text-left">
                        Products
                      </th>
                      <td className="px-4 pt-3 pb-2 text-right">
                        {formatKobo(purchase.totalKobo - purchase.transportKobo)}
                      </td>
                    </tr>
                    <tr className={tableFootRowClasses}>
                      <th scope="row" colSpan={purchase.pricedItems ? 3 : 1} className="px-4 py-2 text-right font-normal text-brand-brown max-md:text-left">
                        Transport ({formatKobo(purchase.transportRateKobo)} per item)
                      </th>
                      <td className="px-4 py-2 text-right">{formatKobo(purchase.transportKobo)}</td>
                    </tr>
                  </>
                )}
                <tr className={tableFootRowClasses}>
                  <th scope="row" colSpan={purchase.pricedItems ? 3 : 1} className="px-4 py-3 text-right font-medium text-brand-espresso max-md:text-left">
                    Total cost
                  </th>
                  <td className="px-4 py-3 text-right font-heading text-base">{formatKobo(purchase.totalKobo)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </div>

      <BalanceHistory
        entries={balanceEntries}
        amountPaidKobo={purchase.amountPaidKobo}
        firstPaymentLabel="Paid when the purchase was recorded"
      />
    </div>
  );
}
