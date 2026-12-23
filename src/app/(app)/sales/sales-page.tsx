import Link from "next/link";
import { Plus, SearchX, ShoppingCart } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import {
  amountDueCellClasses,
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  tableBodyClasses,
  tableHeadClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { formatReceiptNumber } from "@/lib/sales";
import { getCurrentUser } from "@/lib/session";
import { getCustomerOptions } from "../customers/queries";
import { getProductOptions } from "../products/queries";
import { NewSaleDialog } from "./new-sale-dialog";
import { getSalesPage, SALES_PAGE_SIZE } from "./queries";

type SalesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function SalesPage({ searchParams }: SalesPageProps) {
  await getCurrentUser();
  const page = parsePageParam((await searchParams).page);

  const [{ rows, totalSales }, customers, products] = await Promise.all([
    getSalesPage(page),
    getCustomerOptions(),
    getProductOptions(),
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
          <table className="w-full min-w-4xl text-left text-sm">
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Sale</th>
                <th scope="col" className={headerCellClasses}>Date</th>
                <th scope="col" className={headerCellClasses}>Customer</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Items</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Paid</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Due</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Credit owed</th>
                <th scope="col" className={headerCellClasses}>Recorded by</th>
                <th scope="col" className={headerCellClasses}>Receipt</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((sale) => (
                <tr key={sale.id}>
                  <td className={`${cellClasses} font-medium`}>{formatReceiptNumber(sale.saleDate, sale.dailySequence)}</td>
                  <td className={`${cellClasses} whitespace-nowrap`}>{formatIsoDate(sale.saleDate)}</td>
                  <td className={cellClasses}>
                    <Link
                      href={`/customers/${sale.customerId}`}
                      className="rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
                    >
                      {sale.customerName}
                    </Link>
                  </td>
                  <td className={numberCellClasses}>{sale.itemCount}</td>
                  <td className={`${numberCellClasses} font-medium`}>{formatKobo(sale.totalKobo)}</td>
                  <td className={numberCellClasses}>{formatKobo(sale.amountPaidKobo)}</td>
                  <td className={amountDueCellClasses(sale.amountDueKobo)}>
                    {sale.amountDueKobo > 0 ? formatKobo(sale.amountDueKobo) : "—"}
                  </td>
                  <td className={`${numberCellClasses} ${sale.customerCreditKobo > 0 ? "text-status-warning font-medium" : ""}`}>{sale.customerCreditKobo > 0 ? formatKobo(sale.customerCreditKobo) : "—"}</td>
                  <td className={cellClasses}>{sale.recordedBy}</td>
                  <td className={cellClasses}>
                    <Link href={`/sales/${sale.id}/order`} className="whitespace-nowrap rounded-md font-medium text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange">
                      Print receipt
                    </Link>
                  </td>
                </tr>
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

      <NewSaleDialog customers={customers} products={products} />
    </div>
  );
}
