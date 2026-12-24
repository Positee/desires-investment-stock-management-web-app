import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { DayHeadingRow } from "@/components/ui/day-heading-row";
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
import { formatBusinessDateTime, formatBusinessTime, formatIsoDate, toBusinessDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { readReportRange } from "@/lib/reports";
import { formatSaleNumber } from "@/lib/sales";
import { requireSuperAdmin } from "@/lib/session";
import { getSalesReport } from "../queries";
import { ReportPage } from "../report-page";

export const metadata: Metadata = { title: "Sales report" };

export const instant = false;

export default async function SalesReportPage({ searchParams }: PageProps<"/reports/sales">) {
  await requireSuperAdmin();
  const params = await searchParams;
  const range = readReportRange(params.from, params.to);
  const { rows, summary } = await getSalesReport(range);

  return (
    <ReportPage
      kind="sales"
      title="Sales report"
      description="Completed sales."
      range={range}
      isEmpty={rows.length === 0}
      stats={[
        { label: "Sales", value: rows.length.toLocaleString("en-NG") },
        { label: "Transport", value: formatKobo(summary.transportKobo) },
        { label: "Sales total", value: formatKobo(summary.totalKobo) },
        { label: "Collected", value: formatKobo(summary.amountPaidKobo) },
        { label: "Outstanding", value: formatKobo(summary.amountDueKobo) },
        ...(summary.creditKobo > 0 ? [{ label: "Credit", value: formatKobo(summary.creditKobo) }] : []),
        ...(summary.creditClearedKobo > 0
          ? [{ label: "Credit settled", value: formatKobo(summary.creditClearedKobo) }]
          : []),
        ...(summary.writtenOffKobo > 0 ? [{ label: "Written off", value: formatKobo(summary.writtenOffKobo) }] : []),
      ]}
    >
      <thead className={tableHeadClasses}>
        <tr>
          <th scope="col" className={headerCellClasses}>Sale</th>
          <th scope="col" className={headerCellClasses}>Time</th>
          <th scope="col" className={headerCellClasses}>Customer</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Items</th>
          <th scope="col" className={headerCellClasses}>Items bought</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Transport</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Paid</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Due</th>
        </tr>
      </thead>
      <tbody className={tableBodyClasses}>
        {rows.map((row, index) => (
          <Fragment key={row.id}>
            {row.saleDate !== rows[index - 1]?.saleDate && (
              <DayHeadingRow label={formatIsoDate(row.saleDate)} columnCount={9} />
            )}
            <tr className={tableRowClasses}>
              <td className={primaryCellClasses}>
                <Link href={`/sales/${row.id}`} className={`font-medium whitespace-nowrap ${rowLinkClasses}`}>
                  {formatSaleNumber(row.id)}
                </Link>
              </td>
              <td data-label="Time" className={cellClasses}>
                {toBusinessDate(row.createdAt) === row.saleDate
                  ? formatBusinessTime(row.createdAt)
                  : `Recorded ${formatBusinessDateTime(row.createdAt)}`}
              </td>
              <td data-label="Customer" className={cellClasses}>{row.customerName}</td>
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
                  {row.writtenOffKobo > 0 && (
                    <span className="block text-xs text-brand-brown">{formatKobo(row.writtenOffKobo)} written off</span>
                  )}
                </span>
              </td>
            </tr>
          </Fragment>
        ))}
      </tbody>
    </ReportPage>
  );
}
