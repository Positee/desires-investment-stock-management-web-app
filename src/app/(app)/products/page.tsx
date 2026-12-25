import type { Metadata } from "next";
import Link from "next/link";
import { Package, Plus, Printer, SearchX } from "lucide-react";
import { AutoSubmitForm } from "@/components/ui/auto-submit-form";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import { SelectField } from "@/components/ui/select-field";
import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableClasses,
  tableFootClasses,
  tableFootRowClasses,
  tableHeadClasses,
  tableRowClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { TextField } from "@/components/ui/text-field";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import {
  formatProductCode,
  formatQuantity,
  PRODUCT_STATUSES,
  type ProductStatus,
} from "@/lib/products";
import { getCurrentUser } from "@/lib/session";
import { ProductThumbnail } from "./product-thumbnail";
import { getCategoryOptions, getProductsPage, PRODUCTS_PAGE_SIZE } from "./queries";
import { StockStatusBadge } from "./stock-status-badge";

export const metadata: Metadata = { title: "All products" };

export const instant = false;

function readParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  const currentUser = await getCurrentUser();
  const canSeeCost = currentUser.role === ROLES.superAdmin;
  const params = await searchParams;

  const search = readParam(params.q);
  const categoryParam = Number(readParam(params.category));
  const categoryId = Number.isSafeInteger(categoryParam) && categoryParam > 0 ? categoryParam : null;
  const statusParam = readParam(params.status);
  const status: ProductStatus = PRODUCT_STATUSES.find((value) => value === statusParam) ?? "active";
  const page = parsePageParam(params.page);
  const isFiltered = Boolean(search || categoryId || status !== "active");

  const [{ rows, totalProducts, quantities, costKobo, sellingKobo }, categories] = await Promise.all([
    getProductsPage({ search, categoryId, status, page }),
    getCategoryOptions(),
  ]);

  const filterQuery = {
    ...(search && { q: search }),
    ...(categoryId && { category: String(categoryId) }),
    ...(status !== "active" && { status }),
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="All products"
        description="Your product list, prices and stock levels."
        actions={
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/products/price-list" variant="secondary">
              <Printer className="size-5" aria-hidden />
              Print price list
            </ButtonLink>
            <ButtonLink href="/products/new">
              <Plus className="size-5" aria-hidden />
              Add product
            </ButtonLink>
          </div>
        }
      />

      <AutoSubmitForm
        action="/products"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_14rem_11rem] lg:items-start"
      >
        <TextField
          id="products-search"
          name="q"
          label="Search"
          type="search"
          placeholder="Name, product code or PRD-0001"
          enterKeyHint="search"
          defaultValue={search}
        />
        <SelectField id="products-category" name="category" label="Category" defaultValue={categoryId ?? ""}>
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
        <SelectField id="products-status" name="status" label="Show" defaultValue={status}>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </SelectField>
      </AutoSubmitForm>

      {rows.length === 0 && totalProducts > 0 ? (
        <EmptyState
          icon={SearchX}
          title="No products on this page"
          description="This page number is past the end of the list."
          action={<ButtonLink href="/products" variant="secondary">Go to page 1</ButtonLink>}
        />
      ) : rows.length === 0 && isFiltered ? (
        <EmptyState
          icon={SearchX}
          title="No matching products"
          description="Try another name, code or category."
          action={<ButtonLink href="/products" variant="secondary">Clear search</ButtonLink>}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products yet"
          description="Add your first product to start selling it."
          action={<ButtonLink href="/products/new">Add product</ButtonLink>}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} md:min-w-4xl`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Product</th>
                <th scope="col" className={headerCellClasses}>Category</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>In stock</th>
                {canSeeCost && (
                  <th scope="col" className={`${headerCellClasses} text-right`}>Cost price</th>
                )}
                {canSeeCost && (
                  <th scope="col" className={`${headerCellClasses} text-right`}>Stock cost total</th>
                )}
                <th scope="col" className={`${headerCellClasses} text-right`}>Selling price</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Stock selling total</th>
                <th scope="col" className={headerCellClasses}>Status</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((product) => (
                <tr key={product.id} className={tableRowClasses}>
                  <td className={primaryCellClasses}>
                    <Link
                      href={`/products/${product.id}`}
                      className="flex items-center gap-3 rounded-md font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
                    >
                      <ProductThumbnail productId={product.id} pictureUpdatedAt={product.pictureUpdatedAt} size="small" />
                      <span>
                        {product.name}
                        <span className="block text-xs font-normal whitespace-nowrap text-brand-brown">
                          {formatProductCode(product.id)}
                          {product.feedCode && ` · ${product.feedCode}`}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td data-label="Category" className={cellClasses}>{product.categoryName ?? "—"}</td>
                  <td data-label="In stock" className={`${numberCellClasses} whitespace-nowrap`}>
                    {formatQuantity(product.stockQuantity, product.packageType)}
                  </td>
                  {canSeeCost && (
                    <td data-label="Cost price" className={numberCellClasses}>{formatKobo(product.purchasePriceKobo)}</td>
                  )}
                  {canSeeCost && (
                    <td data-label="Stock cost total" className={numberCellClasses}>
                      {formatKobo(product.stockQuantity * product.purchasePriceKobo)}
                    </td>
                  )}
                  <td data-label="Selling price" className={numberCellClasses}>{formatKobo(product.salesPriceKobo)}</td>
                  <td data-label="Stock selling total" className={numberCellClasses}>
                    {formatKobo(product.stockQuantity * product.salesPriceKobo)}
                  </td>
                  <td data-label="Status" className={cellClasses}>
                    <StockStatusBadge
                      stockQuantity={product.stockQuantity}
                      isArchived={product.archivedAt !== null}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className={tableFootClasses}>
              <tr className={`${tableFootRowClasses} max-md:flex-wrap font-medium`}>
                <th scope="row" colSpan={2} className="px-4 py-3 font-medium max-md:w-full max-md:pb-1">
                  Total ({totalProducts.toLocaleString("en-NG")} {totalProducts === 1 ? "product" : "products"})
                </th>
                <td data-label="In stock" className={`${numberCellClasses} max-md:w-full max-md:px-4 max-md:py-1`}>
                  <ul>
                    {quantities.map(({ packageType, quantity }) => (
                      <li key={packageType} className="whitespace-nowrap">{formatQuantity(quantity, packageType)}</li>
                    ))}
                  </ul>
                </td>
                {canSeeCost && (
                  <>
                    <td className="max-md:hidden" />
                    <td data-label="Stock cost total" className={`${numberCellClasses} max-md:w-full max-md:px-4 max-md:py-1`}>
                      {formatKobo(costKobo)}
                    </td>
                  </>
                )}
                <td className="max-md:hidden" />
                <td data-label="Stock selling total" className={`${numberCellClasses} max-md:w-full max-md:px-4 max-md:py-1`}>
                  {formatKobo(sellingKobo)}
                </td>
                <td className="max-md:hidden" />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <PaginationNav
        label="Product pages"
        basePath="/products"
        page={page}
        pageCount={Math.ceil(totalProducts / PRODUCTS_PAGE_SIZE)}
        query={filterQuery}
      />
    </div>
  );
}
