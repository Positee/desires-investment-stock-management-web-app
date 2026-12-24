import type { Metadata } from "next";
import Link from "next/link";
import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  rowLinkClasses,
  tableBodyClasses,
  tableHeadClasses,
  tableRowClasses,
} from "@/components/ui/table-styles";
import { formatBusinessDateTime, formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { readReportRange } from "@/lib/reports";
import { formatPurchaseReference } from "@/lib/purchases";
import { requireSuperAdmin } from "@/lib/session";
import { getPurchasesReport } from "../queries";
import { ReportPage } from "../report-page";

export const metadata: Metadata = { title: "Purchases report" };

export const instant = false;

export default async function PurchasesReportPage({ searchParams }: PageProps<"/reports/purchases">) {
  await requireSuperAdmin();
  const params = await searchParams;
  const range = readReportRange(params.from, params.to);
  const { rows, summary } = await getPurchasesReport(range);

  return (
    <ReportPage
      kind="purchases"
      title="Purchases report"
      description="Supplies received."
      range={range}
      isEmpty={rows.length === 0}
      stats={[
        { label: "Purchases", value: rows.length.toLocaleString("en-NG") },
        { label: "Transport", value: formatKobo(summary.transportKobo) },
        { label: "Purchase total", value: formatKobo(summary.totalKobo) },
        { label: "Paid", value: formatKobo(summary.amountPaidKobo) },
        { label: "Outstanding", value: formatKobo(summary.amountDueKobo) },
        ...(summary.creditKobo > 0 ? [{ label: "Credit", value: formatKobo(summary.creditKobo) }] : []),
        ...(summary.creditClearedKobo > 0
          ? [{ label: "Credit settled", value: formatKobo(summary.creditClearedKobo) }]
          : []),
      ]}
    >
      <thead className={tableHeadClasses}>
        <tr>
          <th scope="col" className={headerCellClasses}>Purchase</th>
          <th scope="col" className={headerCellClasses}>Date</th>
          <th scope="col" className={headerCellClasses}>Supplier</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Items</th>
          <th scope="col" className={headerCellClasses}>Items bought</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Transport</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Paid</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Due</th>
        </tr>
      </thead>
      <tbody className={tableBodyClasses}>
        {rows.map((row) => (
          <tr key={row.id} className={tableRowClasses}>
            <td className={primaryCellClasses}>
              <Link href={`/purchases/${row.id}`} className={`font-medium whitespace-nowrap ${rowLinkClasses}`}>
                {formatPurchaseReference(row.id)}
              </Link>
            </td>
            <td data-label="Date" className={cellClasses}>
              <span className="max-md:text-right">
                {formatIsoDate(row.purchaseDate)}
                <span className="block text-xs text-brand-brown md:max-w-28">Recorded {formatBusinessDateTime(row.createdAt)}</span>
              </span>
            </td>
            <td data-label="Supplier" className={cellClasses}>{row.supplierName}</td>
            <td data-label="Items" className={numberCellClasses}>{row.itemCount}</td>
            <td data-label="Items bought" className={`${cellClasses} md:min-w-36 max-md:text-right`}>{row.itemsList}</td>
            <td data-label="Transport" className={numberCellClasses}>{formatKobo(row.transportKobo)}</td>
            <td data-label="Total" className={numberCellClasses}>{formatKobo(row.totalKobo)}</td>
            <td data-label="Paid" className={numberCellClasses}>{formatKobo(row.amountPaidKobo)}</td>
            <td data-label="Due" className={numberCellClasses}>
              <span>
                {formatKobo(row.amountDueKobo)}
                {row.creditKobo > 0 && (
                  <span className="block text-xs text-status-warning">{formatKobo(row.creditKobo)} credit</span>
                )}
                {row.creditClearedKobo > 0 && (
                  <span className="block text-xs text-brand-brown">
                    {formatKobo(row.creditClearedKobo)} credit settled
                  </span>
                )}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </ReportPage>
  );
}
