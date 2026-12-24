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
import { formatIsoDate } from "@/lib/dates";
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
        { label: "Total", value: formatKobo(summary.totalKobo) },
        { label: "Paid", value: formatKobo(summary.amountPaidKobo) },
        { label: "Due", value: formatKobo(summary.amountDueKobo) },
      ]}
    >
      <thead className={tableHeadClasses}>
        <tr>
          <th scope="col" className={headerCellClasses}>Purchase</th>
          <th scope="col" className={headerCellClasses}>Date</th>
          <th scope="col" className={headerCellClasses}>Supplier</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Products</th>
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
              <Link href={`/purchases/${row.id}`} className={`font-medium ${rowLinkClasses}`}>
                {formatPurchaseReference(row.id)}
              </Link>
            </td>
            <td data-label="Date" className={`${cellClasses} whitespace-nowrap`}>{formatIsoDate(row.purchaseDate)}</td>
            <td data-label="Supplier" className={cellClasses}>{row.supplierName}</td>
            <td data-label="Products" className={numberCellClasses}>{row.itemCount}</td>
            <td data-label="Transport" className={numberCellClasses}>{formatKobo(row.transportKobo)}</td>
            <td data-label="Total" className={numberCellClasses}>{formatKobo(row.totalKobo)}</td>
            <td data-label="Paid" className={numberCellClasses}>{formatKobo(row.amountPaidKobo)}</td>
            <td data-label="Due" className={numberCellClasses}>{formatKobo(row.amountDueKobo)}</td>
          </tr>
        ))}
      </tbody>
    </ReportPage>
  );
}
