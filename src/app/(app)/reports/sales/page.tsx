import type { Metadata } from "next";
import { formatKobo } from "@/lib/money";
import { requireSuperAdmin } from "@/lib/session";
import { ReportPage, ReportSummary, ReportTable } from "../report-ui";
import { getSalesReport } from "../queries";

export const metadata: Metadata = { title: "Sales report" };
export const instant = false;
type Props = { searchParams: Promise<{ from?: string; to?: string }> };
export default async function SalesReportPage({ searchParams }: Props) {
  await requireSuperAdmin();
  const { from, to } = await searchParams;
  const { rows, summary } = await getSalesReport(from, to);
  const csvRows = rows.map((row) => ({ Date: row.date, Sale: `S-${row.id}`, Customer: row.customer, Items: row.itemCount, Total: (row.total / 100).toFixed(2), Paid: (row.paid / 100).toFixed(2), Due: (row.due / 100).toFixed(2) }));
  return <ReportPage title="Sales report" description="Completed sales and collections for the selected period." from={from} to={to} rows={csvRows}>
    <ReportSummary items={[{ label: "Sales", value: String(summary.count) }, { label: "Sales total", value: formatKobo(summary.total) }, { label: "Collected", value: formatKobo(summary.paid) }, { label: "Outstanding", value: formatKobo(summary.due) }]} />
    <ReportTable headers={["Date", "Sale", "Customer", "Items", "Total", "Paid", "Due"]} empty={!rows.length}>
      {rows.map((row) => <tr key={row.id}><td className="px-4 py-3">{row.date}</td><td className="px-4 py-3">S-{row.id}</td><td className="px-4 py-3">{row.customer}</td><td className="px-4 py-3 text-right">{row.itemCount}</td><td className="px-4 py-3 text-right">{formatKobo(row.total)}</td><td className="px-4 py-3 text-right">{formatKobo(row.paid)}</td><td className="px-4 py-3 text-right">{formatKobo(row.due)}</td></tr>)}
    </ReportTable>
  </ReportPage>;
}
