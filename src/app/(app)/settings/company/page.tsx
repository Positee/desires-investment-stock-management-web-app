import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { requireSuperAdmin } from "@/lib/session";
import { CompanyForm } from "./company-form";
import { getSupplierOptions } from "../../suppliers/queries";
import { DefaultSupplierForm } from "./default-supplier-form";
import { getCompanyDetails, getDefaultSupplierId } from "./queries";

export const metadata: Metadata = { title: "Settings" };

export const instant = false;

export default async function CompanySettingsPage() {
  await requireSuperAdmin();
  const [details, suppliers, defaultSupplierId] = await Promise.all([
    getCompanyDetails(),
    getSupplierOptions(),
    getDefaultSupplierId(),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Settings"
        description="Your default supplier, and the details printed on receipts, purchase orders and price lists."
      />
      <DefaultSupplierForm suppliers={suppliers} defaultSupplierId={defaultSupplierId} />
      <CompanyForm details={details} />
    </div>
  );
}
