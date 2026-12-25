import type { NextRequest } from "next/server";
import {
  getProfitabilityReport,
  getPurchasesReport,
  getSalesReport,
  getStockReport,
} from "@/app/(app)/reports/queries";
import { businessToday, formatBusinessDateTime } from "@/lib/dates";
import { exportResponse } from "@/lib/export-response";
import { moneyColumn as money, readExportFormat, textColumn as text } from "@/lib/exports";
import { formatPurchaseReference } from "@/lib/purchases";
import { readReportRange, REPORT_KINDS, type ReportRange } from "@/lib/reports";
import { formatSaleNumber } from "@/lib/sales";
import { requireSuperAdmin } from "@/lib/session";

async function salesSheet(range: ReportRange) {
  const { rows, summary } = await getSalesReport(range);
  return {
    name: "Sales",
    columns: [
      text("Sale"),
      text("Date"),
      text("Recorded", 24),
      text("Customer", 32),
      text("Items", 48),
      money("Transport"),
      money("Total"),
      money("Paid"),
      money("Due"),
      money("Credit"),
      money("Credit settled"),
      money("Written off"),
    ],
    rows: [
      ...rows.map((row) => [
        formatSaleNumber(row.id),
        row.saleDate,
        formatBusinessDateTime(row.createdAt),
        row.customerName,
        row.itemsList,
        row.transportKobo,
        row.totalKobo,
        row.amountPaidKobo,
        row.amountDueKobo,
        row.creditKobo,
        row.creditClearedKobo,
        row.writtenOffKobo,
      ]),
      [
        "Totals",
        "",
        "",
        "",
        "",
        summary.transportKobo,
        summary.totalKobo,
        summary.amountPaidKobo,
        summary.amountDueKobo,
        summary.creditKobo,
        summary.creditClearedKobo,
        summary.writtenOffKobo,
      ],
    ],
  };
}

async function purchasesSheet(range: ReportRange) {
  const { rows, summary } = await getPurchasesReport(range);
  return {
    name: "Purchases",
    columns: [
      text("Purchase"),
      text("Date"),
      text("Recorded", 24),
      text("Supplier", 32),
      text("Items", 48),
      money("Transport"),
      money("Total"),
      money("Paid"),
      money("Due"),
      money("Credit"),
      money("Credit settled"),
    ],
    rows: [
      ...rows.map((row) => [
        formatPurchaseReference(row.id),
        row.purchaseDate,
        formatBusinessDateTime(row.createdAt),
        row.supplierName,
        row.itemsList,
        row.transportKobo,
        row.totalKobo,
        row.amountPaidKobo,
        row.amountDueKobo,
        row.creditKobo,
        row.creditClearedKobo,
      ]),
      [
        "Totals",
        "",
        "",
        "",
        "",
        summary.transportKobo,
        summary.totalKobo,
        summary.amountPaidKobo,
        summary.amountDueKobo,
        summary.creditKobo,
        summary.creditClearedKobo,
      ],
    ],
  };
}

async function stockSheet() {
  const { rows, summary } = await getStockReport();
  return {
    name: "Active stock",
    columns: [
      text("Product", 32),
      text("Product code"),
      text("Sold per"),
      text("In stock"),
      money("Cost price"),
      money("Selling price"),
      money("Value at cost"),
      money("Value at selling price"),
    ],
    rows: [
      ...rows.map((row) => [
        row.name,
        row.feedCode,
        row.packageType,
        row.stockQuantity,
        row.purchasePriceKobo,
        row.salesPriceKobo,
        row.costValueKobo,
        row.salesValueKobo,
      ]),
      ["Totals", "", "", summary.quantity, null, null, summary.costValueKobo, summary.salesValueKobo],
    ],
  };
}

async function profitabilitySheet(range: ReportRange) {
  const { rows, summary } = await getProfitabilityReport(range);
  return {
    name: "Profitability",
    columns: [text("Product", 32), text("Product code"), text("Sold per"), text("Quantity sold"), money("Sales"), money("Cost"), money("Profit")],
    rows: [
      ...rows.map((row) => [row.name, row.feedCode, row.packageType, row.quantity, row.salesKobo, row.costKobo, row.profitKobo]),
      ["Discounts given", "", "", "", -summary.discountKobo, null, -summary.discountKobo],
      ["Totals", "", "", summary.quantity, summary.salesKobo - summary.discountKobo, summary.costKobo, summary.profitKobo],
      ["Transport charged, not in the totals", "", "", "", summary.transportKobo, null, null],
    ],
  };
}

const SHEETS = {
  sales: salesSheet,
  purchases: purchasesSheet,
  stock: stockSheet,
  profitability: profitabilitySheet,
};

export async function GET(request: NextRequest, context: RouteContext<"/api/reports/[report]">) {
  await requireSuperAdmin();
  const { report } = await context.params;
  const kind = REPORT_KINDS.find((value) => value === report);
  if (!kind) return new Response(null, { status: 404 });

  const params = request.nextUrl.searchParams;
  const range = readReportRange(params.get("from"), params.get("to"));
  const period = kind === "stock" ? businessToday() : `${range.from}-to-${range.to}`;
  return exportResponse(
    `${kind}-report-${period}`,
    readExportFormat(params.get("format")),
    await SHEETS[kind](range),
  );
}
