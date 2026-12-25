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
  denseTableClasses,
  desktopOnlyCellClasses,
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
import { formatPurchaseReference } from "@/lib/purchases";
import { getCurrentUser } from "@/lib/session";
import { getPackageTypes, getProductOptions } from "../products/queries";
import { getDefaultSupplierId } from "../settings/company/queries";
import { getSupplierOptions } from "../suppliers/queries";
import { NewPurchaseDialog } from "./new-purchase-dialog";
import { getPurchasesPage, PURCHASES_PAGE_SIZE } from "./queries";
import { PurchaseBalanceActions } from "./purchase-balance-actions";

type PurchasesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function PurchasesPage({ searchParams }: PurchasesPageProps) {
  const isSuperAdmin = (await getCurrentUser()).role === ROLES.superAdmin;
  const page = parsePageParam((await searchParams).page);

  const [{ rows, totalPurchases, totalDueKobo, totalCreditKobo }, suppliers, products, packageTypes, defaultSupplierId] = await Promise.all([
    getPurchasesPage(page),
    getSupplierOptions(),
    getProductOptions({ includeCost: isSuperAdmin }),
    getPackageTypes(),
    getDefaultSupplierId(),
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
          <table className={`${tableClasses} ${denseTableClasses} md:min-w-4xl`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Reference</th>
                <th scope="col" className={headerCellClasses}>Date</th>
                <th scope="col" className={headerCellClasses}>Supplier</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Items</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Paid</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Due</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Credit with supplier</th>
                <th scope="col" className={headerCellClasses}>Payment / order</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((purchase) => (
                <LinkedRow key={purchase.id} href={`/purchases/${purchase.id}`}>
                  <td className={`${primaryCellClasses} font-medium`}>
                    <Link href={`/purchases/${purchase.id}`} className={rowLinkClasses}>
                      {formatPurchaseReference(purchase.id)}
                    </Link>
                  </td>
                  <td data-label="Date" className={`${cellClasses} whitespace-nowrap`}>
                    <span>
                      {formatIsoDate(purchase.purchaseDate)}
                      <span className="block text-xs text-brand-brown">by {purchase.recordedBy}</span>
                    </span>
                  </td>
                  <td data-label="Supplier" className={cellClasses}>
                    <Link href={`/suppliers/${purchase.supplierId}`} className={rowLinkClasses}>
                      {purchase.supplierName}
                    </Link>
                  </td>
                  <td className={`${desktopOnlyCellClasses} text-right tabular-nums`}>{purchase.itemCount}</td>
                  <td data-label="Total" className={`${numberCellClasses} font-medium`}>{formatKobo(purchase.totalKobo)}</td>
                  <td data-label="Paid" className={numberCellClasses}>{formatKobo(purchase.amountPaidKobo)}</td>
                  <td data-label="Due" className={amountDueCellClasses(purchase.amountDueKobo)}>
                    {purchase.amountDueKobo > 0 ? formatKobo(purchase.amountDueKobo) : "—"}
                  </td>
                  <td
                    data-label="Credit with supplier"
                    className={`${numberCellClasses} ${purchase.creditKobo > 0 ? "font-medium text-status-warning" : "text-brand-espresso/40"}`}
                  >
                    {purchase.creditKobo > 0 ? formatKobo(purchase.creditKobo) : purchase.creditClearedKobo > 0 ? "Cleared" : "—"}
                  </td>
                  <td data-row-actions className="px-4 py-3 max-md:p-0 max-md:pt-1">
                    <div className="flex flex-col items-start gap-2 max-md:flex-row max-md:flex-wrap max-md:items-center">
                      {isSuperAdmin && purchase.status === "completed" && <PurchaseBalanceActions purchase={purchase} isCompact />}
                      <Link
                        href={`/purchases/${purchase.id}/order`}
                        className={`font-medium whitespace-nowrap text-brand-brown underline-offset-4 ${rowLinkClasses}`}
                      >
                        Print order
                      </Link>
                    </div>
                  </td>
                </LinkedRow>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPurchases > 0 && (
        <dl className="grid gap-4 sm:grid-cols-2">
          {[
            { label: "Total due to suppliers", value: totalDueKobo },
            { label: "Total credit with suppliers", value: totalCreditKobo },
          ].map((total) => (
            <div key={total.label} className="rounded-3xl border border-brand-espresso/10 bg-surface-white p-5">
              <dt className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">{total.label}</dt>
              <dd className="mt-2 font-heading text-2xl tabular-nums">{formatKobo(total.value)}</dd>
            </div>
          ))}
        </dl>
      )}

      <PaginationNav
        label="Purchase pages"
        basePath="/purchases"
        page={page}
        pageCount={Math.ceil(totalPurchases / PURCHASES_PAGE_SIZE)}
      />

      <NewPurchaseDialog suppliers={suppliers} products={products} packageTypes={packageTypes} defaultSupplierId={defaultSupplierId} />
    </div>
  );
}
