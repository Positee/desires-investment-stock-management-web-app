import Link from "next/link";
import { Plus, SearchX, ShoppingCart } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkedRow } from "@/components/ui/linked-row";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import {
  cellClasses,
  denseTableClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  rowLinkClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { formatReceiptNumber, formatSaleNumber } from "@/lib/sales";
import { getCurrentUser } from "@/lib/session";
import { getCustomerOptions } from "../customers/queries";
import { getPackageTypes, getProductOptions } from "../products/queries";
import { NewSaleDialog } from "./new-sale-dialog";
import { getSalesPage, SALES_PAGE_SIZE } from "./queries";
import { SaleBalanceActions } from "./sale-balance-actions";

type SalesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function SalesPage({ searchParams }: SalesPageProps) {
  const isSuperAdmin = (await getCurrentUser()).role === ROLES.superAdmin;
  const page = parsePageParam((await searchParams).page);

  const [{ rows, totalSales }, customers, products, packageTypes] = await Promise.all([
    getSalesPage(page),
    getCustomerOptions(),
    getProductOptions(),
    getPackageTypes(),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Sales history"
        description="Every sale recorded, newest first."
        actions={
          <ButtonLink href="/sales/new">
            <Plus className="size-5" aria-hidden />
            New sale
          </ButtonLink>
        }
      />

      {rows.length === 0 && totalSales > 0 ? (
        <EmptyState
          icon={SearchX}
          title="No sales on this page"
          description="This page number is past the end of the list."
          action={<ButtonLink href="/sales" variant="secondary">Go to page 1</ButtonLink>}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No sales yet"
          description="Sales you record will show up here."
          action={<ButtonLink href="/sales/new">Record the first sale</ButtonLink>}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} ${denseTableClasses} md:min-w-[780px]`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Sale</th>
                <th scope="col" className={headerCellClasses}>Customer</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Paid</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Balance</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((sale) => (
                <LinkedRow key={sale.id} href={`/sales/${sale.id}`}>
                  <td className={`${primaryCellClasses} whitespace-nowrap`}>
                    <Link href={`/sales/${sale.id}`} className={`font-semibold text-brand-espresso ${rowLinkClasses}`}>
                      {formatSaleNumber(sale.id)}
                    </Link>
                    <span className="mt-0.5 block text-xs text-brand-brown whitespace-nowrap">
                      {formatReceiptNumber(sale.saleDate, sale.dailySequence)} · {formatIsoDate(sale.saleDate)} ·{" "}
                      {sale.itemCount} {sale.itemCount === 1 ? "item" : "items"}
                    </span>
                  </td>
                  <td data-label="Customer" className={cellClasses}>
                    <div>
                      <Link
                        href={`/customers/${sale.customerId}`}
                        className={`font-medium text-brand-espresso ${rowLinkClasses}`}
                      >
                        {sale.customerName}
                      </Link>
                      <span className="mt-0.5 block text-xs text-brand-brown">by {sale.recordedBy}</span>
                    </div>
                  </td>
                  <td data-label="Total" className={`${numberCellClasses} font-semibold text-brand-espresso`}>
                    {formatKobo(sale.totalKobo)}
                  </td>
                  <td data-label="Paid" className={numberCellClasses}>{formatKobo(sale.amountPaidKobo)}</td>
                  <td data-label="Balance" className={numberCellClasses}>
                    {sale.amountDueKobo > 0 ? (
                      <span className="inline-flex rounded-full bg-status-warning/10 px-2.5 py-1 text-xs font-medium text-status-warning tabular-nums whitespace-nowrap">
                        {formatKobo(sale.amountDueKobo)} due
                      </span>
                    ) : sale.creditKobo > 0 ? (
                      <span className="inline-flex rounded-full bg-brand-orange/15 px-2.5 py-1 text-xs font-medium text-brand-espresso tabular-nums whitespace-nowrap">
                        {formatKobo(sale.creditKobo)} credit
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-status-success/10 px-2.5 py-1 text-xs font-medium text-status-success whitespace-nowrap">
                        {sale.creditClearedKobo > 0 ? "Paid · credit cleared" : "Paid"}
                      </span>
                    )}
                  </td>
                  <td data-row-actions className="px-4 py-3.5 text-right align-middle max-md:p-0 max-md:pt-1">
                    <div className="flex items-center justify-end gap-2 whitespace-nowrap max-md:flex-wrap max-md:justify-start">
                      {isSuperAdmin && sale.status === "completed" && <SaleBalanceActions sale={sale} isCompact />}
                      <Link
                        href={`/sales/${sale.id}/receipt`}
                        className={`inline-flex h-8 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap text-brand-brown hover:bg-brand-espresso/5 hover:text-brand-espresso ${rowLinkClasses}`}
                      >
                        Receipt
                      </Link>
                    </div>
                  </td>
                </LinkedRow>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationNav
        label="Sales pages"
        basePath="/sales"
        page={page}
        pageCount={Math.ceil(totalSales / SALES_PAGE_SIZE)}
      />

      <NewSaleDialog customers={customers} products={products} packageTypes={packageTypes} />
    </div>
  );
}
