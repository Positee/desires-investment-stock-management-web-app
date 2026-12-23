import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { Package, Pencil, Plus, SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import { SelectField } from "@/components/ui/select-field";
import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  tableBodyClasses,
  tableHeadClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { TextField } from "@/components/ui/text-field";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import {
  formatProductCode,
  formatQuantity,
  PRODUCT_STATUSES,
  productPictureUrl,
  type ProductStatus,
} from "@/lib/products";
import { getCurrentUser } from "@/lib/session";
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

  const [{ rows, totalProducts }, categories] = await Promise.all([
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
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/products/price-list" variant="secondary">Print price list</ButtonLink>
            <ButtonLink href="/products/new">
              <Plus className="size-5" aria-hidden />
              Add product
            </ButtonLink>
          </div>
        }
      />

      <Form
        action="/products"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_14rem_11rem] lg:items-start"
      >
        <TextField
          id="products-search"
          name="q"
          label="Search"
          type="search"
          placeholder="Name or code, like PRD-0001 · press Enter to search"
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
      </Form>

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
          <table className="w-full min-w-4xl text-left text-sm">
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Product</th>
                <th scope="col" className={headerCellClasses}>Code</th>
                <th scope="col" className={headerCellClasses}>Category</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>In stock</th>
                {canSeeCost && (
                  <th scope="col" className={`${headerCellClasses} text-right`}>Cost price</th>
                )}
                {canSeeCost && <th scope="col" className={`${headerCellClasses} text-right`}>Stock cost total</th>}
                <th scope="col" className={`${headerCellClasses} text-right`}>Selling price</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Stock selling total</th>
                {canSeeCost && <th scope="col" className={headerCellClasses}>Edit</th>}
                <th scope="col" className={headerCellClasses}>Status</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((product) => (
                <tr key={product.id}>
                  <td className={cellClasses}>
                    <Link
                      href={`/products/${product.id}`}
                      className="flex items-center gap-3 rounded-md font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
                    >
                      <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-cream">
                        {product.pictureUpdatedAt ? (
                          <Image
                            src={productPictureUrl(product.id, product.pictureUpdatedAt)}
                            alt=""
                            fill
                            unoptimized
                            sizes="2.5rem"
                            className="object-cover"
                          />
                        ) : (
                          <Package className="size-5 text-brand-espresso/30" aria-hidden />
                        )}
                      </span>
                      {product.name}
                    </Link>
                  </td>
                  <td className={`${cellClasses} whitespace-nowrap text-brand-brown`}>
                    {product.feedCode || formatProductCode(product.id)}
                  </td>
                  <td className={cellClasses}>{product.categoryName ?? "—"}</td>
                  <td className={numberCellClasses}>
                    {formatQuantity(product.stockQuantity, product.packageType)}
                  </td>
                  {canSeeCost && (
                    <td className={numberCellClasses}>{formatKobo(product.purchasePriceKobo)}</td>
                  )}
                  {canSeeCost && <td className={numberCellClasses}>{formatKobo(product.purchasePriceKobo * product.stockQuantity)}</td>}
                  <td className={numberCellClasses}>{formatKobo(product.salesPriceKobo)}</td>
                  <td className={numberCellClasses}>{formatKobo(product.salesPriceKobo * product.stockQuantity)}</td>
                  {canSeeCost && <td className={cellClasses}>{product.archivedAt === null && <Link href={`/products/${product.id}/edit`} aria-label={`Edit price for ${product.name}`} className="inline-flex items-center gap-2 rounded-md font-medium text-brand-brown underline underline-offset-2 hover:text-brand-espresso focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"><Pencil className="size-4" aria-hidden />Edit price</Link>}</td>}
                  <td className={cellClasses}>
                    <StockStatusBadge
                      stockQuantity={product.stockQuantity}
                      isArchived={product.archivedAt !== null}
                    />
                  </td>
                </tr>
              ))}
              {rows.length > 0 && <tr className="border-t-2 border-brand-espresso/15 bg-brand-espresso/[0.03] font-semibold">
                <td className={`${cellClasses} text-brand-espresso`} colSpan={canSeeCost ? 3 : 3}>Page total ({rows.length} products)</td>
                <td className={numberCellClasses}>{formatQuantity(rows.reduce((sum, product) => sum + product.stockQuantity, 0), "bag")}</td>
                {canSeeCost && <td className={numberCellClasses}>{formatKobo(rows.reduce((sum, product) => sum + product.purchasePriceKobo * product.stockQuantity, 0))}</td>}
                {canSeeCost && <td className={cellClasses} />}
                <td className={numberCellClasses} />
                <td className={numberCellClasses}>{formatKobo(rows.reduce((sum, product) => sum + product.salesPriceKobo * product.stockQuantity, 0))}</td>
                {canSeeCost && <td className={cellClasses} />}
                <td className={cellClasses} />
              </tr>}
            </tbody>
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
