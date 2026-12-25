import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentUser } from "@/lib/session";
import { getActiveProductNames, getPackageTypes } from "../../products/queries";
import { SupplierForm } from "../supplier-form";

export const metadata: Metadata = { title: "Add supplier" };

export const instant = false;

export default async function NewSupplierPage() {
  await getCurrentUser();
  const [products, packageTypes] = await Promise.all([getActiveProductNames(), getPackageTypes()]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Add supplier" description="Only the name is required. Add contacts and products now or later." />
      <SupplierForm
        cancelHref="/suppliers"
        products={products}
        packageTypes={packageTypes}
        initialValues={{
          name: "",
          description: "",
          phone: "",
          email: "",
          address: "",
          notes: "",
          contacts: [],
          productIds: [],
        }}
      />
    </div>
  );
}
