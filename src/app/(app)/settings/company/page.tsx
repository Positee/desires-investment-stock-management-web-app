import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { requireSuperAdmin } from "@/lib/session";
import { getCompanyDetails } from "./company-settings";
import { saveCompanySettings } from "./actions";

export const metadata: Metadata = { title: "Company settings" };
export const instant = false;

type CompanySettingsPageProps = { searchParams: Promise<{ saved?: string; error?: string }> };

export default async function CompanySettingsPage({ searchParams }: CompanySettingsPageProps) {
  await requireSuperAdmin();
  const [details, params] = await Promise.all([getCompanyDetails(), searchParams]);

  return <div className="flex flex-col gap-8">
    <PageHeader title="Company settings" description="Set the company details printed on your product price list. Manage the companies you buy from under Suppliers." />
    {params.saved === "1" && <p role="status" className="rounded-xl bg-status-success/10 px-4 py-3 text-sm text-status-success">Company details saved. The next price list will use these details.</p>}
    {params.error && <p role="alert" className="rounded-xl bg-status-error/10 px-4 py-3 text-sm text-status-error">Check the company name and email address, then save again.</p>}
    <form action={saveCompanySettings} className="grid max-w-3xl gap-5 rounded-2xl border border-brand-espresso/10 bg-surface-white p-6 sm:grid-cols-2">
      <TextField id="company-name" name="companyName" label="Company name" required maxLength={160} defaultValue={details.companyName} className="sm:col-span-2" />
      <TextField id="company-tagline" name="tagline" label="Tagline" maxLength={200} defaultValue={details.tagline ?? ""} className="sm:col-span-2" />
      <label htmlFor="company-address" className="flex flex-col gap-2 text-sm font-medium text-brand-brown sm:col-span-2">Address
        <textarea id="company-address" name="address" rows={3} maxLength={500} defaultValue={details.address ?? ""} className="rounded-xl border border-brand-espresso/20 bg-transparent px-4 py-3 text-base font-normal text-brand-espresso focus-visible:outline-2 focus-visible:outline-brand-orange" />
      </label>
      <TextField id="company-phone" name="phone" label="Phone numbers" maxLength={120} defaultValue={details.phone ?? ""} />
      <TextField id="company-email" name="email" label="Email" type="email" maxLength={254} defaultValue={details.email ?? ""} />
      <div className="sm:col-span-2"><Button type="submit">Save company details</Button></div>
    </form>
  </div>;
}
