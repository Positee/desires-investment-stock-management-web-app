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
import { formatBusinessDateTime, formatIsoDate } from "@/lib/dates";
import { formatBasisPoints, formatKobo } from "@/lib/money";
import { formatProductCode, formatQuantity } from "@/lib/products";
import { formatReceiptNumber, formatSaleNumber } from "@/lib/sales";
import { getCurrentUser } from "@/lib/session";
import { getSale } from "../queries";

export const metadata: Metadata = { title: "Sale" };

export const instant = false;

const linkClasses =
  "rounded-md text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange";
const totalsLabelClasses = "px-4 py-2 text-right text-brand-brown max-md:text-left";

export default async function SalePage({ params }: PageProps<"/sales/[id]">) {
  await getCurrentUser();
  const saleId = Number((await params).id);
  if (!Number.isSafeInteger(saleId) || saleId < 1) notFound();

  const sale = await getSale(saleId);
  if (!sale) notFound();

  const stats = [
    { label: "Total", value: formatKobo(sale.totalKobo) },
    { label: "Paid", value: formatKobo(sale.amountPaidKobo) },
    { label: "Due", value: formatKobo(sale.amountDueKobo), isOutstanding: sale.amountDueKobo > 0 },
  ];

  return (
    <div className="flex flex-col gap-8">
      <Link href="/sales" className={`inline-flex items-center gap-2 self-start text-sm font-medium ${linkClasses}`}>
        <ArrowLeft className="size-4" aria-hidden />
        Sales history
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col items-start gap-2">
          {sale.status === "voided" && (
            <span className="inline-flex rounded-full bg-status-error/10 px-2.5 py-0.5 text-xs font-medium text-status-error">
              Voided
            </span>
          )}
          <h1 className="font-heading text-3xl text-brand-espresso">{formatSaleNumber(sale.id)}</h1>
          <p className="text-brand-brown">
            {formatIsoDate(sale.saleDate)} ·{" "}
            <Link href={`/customers/${sale.customerId}`} className={linkClasses}>
              {sale.customerName}
            </Link>
          </p>
        </div>
        <ButtonLink href={`/sales/${sale.id}/receipt`} variant="secondary">
          <Printer className="size-5" aria-hidden />
          Receipt
        </ButtonLink>
      </header>

      <dl className="grid gap-4 sm:grid-cols-3">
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
          aria-labelledby="sale-details-heading"
          className="flex flex-col gap-5 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6"
        >
          <h2 id="sale-details-heading" className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">
            Details
          </h2>
          <dl className="flex flex-col gap-4">
            <div>
              <dt className="text-sm text-brand-brown">Sale date</dt>
              <dd className="font-medium">{formatIsoDate(sale.saleDate)}</dd>
            </div>
            <div>
              <dt className="text-sm text-brand-brown">Receipt number</dt>
              <dd className="font-medium">{formatReceiptNumber(sale.saleDate, sale.dailySequence)}</dd>
            </div>
            <div>
              <dt className="text-sm text-brand-brown">Customer</dt>
              <dd className="font-medium">
                <Link href={`/customers/${sale.customerId}`} className={linkClasses}>
                  {sale.customerName}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-brand-brown">Recorded</dt>
              <dd>
                {formatBusinessDateTime(sale.createdAt)} by {sale.recordedBy}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="sale-items-heading" className="flex min-w-0 flex-col gap-4">
          <h2 id="sale-items-heading" className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">
            Items
          </h2>
          <div className={tableWrapperClasses}>
            <table className={`${tableClasses} md:min-w-xl`}>
              <thead className={tableHeadClasses}>
                <tr>
                  <th scope="col" className={headerCellClasses}>Product</th>
                  <th scope="col" className={`${headerCellClasses} text-right`}>Quantity</th>
                  <th scope="col" className={`${headerCellClasses} text-right`}>Unit price</th>
                  <th scope="col" className={`${headerCellClasses} text-right`}>Amount</th>
                </tr>
              </thead>
              <tbody className={tableBodyClasses}>
                {sale.items.map((item) => (
                  <tr key={item.id} className={tableRowClasses}>
                    <td className={primaryCellClasses}>
                      <Link href={`/products/${item.productId}`} className={`font-medium ${linkClasses}`}>
                        {item.productName}
                      </Link>
                      <span className="block text-xs text-brand-brown">{formatProductCode(item.productId)}</span>
                    </td>
                    <td data-label="Quantity" className={`${numberCellClasses} whitespace-nowrap`}>
                      {formatQuantity(item.quantity, item.packageType)}
                    </td>
                    <td data-label="Unit price" className={numberCellClasses}>{formatKobo(item.unitPriceKobo)}</td>
                    <td data-label="Amount" className={`${numberCellClasses} font-medium`}>{formatKobo(item.lineTotalKobo)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className={tableFootClasses}>
                <tr className={tableFootRowClasses}>
                  <th scope="row" colSpan={3} className={`${totalsLabelClasses} pt-3 font-normal`}>
                    Subtotal
                  </th>
                  <td className="px-4 pt-3 pb-2 text-right">{formatKobo(sale.subtotalKobo)}</td>
                </tr>
                <tr className={tableFootRowClasses}>
                  <th scope="row" colSpan={3} className={`${totalsLabelClasses} font-normal`}>
                    Discount{sale.discountBasisPoints > 0 && ` (${formatBasisPoints(sale.discountBasisPoints)})`}
                  </th>
                  <td className="px-4 py-2 text-right">
                    {sale.discountBasisPoints > 0 ? `−${formatKobo(sale.discountKobo)}` : "—"}
                  </td>
                </tr>
                {sale.transportKobo > 0 && (
                  <tr className={tableFootRowClasses}>
                    <th scope="row" colSpan={3} className={`${totalsLabelClasses} font-normal`}>
                      Transport ({formatKobo(sale.transportRateKobo)} per item)
                    </th>
                    <td className="px-4 py-2 text-right">{formatKobo(sale.transportKobo)}</td>
                  </tr>
                )}
                <tr className={tableFootRowClasses}>
                  <th scope="row" colSpan={3} className={`${totalsLabelClasses} pb-3 font-medium text-brand-espresso`}>
                    Total
                  </th>
                  <td className="px-4 pt-2 pb-3 text-right font-heading text-base">{formatKobo(sale.totalKobo)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
