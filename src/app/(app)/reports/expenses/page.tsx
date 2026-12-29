import type { Metadata } from "next";
import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableHeadClasses,
  tableRowClasses,
} from "@/components/ui/table-styles";
import { formatIsoDate } from "@/lib/dates";
import { EXPENSE_TYPE_LABELS, formatExpenseQuantity, formatExpenseReference } from "@/lib/expenses";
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
  const { rows, totalKobo } = await getExpensesReport(range);

  return (
    <ReportPage
      kind="expenses"
      title="Expenses report"
      description="Money paid out. Voided expenses are left out."
      range={range}
      isEmpty={rows.length === 0}
      stats={[
        { label: "Expenses", value: rows.length.toLocaleString("en-NG") },
        { label: "Total spent", value: formatKobo(totalKobo) },
      ]}
    >
      <thead className={tableHeadClasses}>
        <tr>
          <th scope="col" className={headerCellClasses}>Expense</th>
          <th scope="col" className={headerCellClasses}>Date</th>
          <th scope="col" className={headerCellClasses}>Recipient</th>
          <th scope="col" className={headerCellClasses}>Type</th>
          <th scope="col" className={headerCellClasses}>Description</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Quantity</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Rate</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
        </tr>
      </thead>
      <tbody className={tableBodyClasses}>
        {rows.map((row) => (
          <tr key={row.id} className={tableRowClasses}>
            <td className={`${primaryCellClasses} font-medium whitespace-nowrap`}>{formatExpenseReference(row.id)}</td>
            <td data-label="Date" className={`${cellClasses} whitespace-nowrap`}>{formatIsoDate(row.expenseDate)}</td>
            <td data-label="Recipient" className={cellClasses}>{row.recipient ?? "—"}</td>
            <td data-label="Type" className={cellClasses}>{EXPENSE_TYPE_LABELS[row.expenseType]}</td>
            <td data-label="Description" className={cellClasses}>{row.description ?? "—"}</td>
            <td data-label="Quantity" className={numberCellClasses}>{formatExpenseQuantity(row.quantity)}</td>
            <td data-label="Rate" className={numberCellClasses}>{formatKobo(row.rateKobo)}</td>
            <td data-label="Total" className={numberCellClasses}>{formatKobo(row.totalKobo)}</td>
          </tr>
        ))}
      </tbody>
    </ReportPage>
  );
}
