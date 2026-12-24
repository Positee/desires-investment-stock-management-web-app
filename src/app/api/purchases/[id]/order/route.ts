import type { NextRequest } from "next/server";
import { getPurchase } from "@/app/(app)/purchases/queries";
import { exportResponse } from "@/lib/export-response";
import { moneyColumn, readExportFormat, textColumn } from "@/lib/exports";
import { ROLES } from "@/lib/permissions";
import { formatPurchaseReference } from "@/lib/purchases";
import { getCurrentUser } from "@/lib/session";

export async function GET(request: NextRequest, context: RouteContext<"/api/purchases/[id]/order">) {
  const { role } = await getCurrentUser();
  const purchaseId = Number((await context.params).id);
  const purchase = Number.isSafeInteger(purchaseId) && purchaseId > 0 
    ? await getPurchase(purchaseId, { includeUnitPrices: role === ROLES.superAdmin })
    : null;
  if (!purchase) return new Response(null, { status: 404 });

  const orderNumber = formatPurchaseReference(purchase.id);
  const reference = [orderNumber, purchase.purchaseDate, purchase.supplierName, purchase.status];
  const totals = [
    ...(purchase.transportKobo > 0
      ? [
          { label: "Products total", amountKobo: purchase.totalKobo - purchase.transportKobo },
          { label: "Transport charges", amountKobo: purchase.transportKobo },
        ]
      : []),
    { label: "Total cost", amountKobo: purchase.totalKobo },
    { label: "Amount paid", amountKobo: purchase.amountPaidKobo },
    { label: "Amount due", amountKobo: purchase.amountDueKobo },
    ...(purchase.creditKobo > 0 ? [{ label: "Our credit with you", amountKobo: purchase.creditKobo }] : []),
    ...(purchase.creditClearedKobo > 0 ? [{ label: "Credit settled", amountKobo: purchase.creditClearedKobo }] : []),
  ];

  return exportResponse(`purchase-order-${orderNumber}`, readExportFormat(request.nextUrl.searchParams.get("format")), {
    name: "Purchase order",
    columns: [
      textColumn("Order"),
      textColumn("Date"),
      textColumn("Supplier", 32),
      textColumn("Status"),
      textColumn("Product", 32),
      ...(purchase.pricedItems ? [moneyColumn("Unit price")] : []),
      textColumn("Quantity"),
      textColumn("Sold per"),
      moneyColumn("Amount"),
    ],
    rows: [
      ...(purchase.pricedItems?.map((item) => [
        ...reference,
        item.productName,
        item.unitPriceKobo,
        item.quantity,
        item.packageType,
        item.lineTotalKobo,
      ]) ?? purchase.items.map((item) => [...reference, item.productName, item.quantity, item.packageType, null])),
      ...totals.map(({ label, amountKobo }) => [
        ...reference,
        label,
        ...(purchase.pricedItems ? [null] : []),
        null,
        "",
        amountKobo,
      ]),
    ],
  });
}
