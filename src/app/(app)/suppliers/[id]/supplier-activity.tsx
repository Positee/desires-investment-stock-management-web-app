import Link from "next/link";
import { ShoppingCart, Truck } from "lucide-react";
import { DateRangeForm } from "@/components/date-range-form";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkedRow } from "@/components/ui/linked-row";
import {
  amountDueCellClasses,
  cellClasses,
  desktopOnlyCellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  rowLinkClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { formatPurchaseReference } from "@/lib/purchases";
import { listQuickRanges, type ReportRange } from "@/lib/reports";
import { formatSaleNumber } from "@/lib/sales";

type SupplierPurchaseRow = {
  id: number;
  purchaseDate: string;
  totalKobo: number;
  amountPaidKobo: number;
  amountDueKobo: number;
  creditKobo: number;
  itemCount: number;
  itemsList: string | null;
};

type SupplierSaleRow = {
  id: number;
  saleDate: string;
  customerId: number;
  customerName: string;
  quantity: number;
  revenueKobo: number;
  itemsList: string | null;
};

type SupplierActivityProps = {
  supplierId: number;
  range: ReportRange;
  purchases: {
    rows: SupplierPurchaseRow[];
    summary: {
      purchaseCount: number;
      totalKobo: number;
      amountPaidKobo: number;
      amountDueKobo: number;
      creditKobo: number;
    };
  };
  sales: {
    rows: SupplierSaleRow[];
    summary: {
      saleCount: number;
      quantity: number;
      revenueKobo: number;
    };
  };
};

const sectionHeadingClasses = "font-heading text-xs tracking-[0.15em] text-brand-brown uppercase";

export function SupplierActivity({ supplierId, range, purchases, sales }: SupplierActivityProps) {
  const path = `/suppliers/${supplierId}`;
  const quickRanges = listQuickRanges();
  const currentRange = quickRanges.find(({ from, to }) => from === range.from && to === range.to);
  const figures = [
    { label: "Purchases total", value: formatKobo(purchases.summary.totalKobo) },
    { label: "Paid on purchases", value: formatKobo(purchases.summary.amountPaidKobo) },
    { label: "Still owed", value: formatKobo(purchases.summary.amountDueKobo) },
    ...(purchases.summary.creditKobo > 0
      ? [{ label: "Credit with supplier", value: formatKobo(purchases.summary.creditKobo) }]
      : []),
    { label: "Sales of their products", value: formatKobo(sales.summary.revenueKobo) },
    { label: "Units sold", value: sales.summary.quantity.toLocaleString("en-NG") },
  ];

  return (
    <div className="flex flex-col gap-8">
      <section
        aria-labelledby="supplier-activity-heading"
        className="flex flex-col gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="supplier-activity-heading" className={sectionHeadingClasses}>
              Activity in a period
            </h2>
            <p className="mt-1 text-sm text-brand-brown">
              Purchases and sales dated {formatIsoDate(range.from)} to {formatIsoDate(range.to)}
            </p>
          </div>
          <nav aria-label="Period" className="flex flex-wrap rounded-3xl border border-brand-espresso/20 p-1">
            {quickRanges.map(({ label, from, to }) => (
              <Link
                key={label}
                href={`${path}?${new URLSearchParams({ from, to })}`}
                replace
                scroll={false}
                aria-current={label === currentRange?.label ? "page" : undefined}
                className="rounded-full px-4 py-2 text-sm font-medium text-brand-espresso focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange aria-[current=page]:bg-brand-orange aria-[current=page]:text-brand-black"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-6">
          {figures.map((figure) => (
            <div key={figure.label}>
              <dt className="text-sm text-brand-brown">{figure.label}</dt>
              <dd className="mt-1 font-heading text-2xl tabular-nums">{figure.value}</dd>
            </div>
          ))}
        </dl>
        <DateRangeForm action={path} range={range} submitLabel="Show period" />
      </section>

      <section aria-labelledby="supplier-purchases-period-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="supplier-purchases-period-heading" className={sectionHeadingClasses}>
            Purchases · {formatIsoDate(range.from)} to {formatIsoDate(range.to)}
          </h2>
          <p className="text-sm text-brand-brown">
            {purchases.summary.purchaseCount.toLocaleString("en-NG")} purchase
            {purchases.summary.purchaseCount === 1 ? "" : "s"}
          </p>
        </div>
        {purchases.rows.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No purchases in this period"
            description="Purchases from this supplier in the selected dates will show up here."
            action={<ButtonLink href="/purchases/new">Record a purchase</ButtonLink>}
          />
        ) : (
          <div className={tableWrapperClasses}>
            <table className={`${tableClasses} md:min-w-2xl`}>
              <thead className={tableHeadClasses}>
                <tr>
                  <th scope="col" className={headerCellClasses}>Reference</th>
                  <th scope="col" className={headerCellClasses}>Items</th>
                  <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
                  <th scope="col" className={`${headerCellClasses} text-right`}>Paid</th>
                  <th scope="col" className={`${headerCellClasses} text-right`}>Due</th>
                </tr>
              </thead>
              <tbody className={tableBodyClasses}>
                {purchases.rows.map((purchase) => (
                  <LinkedRow key={purchase.id} href={`/purchases/${purchase.id}`}>
                    <td className={`${primaryCellClasses} font-medium whitespace-nowrap`}>
                      <Link href={`/purchases/${purchase.id}`} className={rowLinkClasses}>
                        {formatPurchaseReference(purchase.id)}
                      </Link>
                      <span className="block text-xs font-normal text-brand-brown">
                        {formatIsoDate(purchase.purchaseDate)}
                      </span>
                    </td>
                    <td data-label="Items" className={`${desktopOnlyCellClasses} text-brand-brown`}>
                      {purchase.itemsList || `${purchase.itemCount} item${purchase.itemCount === 1 ? "" : "s"}`}
                    </td>
                    <td data-label="Total" className={`${numberCellClasses} font-medium`}>
                      {formatKobo(purchase.totalKobo)}
                    </td>
                    <td data-label="Paid" className={numberCellClasses}>
                      {formatKobo(purchase.amountPaidKobo)}
                    </td>
                    <td data-label="Due" className={amountDueCellClasses(purchase.amountDueKobo)}>
                      <span>
                        {purchase.amountDueKobo > 0 ? formatKobo(purchase.amountDueKobo) : "—"}
                        {purchase.creditKobo > 0 && (
                          <span className="block text-xs font-medium text-status-warning">
                            {formatKobo(purchase.creditKobo)} credit
                          </span>
                        )}
                      </span>
                    </td>
                  </LinkedRow>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="supplier-sales-period-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="supplier-sales-period-heading" className={sectionHeadingClasses}>
            Sales of this supplier&apos;s products · {formatIsoDate(range.from)} to {formatIsoDate(range.to)}
          </h2>
          <p className="text-sm text-brand-brown">
            {sales.summary.saleCount.toLocaleString("en-NG")} sale
            {sales.summary.saleCount === 1 ? "" : "s"}
          </p>
        </div>
        {sales.rows.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No sales in this period"
            description="Sales of products supplied by this supplier in the selected dates will show up here."
            action={<ButtonLink href="/sales/new">Record a sale</ButtonLink>}
          />
        ) : (
          <div className={tableWrapperClasses}>
            <table className={`${tableClasses} md:min-w-2xl`}>
              <thead className={tableHeadClasses}>
                <tr>
                  <th scope="col" className={headerCellClasses}>Sale</th>
                  <th scope="col" className={headerCellClasses}>Customer</th>
                  <th scope="col" className={headerCellClasses}>Items</th>
                  <th scope="col" className={`${headerCellClasses} text-right`}>Units</th>
                  <th scope="col" className={`${headerCellClasses} text-right`}>Amount</th>
                </tr>
              </thead>
              <tbody className={tableBodyClasses}>
                {sales.rows.map((sale) => (
                  <LinkedRow key={sale.id} href={`/sales/${sale.id}`}>
                    <td className={`${primaryCellClasses} font-medium whitespace-nowrap`}>
                      <Link href={`/sales/${sale.id}`} className={rowLinkClasses}>
                        {formatSaleNumber(sale.id)}
                      </Link>
                      <span className="block text-xs font-normal text-brand-brown">
                        {formatIsoDate(sale.saleDate)}
                      </span>
                    </td>
                    <td data-label="Customer" className={cellClasses}>
                      <Link href={`/customers/${sale.customerId}`} className={rowLinkClasses}>
                        {sale.customerName}
                      </Link>
                    </td>
                    <td data-label="Items" className={`${desktopOnlyCellClasses} text-brand-brown`}>
                      {sale.itemsList || "—"}
                    </td>
                    <td data-label="Units" className={numberCellClasses}>
                      {sale.quantity.toLocaleString("en-NG")}
                    </td>
                    <td data-label="Amount" className={`${numberCellClasses} font-medium`}>
                      {formatKobo(sale.revenueKobo)}
                    </td>
                  </LinkedRow>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
