import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Package, Pencil } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { formatIsoDate, toBusinessDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import {
  formatPackageType,
  formatProductCode,
  formatQuantity,
  productPictureUrl,
} from "@/lib/products";
import { getCurrentUser } from "@/lib/session";
import { ArchiveButton } from "../../archive-button";
import { setProductArchived } from "../actions";
import { EditStockButton } from "../edit-stock-button";
import { getProduct } from "../queries";
import { StockStatusBadge } from "../stock-status-badge";

export const metadata: Metadata = { title: "Product" };

export const instant = false;

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  const currentUser = await getCurrentUser();
  const isSuperAdmin = currentUser.role === ROLES.superAdmin;
  const productId = Number((await params).id);
  if (!Number.isSafeInteger(productId) || productId < 1) notFound();

  const product = await getProduct(productId);
  if (!product) notFound();

  const isArchived = product.archivedAt !== null;
  const details = [
    { label: "System code", value: formatProductCode(product.id) },
    { label: "Product code", value: product.feedCode ?? "None" },
    { label: "Category", value: product.categoryName ?? "No category" },
    { label: "Sold per", value: formatPackageType(product.packageType) },
    { label: "Selling price", value: formatKobo(product.salesPriceKobo) },
    ...(isSuperAdmin ? [{ label: "Cost price", value: formatKobo(product.purchasePriceKobo) }] : []),
    {
      label: "Added",
      value: `${formatIsoDate(toBusinessDate(product.createdAt))} by ${product.createdBy}`,
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <Link
        href="/products"
        className="inline-flex items-center gap-2 self-start rounded-md text-sm font-medium text-brand-brown hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All products
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-brand-brown">{formatProductCode(product.id)}</p>
          <h1 className="font-heading text-3xl text-brand-espresso">{product.name}</h1>
        </div>
        {isSuperAdmin && (
          <div className="flex flex-wrap items-start gap-3">
            {!isArchived && (
              <ButtonLink href={`/products/${product.id}/edit`} variant="secondary">
                <Pencil className="size-5" aria-hidden />
                Edit product & prices
              </ButtonLink>
            )}
            <ArchiveButton
              name={product.name}
              isArchived={isArchived}
              usedIn="sales and purchases"
              setArchived={setProductArchived.bind(null, product.id)}
            />
          </div>
        )}
      </header>

      {isArchived && (
        <p className="rounded-2xl bg-brand-espresso/5 px-5 py-3 text-sm text-brand-espresso">
          This product is archived. It&apos;s hidden from new sales and purchases, but past records still show it.
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[20rem_1fr] lg:items-start">
        <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-brand-espresso/10 bg-surface-white">
          {product.pictureUpdatedAt ? (
            <Image
              src={productPictureUrl(product.id, product.pictureUpdatedAt)}
              alt={product.name}
              fill
              unoptimized
              loading="eager"
              sizes="20rem"
              className="object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-brand-espresso/40">
              <Package className="size-16" aria-hidden />
              <p className="text-sm">No picture yet</p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-espresso/10 pb-6">
            <div>
              <p className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">In stock</p>
              <p className="mt-1 font-heading text-3xl tabular-nums">
                {formatQuantity(product.stockQuantity, product.packageType)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <StockStatusBadge stockQuantity={product.stockQuantity} isArchived={isArchived} />
              {isSuperAdmin && !isArchived && (
                <EditStockButton
                  product={{
                    id: product.id,
                    name: product.name,
                    packageType: product.packageType,
                    stockQuantity: product.stockQuantity,
                  }}
                />
              )}
            </div>
          </div>

          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {details.map((detail) => (
              <div key={detail.label}>
                <dt className="text-sm text-brand-brown">{detail.label}</dt>
                <dd className="mt-0.5 font-medium">{detail.value}</dd>
              </div>
            ))}
          </dl>

          <div className="border-t border-brand-espresso/10 pt-6">
            <h2 className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">Description</h2>
            <p className="mt-2 whitespace-pre-line">
              {product.description ?? <span className="text-brand-espresso/50">No description yet.</span>}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
