import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { requireSuperAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Profitability report" };

export const instant = false;

export default async function ProfitabilityReportPage() {
  await requireSuperAdmin();

  return <PageHeader title="Profitability report" description="Quantity sold, cost, sales and profit by product." />;
}
