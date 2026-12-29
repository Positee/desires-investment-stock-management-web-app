import { DateRangeForm } from "@/components/date-range-form";
import { PeriodNav } from "@/components/period-nav";
import {
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableRowClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { formatQuantity } from "@/lib/products";
import type { ReportRange } from "@/lib/reports";

type SupplierActivityProps = {
  supplierId: number;
  range: ReportRange;
  purchases: {
    boughtKobo: number;
    paidKobo: number;
    dueKobo: number;
    creditKobo: number;
    creditClearedKobo: number;
    purchaseCount: number;
  };
  sales: {
    saleCount: number;
    soldKobo: number;
    products: { id: number; name: string; packageType: string; quantity: number; soldKobo: number }[];
  } | null;
};

const headingClasses = "font-heading text-xs tracking-[0.15em] text-brand-brown uppercase";

function Figures({ figures }: { figures: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-6">
      {figures.map((figure) => (
        <div key={figure.label}>
          <dt className="text-sm text-brand-brown">{figure.label}</dt>
          <dd className="mt-1 font-heading text-2xl tabular-nums">{figure.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SupplierActivity({ supplierId, range, purchases, sales }: SupplierActivityProps) {
  const path = `/suppliers/${supplierId}`;
  const purchaseFigures = [
    { label: "Total bought", value: formatKobo(purchases.boughtKobo) },
    { label: "Paid on these purchases", value: formatKobo(purchases.paidKobo) },
    { label: "Still owed on these purchases", value: formatKobo(purchases.dueKobo) },
    ...[
      { label: "Your credit", kobo: purchases.creditKobo },
      { label: "Credit settled", kobo: purchases.creditClearedKobo },
    ]
      .filter(({ kobo }) => kobo > 0)
      .map(({ label, kobo }) => ({ label, value: formatKobo(kobo) })),
    { label: "Purchases", value: purchases.purchaseCount.toLocaleString("en-NG") },
  ];

  return (
    <section
      aria-labelledby="supplier-activity-heading"
      className="flex flex-col gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="supplier-activity-heading" className={headingClasses}>
            {sales ? "Purchases and sales in a period" : "Purchases in a period"}
          </h2>
          <p className="mt-1 text-sm text-brand-brown">
            Dated {formatIsoDate(range.from)} to {formatIsoDate(range.to)}
          </p>
        </div>
        <PeriodNav path={path} range={range} />
      </div>
      <DateRangeForm action={path} range={range} submitLabel="Show period" />

      <div className="flex flex-col gap-4 border-t border-brand-espresso/10 pt-6">
        <h3 className="font-medium">Purchases from them</h3>
        <Figures figures={purchaseFigures} />
      </div>

      {sales && (
        <div className="flex flex-col gap-4 border-t border-brand-espresso/10 pt-6">
          <div>
            <h3 className="font-medium">Sales of their products</h3>
            <p className="mt-1 text-sm text-brand-brown">
              Every sale of the products they supply or have sold to you, before discounts and transport. A product you
              also buy from another supplier counts in full for both.
            </p>
          </div>
          <Figures
            figures={[
              { label: "Total sold", value: formatKobo(sales.soldKobo) },
              { label: "Sales", value: sales.saleCount.toLocaleString("en-NG") },
            ]}
          />
          {sales.products.length > 0 && (
            <div className={tableWrapperClasses}>
              <table className={tableClasses}>
                <thead className={tableHeadClasses}>
                  <tr>
                    <th scope="col" className={headerCellClasses}>Product</th>
                    <th scope="col" className={`${headerCellClasses} text-right`}>Quantity sold</th>
                    <th scope="col" className={`${headerCellClasses} text-right`}>Sales</th>
                  </tr>
                </thead>
                <tbody className={tableBodyClasses}>
                  {sales.products.map((product) => (
                    <tr key={product.id} className={tableRowClasses}>
                      <td className={`${primaryCellClasses} font-medium`}>{product.name}</td>
                      <td data-label="Quantity sold" className={numberCellClasses}>
                        {formatQuantity(product.quantity, product.packageType)}
                      </td>
                      <td data-label="Sales" className={numberCellClasses}>{formatKobo(product.soldKobo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
