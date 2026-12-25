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
import { requireSuperAdmin } from "@/lib/session";
import { getStockReport } from "../queries";
import { ReportPage } from "../report-page";

export const metadata: Metadata = { title: "Stock report" };

export const instant = false;

export default async function StockReportPage() {
  await requireSuperAdmin();
  const { rows, summary } = await getStockReport();

  return (
    <ReportPage
      kind="stock"
      title="Stock report"
      description="Stock levels and value of active products at today's prices."
      isEmpty={rows.length === 0}
      stats={[
        { label: "Products", value: rows.length.toLocaleString("en-NG") },
        { label: "Units in stock", value: summary.quantity.toLocaleString("en-NG") },
        { label: "Value at cost", value: formatKobo(summary.costValueKobo) },
        { label: "Value at selling price", value: formatKobo(summary.salesValueKobo) },
      ]}
    >
      <thead className={tableHeadClasses}>
        <tr>
          <th scope="col" className={headerCellClasses}>Product</th>
          <th scope="col" className={headerCellClasses}>Product code</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>In stock</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Cost price</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Selling price</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Value at cost</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Value at selling price</th>
        </tr>
      </thead>
      <tbody className={tableBodyClasses}>
        {rows.map((row) => (
          <tr key={row.id} className={tableRowClasses}>
            <td className={`${primaryCellClasses} font-medium`}>{row.name}</td>
            <td data-label="Product code" className={cellClasses}>{row.feedCode ?? "—"}</td>
            <td data-label="In stock" className={numberCellClasses}>{formatQuantity(row.stockQuantity, row.packageType)}</td>
            <td data-label="Cost price" className={numberCellClasses}>{formatKobo(row.purchasePriceKobo)}</td>
            <td data-label="Selling price" className={numberCellClasses}>{formatKobo(row.salesPriceKobo)}</td>
            <td data-label="Value at cost" className={numberCellClasses}>{formatKobo(row.costValueKobo)}</td>
            <td data-label="Value at selling price" className={numberCellClasses}>{formatKobo(row.salesValueKobo)}</td>
          </tr>
        ))}
      </tbody>
    </ReportPage>
  );
}
