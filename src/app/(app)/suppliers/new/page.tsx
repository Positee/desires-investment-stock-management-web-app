import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentUser } from "@/lib/session";
import { SupplierForm } from "../supplier-form";

export const metadata: Metadata = { title: "Add supplier" };

export const instant = false;

export default async function NewSupplierPage() {
  await getCurrentUser();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Add supplier" description="Add a supplier name and optional contact details." />
      <SupplierForm />
    </div>
  );
}
