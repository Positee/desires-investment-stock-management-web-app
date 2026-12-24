import type { NextRequest } from "next/server";
import { getSale } from "@/app/(app)/sales/queries";
import { exportResponse } from "@/lib/export-response";
import { moneyColumn, readExportFormat, textColumn } from "@/lib/exports";
import { listReceiptTotals } from "@/lib/receipts";
import { formatReceiptNumber } from "@/lib/sales";
import { getCurrentUser } from "@/lib/session";

export async function GET(request: NextRequest, context: RouteContext<"/api/sales/[id]/receipt">) {
  await getCurrentUser();
  const saleId = Number((await context.params).id);
  const sale = Number.isSafeInteger(saleId) && saleId > 0 ? await getSale(saleId) : undefined;
  if (!sale) return new Response(null, { status: 404 });

  const receiptNumber = formatReceiptNumber(sale.saleDate, sale.dailySequence);
  const reference = [receiptNumber, sale.saleDate, sale.customerName, sale.status];
  const totalRow = (label: string, amountKobo: number) => [...reference, label, null, null, "", amountKobo];

  return exportResponse(`receipt-${receiptNumber}`, readExportFormat(request.nextUrl.searchParams.get("format")), {
    name: "Receipt",
    columns: [
      textColumn("Receipt"),
      textColumn("Date"),
      textColumn("Customer", 32),
      textColumn("Status"),
      textColumn("Product", 32),
      moneyColumn("Price"),
      textColumn("Quantity"),
      textColumn("Sold per"),
      moneyColumn("Amount"),
    ],
    rows: [
      ...sale.items.map((item) => [
        ...reference,
        item.productName,
        item.unitPriceKobo,
        item.quantity,
        item.packageType,
        item.lineTotalKobo,
      ]),
      ...(sale.discountKobo > 0 ? [totalRow("Discount", -sale.discountKobo)] : []),
      ...(sale.transportKobo > 0 ? [totalRow("Transport charges", sale.transportKobo)] : []),
      ...listReceiptTotals(sale).map(({ label, amountKobo }) => totalRow(label, amountKobo)),
    ],
  });
}
