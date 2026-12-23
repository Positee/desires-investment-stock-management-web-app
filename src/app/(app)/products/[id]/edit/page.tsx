import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { productPictureUrl } from "@/lib/products";
import { requireSuperAdmin } from "@/lib/session";
import { ProductForm } from "../../product-form";
import { getCategoryOptions, getProduct, hasProductHistory } from "../../queries";

export const metadata: Metadata = { title: "Edit product" };

export const instant = false;

const toNairaInput = (kobo: number) => (kobo / 100).toFixed(2);

export default async function EditProductPage({ params }: PageProps<"/products/[id]/edit">) {
  await requireSuperAdmin();
  const productId = Number((await params).id);
  if (!Number.isSafeInteger(productId) || productId < 1) notFound();

  const [product, categories, hasHistory] = await Promise.all([
    getProduct(productId),
    getCategoryOptions(),
    hasProductHistory(productId),
  ]);
  if (!product) notFound();
  if (product.archivedAt) redirect(`/products/${productId}`);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={`Edit ${product.name}`} description="Changes apply to new sales. Past sales keep their prices." />
      <ProductForm
        categories={categories}
        cancelHref={`/products/${productId}`}
        existingProduct={{
          id: productId,
          pictureUrl: product.pictureUpdatedAt ? productPictureUrl(productId, product.pictureUpdatedAt) : null,
          canChangePackage: !hasHistory,
        }}
        initialValues={{
          name: product.name,
          feedCode: product.feedCode ?? "",
          description: product.description ?? "",
          categoryId: product.categoryId,
          packageType: product.packageType,
          purchasePrice: toNairaInput(product.purchasePriceKobo),
          salesPrice: toNairaInput(product.salesPriceKobo),
        }}
      />
    </div>
  );
}
