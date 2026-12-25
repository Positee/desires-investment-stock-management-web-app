import type { NextRequest } from "next/server";
import { loadPriceList } from "@/app/(app)/products/price-list/load-price-list";
import { businessToday, parseIsoDate } from "@/lib/dates";
import { exportResponse } from "@/lib/export-response";
import { moneyColumn, readExportFormat, textColumn } from "@/lib/exports";
import { formatProductCode } from "@/lib/products";
import { getCurrentUser } from "@/lib/session";

export async function GET(request: NextRequest) {
  const { role } = await getCurrentUser();
  const params = request.nextUrl.searchParams;
  const effectiveDate = parseIsoDate(params.get("effective") ?? "") ?? businessToday();
  const { isSupplierList, products, company } = await loadPriceList(role, params.get("list"));

  return exportResponse(
    `${isSupplierList ? "supplier" : "selling"}-price-list-${effectiveDate}`,
    readExportFormat(params.get("format")),
    {
      name: "Price list",
      columns: [
        textColumn("S/N", 8),
        textColumn("Feed type", 32),
        textColumn("Product code"),
        textColumn("Sold per"),
        moneyColumn(isSupplierList ? "Factory price" : "Selling price"),
        textColumn("Price list", 32),
        textColumn("Effective from"),
      ],
      rows: products.map((product, index) => [
        index + 1,
        product.name,
        product.feedCode ?? formatProductCode(product.id),
        product.packageType,
        product.priceKobo,
        company.companyName,
        effectiveDate,
      ]),
    },
  );
}
