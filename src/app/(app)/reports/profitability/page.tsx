import type { Metadata } from "next";
import { formatKobo } from "@/lib/money";
import { formatQuantity, type PackageType } from "@/lib/products";
import { requireSuperAdmin } from "@/lib/session";
import { ReportPage, ReportSummary, ReportTable } from "../report-ui";
import { getProfitabilityReport } from "../queries";

export const metadata: Metadata = { title: "Profitability report" };
export const instant = false;
type Props = { searchParams: Promise<{ from?: string; to?: string }> };
export default async function ProfitabilityReportPage({ searchParams }: Props) {
  await requireSuperAdmin();
  const { from, to } = await searchParams;
  const rows = await getProfitabilityReport(from, to);
  const totals = rows.reduce((all, row) => ({ quantity: all.quantity + row.quantity, revenue: all.revenue + row.revenue, cost: all.cost + row.cost, profit: all.profit + row.profit }), { quantity: 0, revenue: 0, cost: 0, profit: 0 });
  const csvRows = rows.map((row) => ({ Product: row.name, Quantity: row.quantity, Revenue: (row.revenue / 100).toFixed(2), "Cost of goods": (row.cost / 100).toFixed(2), GrossProfit: (row.profit / 100).toFixed(2) }));
  return <ReportPage title="Profitability report" description="Revenue and gross profit by product from completed sales." from={from} to={to} rows={csvRows}>
    <ReportSummary items={[{ label: "Units sold", value: totals.quantity.toLocaleString("en-NG") }, { label: "Revenue", value: formatKobo(totals.revenue) }, { label: "Cost of goods", value: formatKobo(totals.cost) }, { label: "Gross profit", value: formatKobo(totals.profit) }]} />
    <ReportTable headers={["Product", "Quantity sold", "Revenue", "Cost of goods", "Gross profit", "Margin"]} empty={!rows.length}>
      {rows.map((row) => <tr key={row.name}><td className="px-4 py-3 font-medium">{row.name}</td><td className="px-4 py-3 text-right">{formatQuantity(row.quantity, row.packageType as PackageType)}</td><td className="px-4 py-3 text-right">{formatKobo(row.revenue)}</td><td className="px-4 py-3 text-right">{formatKobo(row.cost)}</td><td className="px-4 py-3 text-right">{formatKobo(row.profit)}</td><td className="px-4 py-3 text-right">{row.revenue ? `${((row.profit / row.revenue) * 100).toFixed(1)}%` : "—"}</td></tr>)}
    </ReportTable>
  </ReportPage>;
}
