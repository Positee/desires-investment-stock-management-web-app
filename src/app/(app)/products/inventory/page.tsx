import type { Metadata } from "next";
import Link from "next/link";
import { Package } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableRowClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { formatQuantity } from "@/lib/products";
import { getCurrentUser } from "@/lib/session";
import { getInventory } from "../queries";
import { EditStockButton } from "../edit-stock-button";
import { StockStatusBadge } from "../stock-status-badge";

export const metadata: Metadata = { title: "Inventory" };

export const instant = false;

export default async function InventoryPage() {
  const currentUser = await getCurrentUser();
  const isSuperAdmin = currentUser.role === ROLES.superAdmin;
  const inventory = await getInventory();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Inventory" description="How much of each product is in stock right now." />

      {inventory.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products yet"
          description="Products you add will show their stock here."
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} md:min-w-160`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Product</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>In stock</th>
                {isSuperAdmin && (
                  <th scope="col" className={`${headerCellClasses} text-right`}>Cost price</th>
                )}
                <th scope="col" className={`${headerCellClasses} text-right`}>Selling price</th>
                <th scope="col" className={headerCellClasses}>Status</th>
                {isSuperAdmin && (
                  <th scope="col" className={headerCellClasses}>
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {inventory.map((product) => (
                <tr key={product.id} className={tableRowClasses}>
                  <td className={`${primaryCellClasses} font-medium`}>
                    <Link
                      href={`/products/${product.id}`}
                      className="rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
                    >
                      {product.name}
                    </Link>
                  </td>
                  <td data-label="In stock" className={numberCellClasses}>
                    {formatQuantity(product.stockQuantity, product.packageType)}
                  </td>
                  {isSuperAdmin && (
                    <td data-label="Cost price" className={numberCellClasses}>{formatKobo(product.purchasePriceKobo)}</td>
                  )}
                  <td data-label="Selling price" className={numberCellClasses}>{formatKobo(product.salesPriceKobo)}</td>
                  <td data-label="Status" className={cellClasses}>
                    <StockStatusBadge stockQuantity={product.stockQuantity} isArchived={false} />
                  </td>
                  {isSuperAdmin && (
                    <td className={cellClasses}>
                      <EditStockButton
                        isCompact
                        product={{
                          id: product.id,
                          name: product.name,
                          packageType: product.packageType,
                          stockQuantity: product.stockQuantity,
                        }}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
