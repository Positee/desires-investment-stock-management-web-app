import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { ProductForm } from "../product-form";
import { getCategoryOptions, getPackageTypes } from "../queries";

export const metadata: Metadata = { title: "Add product" };

export const instant = false;

export default async function NewProductPage() {
  const currentUser = await getCurrentUser();
  const [categories, packageTypes] = await Promise.all([getCategoryOptions(), getPackageTypes()]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Add product" description="Add something you buy and sell." />
      <ProductForm
        categories={categories}
        packageTypes={packageTypes}
        stockNote={
          currentUser.role === ROLES.superAdmin
            ? "New products start with no stock. Record a purchase to add stock, or use Edit stock on the product page for what you already have."
            : "New products start with no stock. Record a purchase to add stock."
        }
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
