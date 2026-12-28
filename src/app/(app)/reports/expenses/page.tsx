import type { Metadata } from "next";
import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableFootClasses,
  tableFootRowClasses,
  tableHeadClasses,
  tableRowClasses,
} from "@/components/ui/table-styles";
import { formatIsoDate } from "@/lib/dates";
import { expenseTypeLabel, formatExpenseQuantity, formatExpenseReference } from "@/lib/expenses";
import { formatKobo } from "@/lib/money";
import { readReportRange } from "@/lib/reports";
import { requireSuperAdmin } from "@/lib/session";
import { getExpensesReport } from "../../expenses/queries";
import { ReportPage } from "../report-page";

export const metadata: Metadata = { title: "Expenses report" };
export const instant = false;

export default async function ExpensesReportPage({ searchParams }: PageProps<"/reports/expenses">) {
  await requireSuperAdmin();
  const params = await searchParams;
  const range = readReportRange(params.from, params.to);
  const { rows, byType, totalKobo } = await getExpensesReport(range);
  const largest = byType[0];

  return (
    <ReportPage
      kind="expenses"
      title="Expenses report"
      description="Everything paid out, by recipient and expense type."
      range={range}
      isEmpty={rows.length === 0}
      stats={[
        { label: "Expenses", value: rows.length.toLocaleString("en-NG") },
        { label: "Total spent", value: formatKobo(totalKobo) },
        { label: "Largest type", value: largest ? expenseTypeLabel(largest.expenseType) : "—" },
        { label: "Largest type total", value: largest ? formatKobo(largest.totalKobo) : "—" },
      ]}
    >
      <thead className={tableHeadClasses}>
        <tr>
          <th scope="col" className={headerCellClasses}>Expense</th>
          <th scope="col" className={headerCellClasses}>Recipient</th>
          <th scope="col" className={headerCellClasses}>Type</th>
          <th scope="col" className={headerCellClasses}>Description</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Qty</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Rate</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
        </tr>
      </thead>
      <tbody className={tableBodyClasses}>
        {rows.map((row) => (
          <tr key={row.id} className={tableRowClasses}>
            <td className={`${primaryCellClasses} whitespace-nowrap`}>
              <span className="font-medium">{formatExpenseReference(row.id)}</span>
              <span className="block text-xs text-brand-brown">{formatIsoDate(row.expenseDate)}</span>
            </td>
            <td data-label="Recipient" className={`${cellClasses} font-medium`}>{row.recipient}</td>
            <td data-label="Type" className={`${cellClasses} whitespace-nowrap`}>{expenseTypeLabel(row.expenseType)}</td>
            <td data-label="Description" className={`${cellClasses} text-brand-brown`}>{row.description ?? "—"}</td>
            <td data-label="Qty" className={numberCellClasses}>{formatExpenseQuantity(row.quantity)}</td>
            <td data-label="Rate" className={numberCellClasses}>{formatKobo(row.rateKobo)}</td>
            <td data-label="Total" className={`${numberCellClasses} font-semibold`}>{formatKobo(row.totalKobo)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot className={tableFootClasses}>
        <tr className={`${tableFootRowClasses} font-semibold`}>
          <td className="px-4 py-3" colSpan={6}>Total ({byType.length} expense {byType.length === 1 ? "type" : "types"})</td>
          <td className={numberCellClasses}>{formatKobo(totalKobo)}</td>
        </tr>
      </tfoot>
    </ReportPage>
  );
}
