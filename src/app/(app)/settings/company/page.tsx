import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { requireSuperAdmin } from "@/lib/session";
import { CompanyForm } from "./company-form";
import { getCompanyDetails } from "./queries";

export const metadata: Metadata = { title: "Company settings" };

export const instant = false;

export default async function CompanySettingsPage() {
  await requireSuperAdmin();
  const details = await getCompanyDetails();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Company settings"
        description="The details printed at the top of receipts, purchase orders and price lists."
      />
      <CompanyForm details={details} />
    </div>
  );
}
