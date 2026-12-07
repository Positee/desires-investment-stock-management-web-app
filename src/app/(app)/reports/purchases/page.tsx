import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { requireSuperAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Purchases report" };

export const instant = false;

export default async function PurchasesReportPage() {
  await requireSuperAdmin();

  return <PageHeader title="Purchases report" description="Supplies received by date range, ready to view or download." />;
}
