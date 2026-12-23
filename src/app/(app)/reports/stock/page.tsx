import type { Metadata } from "next";
import { formatKobo } from "@/lib/money";
import { formatQuantity, type PackageType } from "@/lib/products";
import { requireSuperAdmin } from "@/lib/session";
import { ReportPage, ReportSummary, ReportTable } from "../report-ui";
import { getStockReport } from "../queries";

export const metadata: Metadata = { title: "Stock report" };
export const instant = false;
export default async function StockReportPage() {
  await requireSuperAdmin();
  const rows = await getStockReport();
  const costValue = rows.reduce((sum, row) => sum + row.costValue, 0);
  const retailValue = rows.reduce((sum, row) => sum + row.retailValue, 0);
  const quantity = rows.reduce((sum, row) => sum + row.quantity, 0);
  const csvRows = rows.map((row) => ({ Product: row.name, "Package type": row.packageType, Quantity: row.quantity, "Unit cost": (row.unitCost / 100).toFixed(2), "Unit selling price": (row.unitPrice / 100).toFixed(2), "Cost value": (row.costValue / 100).toFixed(2), "Retail value": (row.retailValue / 100).toFixed(2) }));
  return <ReportPage title="Stock report" description="Current on hand quantity and estimated value of active products." rows={csvRows} filtered={false}>
    <ReportSummary items={[{ label: "Products", value: String(rows.length) }, { label: "Units in stock", value: quantity.toLocaleString("en-NG") }, { label: "Value at cost", value: formatKobo(costValue) }, { label: "Value at selling price", value: formatKobo(retailValue) }]} />
    <ReportTable headers={["Product", "In stock", "Unit cost", "Selling price", "Stock at cost", "Stock at retail"]} empty={!rows.length}>
      {rows.map((row) => <tr key={row.name}><td className="px-4 py-3 font-medium">{row.name}</td><td className="px-4 py-3 text-right">{formatQuantity(row.quantity, row.packageType as PackageType)}</td><td className="px-4 py-3 text-right">{formatKobo(row.unitCost)}</td><td className="px-4 py-3 text-right">{formatKobo(row.unitPrice)}</td><td className="px-4 py-3 text-right">{formatKobo(row.costValue)}</td><td className="px-4 py-3 text-right">{formatKobo(row.retailValue)}</td></tr>)}
    </ReportTable>
  </ReportPage>;
}
