import Link from "next/link";
import { Plus, SearchX, Truck } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkedRow } from "@/components/ui/linked-row";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import {
  amountDueCellClasses,
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  rowLinkClasses,
  tableBodyClasses,
  tableHeadClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { formatPurchaseReference } from "@/lib/purchases";
import { getCurrentUser } from "@/lib/session";
import { getProductOptions } from "../products/queries";
import { getSupplierOptions } from "../suppliers/queries";
import { NewPurchaseDialog } from "./new-purchase-dialog";
import { getPurchasesPage, PURCHASES_PAGE_SIZE } from "./queries";

type PurchasesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function PurchasesPage({ searchParams }: PurchasesPageProps) {
  await getCurrentUser();
  const page = parsePageParam((await searchParams).page);

  const [{ rows, totalPurchases }, suppliers, products] = await Promise.all([
    getPurchasesPage(page),
    getSupplierOptions(),
    getProductOptions(),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Purchase history"
        description="Stock received from suppliers, newest first."
        actions={
          <ButtonLink href="/purchases/new">
            <Plus className="size-5" aria-hidden />
            Record purchase
          </ButtonLink>
        }
      />

      {rows.length === 0 && totalPurchases > 0 ? (
        <EmptyState
          icon={SearchX}
          title="No purchases on this page"
          description="This page number is past the end of the list."
          action={<ButtonLink href="/purchases" variant="secondary">Go to page 1</ButtonLink>}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No purchases yet"
          description="Stock you receive from suppliers will show up here."
          action={<ButtonLink href="/purchases/new">Record the first purchase</ButtonLink>}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className="w-full min-w-4xl text-left text-sm">
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Reference</th>
                <th scope="col" className={headerCellClasses}>Date</th>
                <th scope="col" className={headerCellClasses}>Supplier</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Items</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Paid</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Due</th>
                <th scope="col" className={headerCellClasses}>Recorded by</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((purchase) => (
                <LinkedRow key={purchase.id} href={`/purchases/${purchase.id}`}>
                  <td className={`${cellClasses} font-medium`}>
                    <Link href={`/purchases/${purchase.id}`} className={rowLinkClasses}>
                      {formatPurchaseReference(purchase.id)}
                    </Link>
                  </td>
                  <td className={`${cellClasses} whitespace-nowrap`}>{formatIsoDate(purchase.purchaseDate)}</td>
                  <td className={cellClasses}>{purchase.supplierName}</td>
                  <td className={numberCellClasses}>{purchase.itemCount}</td>
                  <td className={`${numberCellClasses} font-medium`}>{formatKobo(purchase.totalKobo)}</td>
                  <td className={numberCellClasses}>{formatKobo(purchase.amountPaidKobo)}</td>
                  <td className={amountDueCellClasses(purchase.amountDueKobo)}>
                    {purchase.amountDueKobo > 0 ? formatKobo(purchase.amountDueKobo) : "—"}
                  </td>
                  <td className={cellClasses}>{purchase.recordedBy}</td>
                </LinkedRow>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationNav
        label="Purchase pages"
        basePath="/purchases"
        page={page}
        pageCount={Math.ceil(totalPurchases / PURCHASES_PAGE_SIZE)}
      />

      <NewPurchaseDialog suppliers={suppliers} products={products} />
    </div>
  );
}
