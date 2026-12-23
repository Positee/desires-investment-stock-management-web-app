import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentUser } from "@/lib/session";
import { getActiveProductNames } from "../../products/queries";
import { SupplierForm } from "../supplier-form";

export const metadata: Metadata = { title: "Add supplier" };

export const instant = false;

export default async function NewSupplierPage() {
  await getCurrentUser();
  const products = await getActiveProductNames();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Add supplier" description="Only the name is required. Add contacts and products now or later." />
      <SupplierForm
        cancelHref="/suppliers"
        products={products}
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
