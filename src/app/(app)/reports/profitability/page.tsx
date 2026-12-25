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
import { formatKobo } from "@/lib/money";
import { formatQuantity } from "@/lib/products";
import { formatMargin, readReportRange } from "@/lib/reports";
import { requireSuperAdmin } from "@/lib/session";
import { getProfitabilityReport } from "../queries";
import { ReportPage } from "../report-page";

export const metadata: Metadata = { title: "Profitability report" };

export const instant = false;

export default async function ProfitabilityReportPage({ searchParams }: PageProps<"/reports/profitability">) {
  await requireSuperAdmin();
  const params = await searchParams;
  const range = readReportRange(params.from, params.to);
  const { rows, summary } = await getProfitabilityReport(range);

  return (
    <ReportPage
      kind="profitability"
      title="Profitability report"
      description="Product figures are before discounts, which apply to whole sales. Transport is shown on its own and isn't part of the profit."
      range={range}
      isEmpty={rows.length === 0}
      stats={[
        { label: "Sales before discounts", value: formatKobo(summary.salesKobo) },
        { label: "Discounts given", value: formatKobo(summary.discountKobo) },
        { label: "Transport charged", value: formatKobo(summary.transportKobo) },
        { label: "Cost", value: formatKobo(summary.costKobo) },
        { label: "Profit after discounts", value: formatKobo(summary.profitKobo) },
      ]}
    >
      <thead className={tableHeadClasses}>
        <tr>
          <th scope="col" className={headerCellClasses}>Product</th>
          <th scope="col" className={headerCellClasses}>Product code</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Quantity sold</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Sales</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Cost</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Profit before discounts</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Margin</th>
        </tr>
      </thead>
      <tbody className={tableBodyClasses}>
        {rows.map((row) => (
          <tr key={row.id} className={tableRowClasses}>
            <td className={`${primaryCellClasses} font-medium`}>{row.name}</td>
            <td data-label="Product code" className={cellClasses}>{row.feedCode ?? "—"}</td>
            <td data-label="Quantity sold" className={numberCellClasses}>{formatQuantity(row.quantity, row.packageType)}</td>
            <td data-label="Sales" className={numberCellClasses}>{formatKobo(row.salesKobo)}</td>
            <td data-label="Cost" className={numberCellClasses}>{formatKobo(row.costKobo)}</td>
            <td data-label="Profit before discounts" className={numberCellClasses}>{formatKobo(row.profitKobo)}</td>
            <td data-label="Margin" className={numberCellClasses}>{formatMargin(row.profitKobo, row.salesKobo)}</td>
          </tr>
        ))}
      </tbody>
    </ReportPage>
  );
}
