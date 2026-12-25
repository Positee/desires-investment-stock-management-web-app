import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentUser } from "@/lib/session";
import { ProductForm } from "../product-form";
import { getCategoryOptions, getPackageTypes } from "../queries";

export const metadata: Metadata = { title: "Add product" };

export const instant = false;

export default async function NewProductPage() {
  await getCurrentUser();
  const [categories, packageTypes] = await Promise.all([getCategoryOptions(), getPackageTypes()]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Add product" description="Add something you buy and sell." />
      <ProductForm
        categories={categories}
        packageTypes={packageTypes}
        cancelHref="/products"
        initialValues={{
          name: "",
          feedCode: "",
          description: "",
          categoryId: null,
          packageType: "",
          purchasePrice: "",
          salesPrice: "",
        }}
      />
    </div>
  );
}
